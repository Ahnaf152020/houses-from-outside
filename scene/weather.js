// ============================================================
// weather.js
// Two related "extra feature" systems:
//   - SEASON CYCLE: cycles every tree's foliage color and a matching lawn
//     tint through Summer -> Autumn -> Winter -> Spring.
//   - WEATHER SYSTEM: cycles Clear -> Rain -> Snow, driving falling
//     particles, pond ripples, a gradual snow build-up (roofs/lawn/pond/
//     tree caps/window frost), and the window shader's rain/frost uniforms.
// Both are independent of the camera/light orbit and the day/night cycle.
// ============================================================

import * as THREE from 'three';
import { scene, treeFoliageEntries, cottageWeatherOverlays } from './core.js';
import { ground, groundBaseColor, pondCenter, pondRadiusX, pondRadiusZ, waterY } from './environment.js';
import { buildingRoofSnow, windowWeatherOverlayMat, houseWindowRainTex, houseWindowSnowTex } from './house.js';
import { setSeasonSunOverride } from './lighting.js';
import { cottageRoofSnow } from './cottage.js';
import { windowShaderUniforms } from './shaders.js';
import { rainStreakTexture, snowflakeTexture, snowGroundTexture, wetGroundTexture } from './texture-utils.js';

// ===================== SEASON CYCLE (extra feature) ===========================
const SEASON_LIST = ['Summer', 'Autumn', 'Winter', 'Spring'];
let seasonIndex = 0;

// AUTO TIMER: the season now advances on its own every SEASON_AUTO_INTERVAL
// seconds (still also advances instantly on the 'S' key via cycleSeason(),
// which resets this timer back to 0 either way).
const SEASON_AUTO_INTERVAL = 6; // seconds between automatic season changes
let seasonAutoTimer = 0;

// COLOR INTERPOLATION: a season change no longer snaps colors instantly -
// every tree's foliage + the lawn tint smoothly lerp from their current
// color to the new season's color over SEASON_TRANSITION_TIME seconds.
const SEASON_TRANSITION_TIME = 3; // seconds to fade colors over
let seasonTransitionTimer = SEASON_TRANSITION_TIME; // start "settled" (no transition pending)
let seasonGroundFrom = new THREE.Color();
let seasonGroundTo = new THREE.Color();

function seasonFoliageTarget(season, entry) {
  if (season === 'Summer') {
    return { upper: entry.baseUpper.clone(), lower: entry.baseLower.clone() };
  } else if (season === 'Autumn') {
    const hue = 0.02 + entry.autumnHueSeed * 0.12;
    const upper = new THREE.Color().setHSL(hue, 0.65, 0.48);
    return { upper, lower: upper.clone().multiplyScalar(0.82) };
  } else if (season === 'Winter') {
    const upper = new THREE.Color(0xe8eef2);
    return { upper, lower: upper.clone().multiplyScalar(0.88) };
  } else { // Spring
    const upper = new THREE.Color(0x8fd66a);
    return { upper, lower: upper.clone().multiplyScalar(0.8) };
  }
}

function seasonGroundTarget(season) {
  if (season === 'Summer') return groundBaseColor.clone();
  if (season === 'Autumn') return new THREE.Color(0xc9b48a);
  if (season === 'Winter') return new THREE.Color(0xe9edf0);
  return new THREE.Color(0xb9d19a); // Spring
}

// Winter trees are bare (no example screenshot foliage at all); every other
// season is in full leaf. This is what makes Winter -> Spring visibly grow
// the leaves back in, interpolated exactly like the color fade below.
function seasonLeafScaleTarget(season) {
  return season === 'Winter' ? 0 : 1;
}

function applySeason(index) {
  const season = SEASON_LIST[index];

  // Snapshot each tree's CURRENT color/leaf-scale as the transition's
  // starting point, and compute the new season's values as the end point.
  treeFoliageEntries.forEach((entry) => {
    const target = seasonFoliageTarget(season, entry);
    entry.seasonFromUpper = entry.upperMat.color.clone();
    entry.seasonFromLower = entry.lowerMat.color.clone();
    entry.seasonToUpper = target.upper;
    entry.seasonToLower = target.lower;

    entry.seasonFromScale = entry.upperMesh.scale.x;
    entry.seasonToScale = seasonLeafScaleTarget(season);
  });

  seasonGroundFrom = ground.material.color.clone();
  seasonGroundTo = seasonGroundTarget(season);

  // No sun in the sky while it's Winter (matches the bare-tree look).
  setSeasonSunOverride(season === 'Winter');

  seasonTransitionTimer = 0; // (re)start the 3s fade from this point
}

