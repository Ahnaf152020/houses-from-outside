// ============================================================
// lighting.js
// Base lighting (ambient + directional sun), the visible sun/moon discs,
// the orbiting point light (core requirement #3), and the four-stage
// Morning -> Day -> Evening -> Night system that drives all of it plus
// the porch/roof lamps, background windows, street lamps and pond glints.
//
// applyDayStage()/cycleDayStage() reach into house.js/cottage.js/
// environment.js/core.js for the objects they need to update - none of
// those modules need to know lighting.js exists.
// ============================================================

import * as THREE from 'three';
import { scene, bgWindowMaterials, cottageWindowMaterials, streetLampLights } from './core.js';
import { skyGradientTexture, makeGlowSprite } from './texture-utils.js';
import {
  water, waterY, pondCenter, pondRadiusX,
  waterSunGlint, waterMoonGlint, buildingReflectGlint, cottageReflectGlint
} from './environment.js';
import { roofLamp, windowNightOverlayMat } from './house.js';
import { porchLight } from './cottage.js';

// ---------- Lighting ----------
const ambient = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambient);

const sunLight = new THREE.DirectionalLight(0xffffff, 0.6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 22;
sunLight.shadow.camera.bottom = -22;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 80;
sunLight.shadow.bias = -0.0015;
sunLight.target.position.set(0, 0, -0.5); // aim roughly between the two houses
scene.add(sunLight.target);
scene.add(sunLight);

// Visible sun & moon discs in the sky (decorative, self-lit meshes) with glow/rays
const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.6, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xffcf4d })
);
const sunCoreGlow = makeGlowSprite('#fff6c8', 5, false);   // tight bright core, no rays
sunMesh.add(sunCoreGlow);
const sunGlow = makeGlowSprite('#ffb347', 11, true);       // warm outer glow + rays
sunMesh.add(sunGlow);
scene.add(sunMesh);

const moonMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.8, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xffffff })
);
const moonGlow = makeGlowSprite('#ffffff', 26, true); // bright white glow WITH rays
moonMesh.add(moonGlow);
scene.add(moonMesh);

// ===================== ORBIT LIGHT (core requirement #3) =====================
export const orbitLight = new THREE.PointLight(0xffa557, 6, 45, 1.2);
orbitLight.castShadow = true;
orbitLight.shadow.mapSize.set(2048, 2048);
orbitLight.shadow.camera.near = 0.5;
orbitLight.shadow.camera.far = 45;
orbitLight.shadow.bias = -0.0015;
scene.add(orbitLight);
export const ORBIT_LIGHT_RADIUS = 8;
export const ORBIT_LIGHT_HEIGHT = 9; // near roof height, so the shadow falls clearly on the ground
// ===============================================================================

// ===================== DAY / NIGHT CYCLE (toggle on click) ====================
const DAY_STAGES = [
  { // 0: Morning
    name: 'Morning',
    sky: ['#a7c6e0', '#f2d9c4', '#ffe9b0'],
    fog: 0xf2d9c4,
    ambientColor: 0xfff2e0, ambientIntensity: 0.55,
    sunColor: 0xfff0d0, sunIntensity: 0.9, sunPos: [-22, 9, 6],
    showSun: true, showMoon: false,
    orbitLightColor: 0xffdca0, orbitLightIntensity: 4.5,
    porchLightIntensity: 0, roofLampIntensity: 0, bgWindowsLit: false, streetLampIntensity: 0,
    mainWindowNightTex: false,
    waterColor: 0x9fc9d9
  },
  { // 1: Day
    name: 'Day',
    sky: ['#3e7fc9', '#8ecae6', '#dff3f8'],
    fog: 0xbfe3ef,
    ambientColor: 0xffffff, ambientIntensity: 0.65,
    sunColor: 0xffffff, sunIntensity: 1.1, sunPos: [6, 26, 6],
    showSun: true, showMoon: false,
    orbitLightColor: 0xffffff, orbitLightIntensity: 3.5,
    porchLightIntensity: 0, roofLampIntensity: 0, bgWindowsLit: false, streetLampIntensity: 0,
    mainWindowNightTex: false,
    waterColor: 0x3fa0c9
  },
  { // 2: Evening
    name: 'Evening',
    sky: ['#1b2a4a', '#5a4a78', '#ffcf8a'],
    fog: 0xd98a5a,
    ambientColor: 0xffd9b3, ambientIntensity: 0.35,
    sunColor: 0xff9d6a, sunIntensity: 0.45, sunPos: [-20, 5, -8],
    showSun: true, showMoon: false,
    orbitLightColor: 0xffa557, orbitLightIntensity: 6,
    porchLightIntensity: 2.5, roofLampIntensity: 3, bgWindowsLit: true, streetLampIntensity: 2.2,
    mainWindowNightTex: false,
    waterColor: 0x2c3b55
  },
  { // 3: Night
    name: 'Night',
    sky: ['#04060f', '#0d1230', '#1c2748'],
    fog: 0x0d1230,
    ambientColor: 0x39466b, ambientIntensity: 0.22,
    sunColor: 0xcfe0ff, sunIntensity: 0.55, sunPos: [14, 11, -12],
    showSun: false, showMoon: true,
    orbitLightColor: 0xffb347, orbitLightIntensity: 6.5,
    porchLightIntensity: 3.5, roofLampIntensity: 4.5, bgWindowsLit: true, streetLampIntensity: 3.2,
    mainWindowNightTex: true,
    waterColor: 0x0c1830
  }
];
let dayStageIndex = 0;
let currentStage = DAY_STAGES[0];
// Overridden true for the Winter season (weather.js) so the sun disc stays
// hidden through Morning/Day/Evening while it's Winter, independent of
// whatever the clicked day stage would otherwise show.
let seasonHidesSun = false;

