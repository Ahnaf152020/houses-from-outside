// ============================================================
// house.js
// The main building: body, roof, rooftop beacon, one row of windows per
// floor, and the front door - each of body/door cycling through real
// loaded image textures on click (see controls.js for the raycasting).
//
// Exports the pieces other modules need:
//   building, buildingBody, mainDoor  -> controls.js (raycasting targets,
//                                        and camera orbit target's building)
//   buildingRoofSnow                  -> weather.js (snow build-up)
//   roofLamp                          -> lighting.js (day/night intensity)
//   cycleHouseTexture/cycleHouseDoorTexture -> controls.js
// ============================================================

import * as THREE from 'three';
import { scene, textureLoader } from './core.js';
import { windowFrameMat, windowSillMat, mullionMat } from './shared-materials.js';
import { windowShaderMaterial } from './shaders.js';
import { makeSnowCapMaterial } from './texture-utils.js';

// ---------- Building (with texture, casts + receives shadow) ----------
export const building = new THREE.Group();

// House body: real loaded image textures from ./texture/, cycled on click.
const houseTextureFiles = [
  'house_texture1.jpg', 'house_texture2.jpg', 'house_texture3.jpg', 'house_texture4.jpg'
];
const houseTextures = houseTextureFiles.map((file) => {
  const tex = textureLoader.load(`./texture/${file}`);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  return tex;
});
const buildingMat = new THREE.MeshStandardMaterial({ map: houseTextures[0] });

let houseTexIndex = 0;
export function cycleHouseTexture() {
  houseTexIndex = (houseTexIndex + 1) % houseTextures.length;
  buildingMat.map = houseTextures[houseTexIndex];
  buildingMat.needsUpdate = true;
}

export const buildingBody = new THREE.Mesh(new THREE.BoxGeometry(4, 8, 4), buildingMat);
buildingBody.position.y = 4;
buildingBody.castShadow = true;
buildingBody.receiveShadow = true;
building.add(buildingBody);

const buildingRoof = new THREE.Mesh(
  new THREE.BoxGeometry(4.4, 0.3, 4.4),
  new THREE.MeshStandardMaterial({ color: 0x3a3a3a })
);
buildingRoof.position.y = 8.15;
buildingRoof.castShadow = true;
building.add(buildingRoof);

// Rooftop fog/obstruction beacon
const roofBeaconBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.22, 0.26, 0.08, 16),
  new THREE.MeshStandardMaterial({ color: 0x2a2a2a })
);
roofBeaconBase.position.set(0, 8.35, 1.4);
building.add(roofBeaconBase);

const roofBeaconDome = new THREE.Mesh(
  new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
);
roofBeaconDome.position.set(0, 8.39, 1.4);
building.add(roofBeaconDome);

export const roofLamp = new THREE.PointLight(0xfff0c8, 0, 16);
roofLamp.position.set(0, 8.5, 1.4);
building.add(roofLamp);

// Snow cap for the building roof (WEATHER SYSTEM)
export const buildingRoofSnow = new THREE.Mesh(
  new THREE.BoxGeometry(4.5, 0.34, 4.5),
  makeSnowCapMaterial()
);
buildingRoofSnow.position.y = 8.15;
buildingRoofSnow.receiveShadow = true;
building.add(buildingRoofSnow);

// ---------- Window overlay textures (real loaded images) ----------
// Swapped in on top of the shader-lit glass depending on day stage / weather:
//   - Night stage        -> houseWindowNightTex glows in the glass
//   - Weather = Rain      -> houseWindowRainTex slides in
//   - Weather = Snow      -> houseWindowSnowTex slides in
// Driven from lighting.js (night) and weather.js (rain/snow) - see the
// exported materials/textures below.
const houseWindowNightTex = textureLoader.load('./texture/house_window_night_texture.jpg');
export const houseWindowRainTex = textureLoader.load('./texture/house_window_rain_texture.jpg');
export const houseWindowSnowTex = textureLoader.load('./texture/house_window_snow_texture.jpg');

