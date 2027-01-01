// ============================================================
// trees.js
// The tree factory (used for the few trees near the cottage, the
// perimeter ring, and the distant ring), the hazy distant-hill
// silhouettes, and the small distant background houses.
//
// Reads the playground's fence bounds (fx0/fx1/fz0/fz1) so no tree lands
// inside the playground's footprint, and pushes into the shared
// treeFoliageEntries / bgWindowMaterials arrays from core.js so
// weather.js (season cycle) and lighting.js (day/night) can drive them.
// ============================================================

import * as THREE from 'three';
import { scene, bgWindowMaterials, treeFoliageEntries } from './core.js';
import { makeSnowCapMaterial } from './texture-utils.js';
import { fx0, fx1, fz0, fz1 } from './playground.js';

// ---------- Branches (real dal-pala structure, visible year-round, fully
// exposed once the leaf cones scale to 0 in Winter - see weather.js) ----------
const UP = new THREE.Vector3(0, 1, 0);
const branchMat = new THREE.MeshStandardMaterial({ color: 0x5c3a20, roughness: 1 });

// Picks a new direction that "spreads" away from the parent branch's
// direction, but never lets a branch droop back down toward the ground.
function randomBranchDir(baseDir) {
  const axis = new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).normalize();
  const angle = 0.35 + Math.random() * 0.45;
  const dir = baseDir.clone().applyAxisAngle(axis, Math.random() < 0.5 ? angle : -angle);
  if (dir.y < 0.25) dir.y = 0.25;
  return dir.normalize();
}

// Recursively grows a branch from `start` along `dir`, then spawns 2-3
// thinner/shorter child branches from its tip - this is what gives each
// tree a real forking dal-pala silhouette instead of a single trunk.
function buildBranches(parent, start, dir, length, radius, depth) {
  const branch = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.55, radius, length, 6),
    branchMat
  );
  branch.position.copy(start).addScaledVector(dir, length / 2);
  branch.quaternion.setFromUnitVectors(UP, dir);
  branch.castShadow = depth > 0; // skip shadows on the thinnest twigs (cheap + not very visible)
  parent.add(branch);

  if (depth <= 0) return;
  const end = start.clone().addScaledVector(dir, length);
  const childCount = Math.random() < 0.5 ? 2 : 3;
  for (let i = 0; i < childCount; i++) {
    buildBranches(parent, end, randomBranchDir(dir), length * 0.62, radius * 0.6, depth - 1);
  }
}

// ---------- Trees: a few near the cottage + a green ring around the plot ----------
function makeTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.17, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x5c3a20, roughness: 1 })
  );
  trunk.position.y = 0.6;
  trunk.castShadow = true;
  tree.add(trunk);

  const branchGroup = new THREE.Group();
  tree.add(branchGroup);
  buildBranches(branchGroup, new THREE.Vector3(0, 1.15, 0), new THREE.Vector3(0, 1, 0), 0.85, 0.085, 2);

  const hueShift = (Math.random() - 0.5) * 0.08;
  const greenBase = new THREE.Color(0x3f7d3a).offsetHSL(hueShift, 0, 0);
  const greenDark = greenBase.clone().multiplyScalar(0.8);

  const leavesLower = new THREE.Mesh(
    new THREE.ConeGeometry(1.0, 1.5, 10),
    new THREE.MeshStandardMaterial({ color: greenDark, roughness: 1 })
  );
  leavesLower.position.y = 1.6;
  leavesLower.castShadow = true;
  tree.add(leavesLower);

  const leavesUpper = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 1.3, 10),
    new THREE.MeshStandardMaterial({ color: greenBase, roughness: 1 })
  );
  leavesUpper.position.y = 2.5;
  leavesUpper.castShadow = true;
  tree.add(leavesUpper);

  const snowCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.5, 8),
    makeSnowCapMaterial()
  );
  snowCap.position.y = 2.5 + 0.48;
  snowCap.castShadow = true;
  tree.add(snowCap);

  treeFoliageEntries.push({
    lowerMat: leavesLower.material,
    upperMat: leavesUpper.material,
    baseLower: leavesLower.material.color.clone(),
    baseUpper: leavesUpper.material.color.clone(),
    autumnHueSeed: Math.random(),
    snowCapMat: snowCap.material,
    lowerMesh: leavesLower,
    upperMesh: leavesUpper
  });

  tree.rotation.y = Math.random() * Math.PI * 2;
  tree.scale.set(scale, scale, scale);
  tree.position.set(x, 0, z);
  return tree;
}

scene.add(makeTree(11.5, -3.2));
scene.add(makeTree(10.8, 4.6));
scene.add(makeTree(-11, 1.5));

const PLOT_HALF = 15;
const perimeterTreeSpots = [
  [PLOT_HALF, PLOT_HALF], [PLOT_HALF, -PLOT_HALF], [-PLOT_HALF, PLOT_HALF], [-PLOT_HALF, -PLOT_HALF],
  [0, PLOT_HALF], [0, -PLOT_HALF], [PLOT_HALF, 0], [-PLOT_HALF, 0],
  [PLOT_HALF * 0.5, PLOT_HALF], [-PLOT_HALF * 0.5, -PLOT_HALF]
];
function tooCloseToField(x, z, margin = 2.5) {
  return x > fx0 - margin && x < fx1 + margin && z > fz0 - margin && z < fz1 + margin;
}
perimeterTreeSpots.forEach(([x, z]) => {
  if (tooCloseToField(x, z)) return;
  const s = 1.1 + Math.random() * 0.5;
  scene.add(makeTree(x, z, s));
});

for (let i = 0; i < 40; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 19 + Math.random() * 14;
  const tx = Math.cos(angle) * radius;
  const tz = Math.sin(angle) * radius;
  if (tooCloseToField(tx, tz)) continue;
  const s = 1.2 + Math.random() * 1.0;
  scene.add(makeTree(tx, tz, s));
}

const hazyMat = new THREE.MeshBasicMaterial({ color: 0x3a4a55 });
for (let i = 0; i < 32; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 35 + Math.random() * 14;
  const h = 1.6 + Math.random() * 1.4;
  const silhouette = new THREE.Mesh(new THREE.ConeGeometry(0.8, h, 8), hazyMat);
  silhouette.position.set(Math.cos(angle) * radius, h / 2, Math.sin(angle) * radius);
  scene.add(silhouette);
}

function makeDistantHouse(x, z, hue) {
  const house = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: hue });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5a3d33 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0x241c14 }); // toggled by applyDayStage

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 2.8), wallMat);
  body.position.y = 1.2;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.5, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.4 + 0.75;
  roof.castShadow = true;
  house.add(roof);

  const winPositions = [
    [-0.7, 1.4, 1.41], [0.7, 1.4, 1.41],
    [1.41, 1.4, -0.7], [1.41, 1.4, 0.7]
  ];
  winPositions.forEach(([wx, wy, wz], i) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.55), winMat);
    win.position.set(wx, wy, wz);
    if (i >= 2) win.rotation.y = Math.PI / 2;
    house.add(win);
    bgWindowMaterials.push(winMat);
  });

  house.position.set(x, 0, z);
  house.rotation.y = Math.random() * Math.PI * 2;
  return house;
}
const distantHouseSpots = [
  [-24, -19, 0xcabf9e], [22, -22, 0xb8a98f], [-21, 20, 0xc4b298],
  [26, 14, 0xbfae94], [-27, 3, 0xc9b89b], [4, -27, 0xb3a488]
];
distantHouseSpots.forEach(([x, z, hue]) => scene.add(makeDistantHouse(x, z, hue)));