export function cycleSeason() {
  seasonIndex = (seasonIndex + 1) % SEASON_LIST.length;
  applySeason(seasonIndex);
  seasonAutoTimer = 0; // manual change also resets the 6s auto-timer
}

function updateSeasonAuto(delta) {
  seasonAutoTimer += delta;
  if (seasonAutoTimer >= SEASON_AUTO_INTERVAL) {
    seasonAutoTimer -= SEASON_AUTO_INTERVAL;
    cycleSeason();
  }
}

function updateSeasonTransition(delta) {
  if (seasonTransitionTimer >= SEASON_TRANSITION_TIME) return; // already settled
  seasonTransitionTimer = Math.min(SEASON_TRANSITION_TIME, seasonTransitionTimer + delta);
  const t = seasonTransitionTimer / SEASON_TRANSITION_TIME;

  treeFoliageEntries.forEach((entry) => {
    if (!entry.seasonToUpper) return; // no transition recorded yet for this tree
    entry.upperMat.color.copy(entry.seasonFromUpper).lerp(entry.seasonToUpper, t);
    entry.lowerMat.color.copy(entry.seasonFromLower).lerp(entry.seasonToLower, t);

    const leafScale = THREE.MathUtils.lerp(entry.seasonFromScale, entry.seasonToScale, t);
    entry.upperMesh.scale.setScalar(leafScale);
    entry.lowerMesh.scale.setScalar(leafScale);
  });

  ground.material.color.copy(seasonGroundFrom).lerp(seasonGroundTo, t);
}
// ===============================================================================

// ===================== WEATHER SYSTEM (extra feature) =========================
const WEATHER_LIST = ['Clear', 'Rain', 'Snow'];
let weatherIndex = 0;
let weatherState = 'Clear';
let weatherAmt = 0;
let snowAccum = 0;
let rainAccum = 0; // separate, slower-building "how wet the ground/road are" amount

const RAIN_COUNT = 1400;
const RAIN_SPAN = 50;
const RAIN_TOP = 20;
const rainGeo = new THREE.BufferGeometry();
const rainPositions = new Float32Array(RAIN_COUNT * 3);
const rainSpeeds = new Float32Array(RAIN_COUNT);
for (let i = 0; i < RAIN_COUNT; i++) {
  rainPositions[i * 3 + 0] = (Math.random() - 0.5) * RAIN_SPAN;
  rainPositions[i * 3 + 1] = Math.random() * RAIN_TOP;
  rainPositions[i * 3 + 2] = (Math.random() - 0.5) * RAIN_SPAN;
  rainSpeeds[i] = 14 + Math.random() * 8;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainMat = new THREE.PointsMaterial({
  map: rainStreakTexture(),
  size: 0.3,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  sizeAttenuation: true
});
const rainPoints = new THREE.Points(rainGeo, rainMat);
rainPoints.visible = false;
scene.add(rainPoints);

const SNOW_COUNT = 900;
const snowGeo = new THREE.BufferGeometry();
const snowPositions = new Float32Array(SNOW_COUNT * 3);
const snowSpeeds = new Float32Array(SNOW_COUNT);
const snowDrift = new Float32Array(SNOW_COUNT);
for (let i = 0; i < SNOW_COUNT; i++) {
  snowPositions[i * 3 + 0] = (Math.random() - 0.5) * RAIN_SPAN;
  snowPositions[i * 3 + 1] = Math.random() * RAIN_TOP;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * RAIN_SPAN;
  snowSpeeds[i] = 1.2 + Math.random() * 1.2;
  snowDrift[i] = Math.random() * Math.PI * 2;
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snowMat = new THREE.PointsMaterial({
  map: snowflakeTexture(),
  size: 0.35,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  sizeAttenuation: true
});
const snowPoints = new THREE.Points(snowGeo, snowMat);
snowPoints.visible = false;
scene.add(snowPoints);

const RIPPLE_COUNT = 12;
const ripples = [];
for (let i = 0; i < RIPPLE_COUNT; i++) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.05, 0.09, 24),
    new THREE.MeshBasicMaterial({ color: 0xdfefff, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  ring.userData = { life: 0, active: false };
  scene.add(ring);
  ripples.push(ring);
}
let rippleSpawnTimer = 0;
function spawnRipple() {
  const r = ripples.find((rr) => !rr.userData.active);
  if (!r) return;
  const ang = Math.random() * Math.PI * 2;
  const rad = Math.random();
  const x = pondCenter.x + Math.cos(ang) * pondRadiusX * rad * 0.85;
  const z = pondCenter.z + Math.sin(ang) * pondRadiusZ * rad * 0.85;
  r.position.set(x, waterY + 0.02, z);
  r.scale.set(1, 1, 1);
  r.material.opacity = 0.8;
  r.userData.life = 0;
  r.userData.active = true;
  r.visible = true;
}

const snowPondOverlay = new THREE.Mesh(
  new THREE.CircleGeometry(1, 64),
  new THREE.MeshStandardMaterial({ color: 0xf3f8ff, roughness: 0.85, transparent: true, opacity: 0, depthWrite: false })
);
snowPondOverlay.rotation.x = -Math.PI / 2;
snowPondOverlay.scale.set(pondRadiusX, pondRadiusZ, 1);
snowPondOverlay.position.set(pondCenter.x, waterY + 0.04, pondCenter.z);
snowPondOverlay.receiveShadow = true;
scene.add(snowPondOverlay);

const snowGroundTex = snowGroundTexture();
snowGroundTex.repeat.set(10, 10);
const snowGroundOverlay = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ map: snowGroundTex, transparent: true, opacity: 0, depthWrite: false })
);
snowGroundOverlay.rotation.x = -Math.PI / 2;
snowGroundOverlay.position.y = 0.018;
snowGroundOverlay.receiveShadow = true;
scene.add(snowGroundOverlay);