function refreshSunVisibility() {
  sunMesh.visible = currentStage.showSun && !seasonHidesSun;
}

export function setSeasonSunOverride(hidden) {
  seasonHidesSun = hidden;
  refreshSunVisibility();
}

export function applyDayStage(index) {
  const stage = DAY_STAGES[index];
  currentStage = stage;

  scene.background = skyGradientTexture(stage.sky[0], stage.sky[1], stage.sky[2]);
  scene.fog = new THREE.Fog(stage.fog, 22, 55);

  ambient.color.set(stage.ambientColor);
  ambient.intensity = stage.ambientIntensity;

  sunLight.color.set(stage.sunColor);
  sunLight.intensity = stage.sunIntensity;
  sunLight.position.set(stage.sunPos[0], stage.sunPos[1], stage.sunPos[2]);

  refreshSunVisibility();
  sunMesh.position.set(stage.sunPos[0] * 1.4, stage.sunPos[1] * 1.4, stage.sunPos[2] * 1.4);

  moonMesh.visible = stage.showMoon;
  moonMesh.position.set(stage.sunPos[0] * 1.2, stage.sunPos[1] * 1.2, stage.sunPos[2] * 1.2);

  orbitLight.color.set(stage.orbitLightColor);
  orbitLight.intensity = stage.orbitLightIntensity;

  porchLight.intensity = stage.porchLightIntensity;
  roofLamp.intensity = stage.roofLampIntensity;

  // Main building's window glass shows the real night-window image only
  // once it's actually Night (not Evening).
  windowNightOverlayMat.opacity = stage.mainWindowNightTex ? 1 : 0;

  bgWindowMaterials.forEach((m) => m.color.set(stage.bgWindowsLit ? 0xffe28a : 0x241c14));
  cottageWindowMaterials.forEach((m) => m.color.set(stage.bgWindowsLit ? 0xffe28a : 0x241c14));
  streetLampLights.forEach((l) => { l.intensity = stage.streetLampIntensity; });

  water.material.color.set(stage.waterColor);
  const glintX = pondCenter.x + THREE.MathUtils.clamp(stage.sunPos[0] * 0.15, -pondRadiusX * 0.8, pondRadiusX * 0.8);
  waterSunGlint.position.set(glintX, waterY + 0.03, pondCenter.z);
  waterMoonGlint.position.set(glintX, waterY + 0.03, pondCenter.z);
  waterSunGlint.visible = stage.showSun && !seasonHidesSun;
  waterMoonGlint.visible = stage.showMoon;

  buildingReflectGlint.material.opacity = Math.min(1, stage.roofLampIntensity / 4) * 0.6;
  cottageReflectGlint.material.opacity = Math.min(1, stage.porchLightIntensity / 3) * 0.6;
}

export function cycleDayStage() {
  dayStageIndex = (dayStageIndex + 1) % DAY_STAGES.length;
  applyDayStage(dayStageIndex);
}
// ===============================================================================
