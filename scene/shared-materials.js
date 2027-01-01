// ============================================================
// shared-materials.js
// A handful of small materials that both house.js and cottage.js need for
// their window frames/sills/mullions. Pulled out here so neither module
// has to import the other just to share these three constants.
// ============================================================

import * as THREE from 'three';

export const windowFrameMat = new THREE.MeshStandardMaterial({ color: 0x2b2018, roughness: 0.8 });
export const windowSillMat = new THREE.MeshStandardMaterial({ color: 0xe7ddc9, roughness: 0.6 });
export const mullionMat = new THREE.MeshBasicMaterial({ color: 0x1c140d });
