// ============================================================
// controls.js
// - CAMERA ORBIT (core requirement #1): auto-orbits unless the user is
//   dragging, with mouse-wheel zoom.
// - Mouse interaction: drag to rotate manually; click on the house body/
//   door or cottage body/door to cycle that part's texture; click
//   anywhere else to advance the day/night stage.
// - Keyboard shortcuts: Space/L/P pause-resume camera/light orbit, T/C/N
//   manual texture/day-stage cycles, S/W season/weather cycles, arrow
//   keys adjust the light's orbit speed.
//
// Exposes updateCameraOrbit(delta) and updateLightOrbit(delta), called
// once per frame from houses-scene.js's animation loop, so all of the
// mutable orbit/keyboard state stays local to this module.
// ============================================================

import * as THREE from 'three';
import { camera, renderer } from './core.js';
import { building, buildingBody, mainDoor, cycleHouseTexture, cycleHouseDoorTexture } from './house.js';
import { cottageWalls, door, cycleCottageTexture, cycleCottageDoorTexture } from './cottage.js';
import { orbitLight, ORBIT_LIGHT_RADIUS, ORBIT_LIGHT_HEIGHT, cycleDayStage } from './lighting.js';
import { cycleSeason, cycleWeather } from './weather.js';

// ===================== CAMERA ORBIT (core requirement #1) ====================
let camAngle = 0.7;
let camRadius = 20;
let camHeight = 8;
let autoOrbit = true;
const orbitTarget = new THREE.Vector3(0, 2, -0.5);

function updateCameraPosition() {
  camera.position.set(
    Math.cos(camAngle) * camRadius,
    camHeight,
    Math.sin(camAngle) * camRadius
  );
  camera.lookAt(orbitTarget);
}
updateCameraPosition();
// ===============================================================================

// ---------- Mouse interaction ----------
// - Drag: manually rotate the camera (auto-orbit pauses while dragging)
// - Click on the house body: change the house texture
// - Click on the house door: change the house door texture
// - Click on the cottage body: change the cottage texture
// - Click on the cottage door: change the cottage door texture
// - Click elsewhere: toggle Morning -> Day -> Evening -> Night
let isDragging = false;
let dragMoved = false;
let lastX = 0;

renderer.domElement.addEventListener('mousedown', (e) => {
  isDragging = true;
  dragMoved = false;
  lastX = e.clientX;
});

window.addEventListener('mouseup', (e) => {
  isDragging = false;
  if (!dragMoved) {
    const pointer = new THREE.Vector2(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(pointer, camera);

    // Doors are checked first since they sit right in front of/on the same
    // face as the walls behind them - otherwise a door click would just be
    // absorbed by the wall hit.
    const doorHits = raycaster.intersectObjects([mainDoor, door], true);
    if (doorHits.length > 0) {
      if (doorHits[0].object === mainDoor) {
        cycleHouseDoorTexture();
      } else {
        cycleCottageDoorTexture();
      }
      return;
    }

    const houseHits = raycaster.intersectObject(buildingBody, true);
    if (houseHits.length > 0) {
      cycleHouseTexture();
      return;
    }

    const cottageHits = raycaster.intersectObject(cottageWalls, true);
    if (cottageHits.length > 0) {
      cycleCottageTexture();
      return;
    }

    cycleDayStage();
  }
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - lastX;
  if (Math.abs(dx) > 2) dragMoved = true;
  camAngle += dx * 0.005;
  autoOrbit = false; // dragging takes manual control
  lastX = e.clientX;
});

renderer.domElement.addEventListener('wheel', (e) => {
  camRadius = Math.min(34, Math.max(8, camRadius + e.deltaY * 0.01));
});

// ---------- Keyboard interaction ----------
let lightAutoRotate = true;
let lightAngleSpeed = 0.15;

window.addEventListener('keydown', (e) => {
  switch (e.code) {
    case 'Space':
      autoOrbit = !autoOrbit; // resume/pause automatic camera orbit ONLY
      break;
    case 'KeyT':
      cycleHouseTexture(); // manual house-texture cycle from keyboard too
      break;
    case 'KeyC':
      cycleCottageTexture(); // manual cottage-texture cycle from keyboard too
      break;
    case 'KeyN':
      cycleDayStage(); // manual day/night toggle from keyboard too
      break;
    case 'KeyL':
      lightAutoRotate = !lightAutoRotate; // resume/pause the light orbit ONLY
      break;
    case 'KeyS':
      cycleSeason(); // Summer -> Autumn -> Winter -> Spring -> Summer ...
      break;
    case 'KeyW':
      cycleWeather(); // Clear -> Rain -> Snow -> Clear ...
      break;
    case 'KeyP': {
      const eitherRunning = autoOrbit || lightAutoRotate;
      autoOrbit = !eitherRunning;
      lightAutoRotate = !eitherRunning;
      break;
    }
    case 'ArrowUp':
      lightAngleSpeed = Math.min(lightAngleSpeed + 0.2, 3);
      break;
    case 'ArrowDown':
      lightAngleSpeed = Math.max(lightAngleSpeed - 0.2, 0.1);
      break;
  }
});

// ---------- Per-frame updates, called from houses-scene.js's animate loop ----------
let lightAngle = 0;

export function updateCameraOrbit(delta) {
  if (autoOrbit) camAngle += delta * 0.12;
  updateCameraPosition();
}

export function updateLightOrbit(delta) {
  if (lightAutoRotate) lightAngle += delta * lightAngleSpeed;
  orbitLight.position.set(
    building.position.x + Math.cos(lightAngle) * ORBIT_LIGHT_RADIUS,
    ORBIT_LIGHT_HEIGHT,
    building.position.z + Math.sin(lightAngle) * ORBIT_LIGHT_RADIUS
  );
}
