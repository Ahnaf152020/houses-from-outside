// ============================================================
// core.js
// Renderer / Scene / Camera setup, plus the shared state that every
// other module needs a handle on:
//   - textureLoader  (used by playground.js, house.js, cottage.js)
//   - clock          (used by houses-scene.js's animation loop)
//   - shared arrays  (populated by several modules, read by lighting.js
//                     and weather.js — see the comment below)
// ============================================================

import * as THREE from 'three';

// ---------- Renderer / Scene / Camera (perspective projection) ----------
export const scene = new THREE.Scene();

export const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Shared texture loader — house.js, cottage.js and playground.js all load
// real image files from ./texture/ through this single loader.
export const textureLoader = new THREE.TextureLoader();

// Shared clock — driven once per frame from houses-scene.js's animate loop.
export const clock = new THREE.Clock();

// Shared arrays collecting lights/materials created across the different
// scene modules (environment.js, house.js, cottage.js, trees.js), so that
// lighting.js (day/night) and weather.js (rain/snow) can update all of them
// without those modules needing to import each other directly.
export const bgWindowMaterials = [];       // distant background houses' window glass (trees.js)
export const streetLampLights = [];        // street lamp point lights (environment.js)
export const cottageWindowMaterials = [];  // cottage window glass materials (cottage.js)
export const treeFoliageEntries = [];      // every tree's leaf materials, for the season cycle (trees.js)
export const cottageWeatherOverlays = [];  // rain-streak / frost overlay panes per cottage window (cottage.js)