// One shared material per overlay layer - every window on the building
// reuses the same material instance, so setting its opacity/map once
// updates every window at the same time.
export const windowNightOverlayMat = new THREE.MeshBasicMaterial({
  map: houseWindowNightTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false
});
export const windowWeatherOverlayMat = new THREE.MeshBasicMaterial({
  transparent: true, opacity: 0, depthWrite: false, toneMapped: false
});

function addWindow(px, py, pz, outward, axis = 'z') {
  const winGroup = new THREE.Group();
  winGroup.position.set(px, py, pz);
  winGroup.rotation.y = axis === 'z' ? 0 : Math.PI / 2; // pre-rotate the whole group for side faces
  building.add(winGroup);

  const localRotY = axis === 'z' ? (outward < 0 ? Math.PI : 0) : (outward < 0 ? Math.PI : 0);

  const frame = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.16), windowFrameMat);
  frame.position.z = outward * -0.02;
  frame.rotation.y = localRotY;
  winGroup.add(frame);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1), windowShaderMaterial);
  glass.rotation.y = localRotY;
  winGroup.add(glass);

  // Night texture overlay - sits just in front of the glass, behind the
  // mullions, so the frame bars still visually divide the image.
  const glassNight = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1), windowNightOverlayMat);
  glassNight.position.z = outward * 0.005;
  glassNight.rotation.y = localRotY;
  glassNight.renderOrder = 1;
  winGroup.add(glassNight);

  // Weather (rain/snow) texture overlay - in front of the night overlay,
  // so falling weather reads on top of the night glow when both are active.
  const glassWeather = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1), windowWeatherOverlayMat);
  glassWeather.position.z = outward * 0.007;
  glassWeather.rotation.y = localRotY;
  glassWeather.renderOrder = 2;
  winGroup.add(glassWeather);

  const vBar = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 1.0), mullionMat);
  vBar.position.z = outward * 0.01;
  vBar.rotation.y = localRotY;
  winGroup.add(vBar);
  const hBar = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.04), mullionMat);
  hBar.position.z = outward * 0.01;
  hBar.rotation.y = localRotY;
  winGroup.add(hBar);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.18), windowSillMat);
  sill.position.set(0, -0.6, outward * 0.09);
  sill.castShadow = true;
  winGroup.add(sill);
}

for (let floor = 0; floor < 3; floor++) {
  for (let col = -1; col <= 1; col += 2) {
    addWindow(col * 1.1, 1.5 + floor * 2.3, 2.01, 1, 'z');
    addWindow(col * 1.1, 1.5 + floor * 2.3, -2.01, -1, 'z');
    addWindow(2.01, 1.5 + floor * 2.3, col * 1.1, 1, 'x');
    addWindow(-2.01, 1.5 + floor * 2.3, col * 1.1, -1, 'x');
  }
}

// Front doorway for the main building - real loaded image textures from
// ./texture/, cycled on click (same idea as the house body above).
const houseDoorTextureFiles = [
  'house_door_texture1.jpg', 'house_door_texture2.jpg', 'house_door_texture3.jpg'
];
const houseDoorTextures = houseDoorTextureFiles.map((file) => textureLoader.load(`./texture/${file}`));
const mainDoorMat = new THREE.MeshStandardMaterial({ map: houseDoorTextures[0], roughness: 0.8 });

let houseDoorTexIndex = 0;
export function cycleHouseDoorTexture() {
  houseDoorTexIndex = (houseDoorTexIndex + 1) % houseDoorTextures.length;
  mainDoorMat.map = houseDoorTextures[houseDoorTexIndex];
  mainDoorMat.needsUpdate = true;
}

const mainDoorFrame = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), windowFrameMat);
mainDoorFrame.position.set(0, 1.15, 2.0);
building.add(mainDoorFrame);
export const mainDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.05), mainDoorMat);
mainDoor.position.set(0, 1.15, 2.02);
building.add(mainDoor);
const mainDoorStep = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.4), windowSillMat);
mainDoorStep.position.set(0, 0.05, 2.2);
mainDoorStep.receiveShadow = true;
building.add(mainDoorStep);

building.position.set(-8, 0, -2);
scene.add(building);