// Wet-look overlay for the road/lawn while it's Rain: puddly, low-roughness
// "soaked ground" sheen that fades in with rainAccum and fades back out the
// moment the weather leaves Rain - whether that's into Snow (which then
// covers the same area with snowGroundOverlay instead) or back to Clear
// (where everything just goes back to bare ground). Sits a hair below the
// snow overlay so snow visibly takes over the puddles rather than fighting
// with them for the same pixels.
const wetGroundTex = wetGroundTexture();
wetGroundTex.repeat.set(10, 10);
const wetGroundOverlay = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({
    map: wetGroundTex,
    color: 0x9fb6c4,
    roughness: 0.22,
    metalness: 0.35,
    transparent: true,
    opacity: 0,
    depthWrite: false
  })
);
wetGroundOverlay.rotation.x = -Math.PI / 2;
wetGroundOverlay.position.y = 0.017;
wetGroundOverlay.receiveShadow = true;
scene.add(wetGroundOverlay);

export function cycleWeather() {
  const prevState = weatherState;
  weatherIndex = (weatherIndex + 1) % WEATHER_LIST.length;
  weatherState = WEATHER_LIST[weatherIndex];

  if (weatherState === 'Rain' && prevState !== 'Rain') {
    treeFoliageEntries.forEach((entry) => {
      entry.upperMat.color.multiplyScalar(0.72);
      entry.lowerMat.color.multiplyScalar(0.72);
    });
  } else if (prevState === 'Rain' && weatherState !== 'Rain') {
    applySeason(seasonIndex);
  }
}

