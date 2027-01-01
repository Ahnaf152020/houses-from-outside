// ============================================================
// cottage.js
// The cottage: walls, conical roof, front door, a porch light, and three
// windows (left/right/back) that each carry their own rain-streak and
// frost overlay panes for the weather system.
//
// Exports the pieces other modules need:
//   cottage, cottageWalls, door -> controls.js (raycasting targets)
//   cottageRoofSnow             -> weather.js (snow build-up)
//   porchLight                  -> lighting.js (day/night intensity)
//   cycleCottageTexture/cycleCottageDoorTexture -> controls.js
// ============================================================

import * as THREE from 'three';
import { scene, textureLoader } from './core.js';
import { cottageWindowMaterials, cottageWeatherOverlays } from './core.js';
import { windowFrameMat, mullionMat } from './shared-materials.js';
import { makeSnowCapMaterial, roofTexture, rainWindowStreakTexture } from './texture-utils.js';

// ---------- Cottage (with changing texture, casts + receives shadow) ----------
export const cottage = new THREE.Group();

// Cottage body: real loaded image textures from ./texture/, cycled on click.
const cottageTextureFiles = ['cottage_texture1.jpg', 'cottage_texture2.jpg', 'cottage_texture3.jpg'];
const cottageTextures = cottageTextureFiles.map((file) => {
  const tex = textureLoader.load(`./texture/${file}`);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
});

const cottageWallMat = new THREE.MeshStandardMaterial({ map: cottageTextures[0] });
export const cottageWalls = new THREE.Mesh(new THREE.BoxGeometry(3, 2.5, 3), cottageWallMat);
cottageWalls.position.y = 1.25;
cottageWalls.castShadow = true;
cottageWalls.receiveShadow = true;
cottage.add(cottageWalls);

// ===================== COTTAGE TEXTURE CYCLE (core requirement #2) ===========
// Purely click-triggered (see controls.js's mouseup handler): clicking the
// cottage body cycles cottageTexIndex through cottageTextures. No auto-timer.
let cottageTexIndex = 0;
export function cycleCottageTexture() {
  cottageTexIndex = (cottageTexIndex + 1) % cottageTextures.length;
  cottageWallMat.map = cottageTextures[cottageTexIndex];
  cottageWallMat.needsUpdate = true;
}
// ===============================================================================

const cottageRoof = new THREE.Mesh(
  new THREE.ConeGeometry(2.6, 1.8, 4),
  new THREE.MeshStandardMaterial({ map: roofTexture() })
);
cottageRoof.rotation.y = Math.PI / 4;
cottageRoof.position.y = 2.5 + 0.9;
cottageRoof.castShadow = true;
cottage.add(cottageRoof);

// Snow cap for the cottage roof (WEATHER SYSTEM)
export const cottageRoofSnow = new THREE.Mesh(
  new THREE.ConeGeometry(2.66, 1.84, 4),
  makeSnowCapMaterial()
);
cottageRoofSnow.rotation.y = Math.PI / 4;
cottageRoofSnow.position.y = 2.5 + 0.92;
cottage.add(cottageRoofSnow);

// Cottage door: real loaded image textures from ./texture/, cycled on click.
const cottageDoorTextureFiles = ['cottage_door_1.jpg', 'cottage_door_2.jpg'];
const cottageDoorTextures = cottageDoorTextureFiles.map((file) => textureLoader.load(`./texture/${file}`));
const cottageDoorMat = new THREE.MeshStandardMaterial({ map: cottageDoorTextures[0] });

let cottageDoorTexIndex = 0;
export function cycleCottageDoorTexture() {
  cottageDoorTexIndex = (cottageDoorTexIndex + 1) % cottageDoorTextures.length;
  cottageDoorMat.map = cottageDoorTextures[cottageDoorTexIndex];
  cottageDoorMat.needsUpdate = true;
}

export const door = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.4), cottageDoorMat);
door.position.set(0, 0.7, 1.51);
cottage.add(door);

// Porch light above the cottage door - off by day, glowing warm at evening/night
export const porchLight = new THREE.PointLight(0xffcc88, 0, 10);
porchLight.position.set(0, 2.0, 1.6);
cottage.add(porchLight);
const porchBulb = new THREE.Mesh(
  new THREE.SphereGeometry(0.08, 10, 10),
  new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
);
porchLight.add(porchBulb);

// Three cottage windows, one on each of the left/right/back faces.
function addCottageWindow(px, py, pz, rotY) {
  const group = new THREE.Group();
  group.position.set(px, py, pz);
  group.rotation.y = rotY;
  cottage.add(group);

  const frame = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.72), windowFrameMat);
  frame.position.z = -0.01;
  group.add(frame);

  const glassMat = new THREE.MeshBasicMaterial({ color: 0x241c14 });
  cottageWindowMaterials.push(glassMat);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), glassMat);
  group.add(glass);

  const vBar = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.6), mullionMat);
  vBar.position.z = 0.01;
  group.add(vBar);
  const hBar = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.03), mullionMat);
  hBar.position.z = 0.01;
  group.add(hBar);

  const rainOvTex = rainWindowStreakTexture();
  rainOvTex.repeat.set(1, 3);
  const rainOvMat = new THREE.MeshBasicMaterial({
    map: rainOvTex, color: 0xffffff, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const rainOv = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), rainOvMat);
  rainOv.position.z = 0.02;
  group.add(rainOv);

  const frostOvMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0, depthWrite: false
  });
  const frostOv = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), frostOvMat);
  frostOv.position.z = 0.021;
  group.add(frostOv);

  cottageWeatherOverlays.push({ rainMat: rainOvMat, frostMat: frostOvMat });
}
addCottageWindow(-1.51, 1.5, 0, -Math.PI / 2); // left face
addCottageWindow(1.51, 1.5, 0, Math.PI / 2);   // right face
addCottageWindow(0, 1.5, -1.51, Math.PI);      // back face

cottage.position.set(8, 0, 1);
scene.add(cottage);