export function updateWeather(delta, elapsed) {
  updateSeasonAuto(delta);
  updateSeasonTransition(delta);

  const active = weatherState !== 'Clear';
  weatherAmt += ((active ? 1 : 0) - weatherAmt) * Math.min(1, delta * 1.5);

  rainPoints.visible = weatherState === 'Rain' && weatherAmt > 0.02;
  rainMat.opacity = 0.6 * weatherAmt;
  if (weatherState === 'Rain') {
    const pos = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_COUNT; i++) {
      pos[i * 3 + 1] -= rainSpeeds[i] * delta;
      if (pos[i * 3 + 1] < 0) {
        pos[i * 3 + 1] = RAIN_TOP + Math.random() * 2;
        pos[i * 3 + 0] = (Math.random() - 0.5) * RAIN_SPAN;
        pos[i * 3 + 2] = (Math.random() - 0.5) * RAIN_SPAN;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;

    rippleSpawnTimer -= delta;
    if (rippleSpawnTimer <= 0) {
      spawnRipple();
      rippleSpawnTimer = 0.12 + Math.random() * 0.15;
    }
  }
  ripples.forEach((r) => {
    if (!r.userData.active) return;
    r.userData.life += delta;
    const t = r.userData.life / 1.1;
    if (t >= 1) { r.userData.active = false; r.visible = false; return; }
    const s = 1 + t * 7;
    r.scale.set(s, s, s);
    r.material.opacity = 0.7 * (1 - t);
  });

  snowPoints.visible = weatherState === 'Snow' && weatherAmt > 0.02;
  snowMat.opacity = 0.9 * weatherAmt;
  if (weatherState === 'Snow') {
    const pos = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_COUNT; i++) {
      pos[i * 3 + 1] -= snowSpeeds[i] * delta;
      pos[i * 3 + 0] += Math.sin(elapsed * 0.6 + snowDrift[i]) * 0.45 * delta;
      pos[i * 3 + 2] += Math.cos(elapsed * 0.5 + snowDrift[i]) * 0.45 * delta;
      if (pos[i * 3 + 1] < 0) {
        pos[i * 3 + 1] = RAIN_TOP + Math.random() * 2;
        pos[i * 3 + 0] = (Math.random() - 0.5) * RAIN_SPAN;
        pos[i * 3 + 2] = (Math.random() - 0.5) * RAIN_SPAN;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  const snowTarget = weatherState === 'Snow' ? 1 : 0;
  const snowRate = snowTarget > snowAccum ? 0.15 : 0.35;
  snowAccum += (snowTarget - snowAccum) * Math.min(1, delta * snowRate);

  // Ground/road puddles: build up while raining, drain away otherwise
  // (leaving Rain for Snow OR for Clear both count as "otherwise").
  const rainTarget = weatherState === 'Rain' ? 1 : 0;
  const rainRate = rainTarget > rainAccum ? 0.35 : 0.5;
  rainAccum += (rainTarget - rainAccum) * Math.min(1, delta * rainRate);
  wetGroundOverlay.material.opacity = rainAccum * 0.6;

  snowPondOverlay.material.opacity = snowAccum * 0.85;
  snowGroundOverlay.material.opacity = snowAccum * 0.7;
  buildingRoofSnow.material.opacity = snowAccum * 0.95;
  cottageRoofSnow.material.opacity = snowAccum * 0.95;
  treeFoliageEntries.forEach((entry) => {
    entry.snowCapMat.opacity = snowAccum * 0.95;
  });

  windowShaderUniforms.uWeather.value = weatherState === 'Rain' ? 1 : (weatherState === 'Snow' ? 2 : 0);
  windowShaderUniforms.uWeatherAmt.value = weatherState === 'Rain' ? weatherAmt : snowAccum;

  // Main building's window glass: the real rain/snow window image slides in
  // (fading with the same weatherAmt/snowAccum used everywhere else) and
  // swaps out again the moment the weather leaves that state.
  if (weatherState === 'Rain') {
    if (windowWeatherOverlayMat.map !== houseWindowRainTex) {
      windowWeatherOverlayMat.map = houseWindowRainTex;
      windowWeatherOverlayMat.needsUpdate = true;
    }
    windowWeatherOverlayMat.opacity = weatherAmt;
  } else if (weatherState === 'Snow') {
    if (windowWeatherOverlayMat.map !== houseWindowSnowTex) {
      windowWeatherOverlayMat.map = houseWindowSnowTex;
      windowWeatherOverlayMat.needsUpdate = true;
    }
    windowWeatherOverlayMat.opacity = snowAccum;
  } else {
    windowWeatherOverlayMat.opacity = 0;
  }

  cottageWeatherOverlays.forEach((ov) => {
    const rainTarget = weatherState === 'Rain' ? weatherAmt * 0.85 : 0;
    ov.rainMat.opacity += (rainTarget - ov.rainMat.opacity) * Math.min(1, delta * 4);
    if (ov.rainMat.map) {
      ov.rainMat.map.offset.y = (ov.rainMat.map.offset.y - delta * 0.8) % 1;
    }
    ov.frostMat.opacity = snowAccum * 0.55;
  });
}
// ===============================================================================