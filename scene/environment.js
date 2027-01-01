// ============================================================
// environment.js
// Everything about the "plot" that isn't the house/cottage/playground
// themselves: lawn, walkways to each door, the pond + bridge, the road
// with street lamps, and scattered bushes/rocks.
//
// Exports pond/water/ground references that lighting.js (day/night glints,
// window colors) and weather.js (snow build-up, foliage darkening) need.
// ============================================================

import * as THREE from 'three';
import { scene } from './core.js';
import { streetLampLights } from './core.js';
import {
  grassTexture,
  pathTexture,
  pondBankTexture,
  roadTexture,
  woodPlankTexture,
  makeGlowSprite
} from './texture-utils.js';

// ---------- Ground ----------
const groundTex = grassTexture();
groundTex.repeat.set(10, 10);
export const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ map: groundTex, color: 0xbfae8f })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
export const groundBaseColor = ground.material.color.clone(); // used to restore the lawn tint in "Summer"

// ---------- Walkways: real spurs leading to each house's actual door ----------
// (previously a single centered path that didn't line up with either door)
const pathTex = pathTexture();
pathTex.repeat.set(1, 2);
const walkMat = new THREE.MeshStandardMaterial({ map: pathTex });
const curbMat = new THREE.MeshStandardMaterial({ color: 0x9c9082 });

// World door positions (building is placed at (-5,0,-2), door faces +z at
// local z=2.0; cottage is placed at (5,0,1), door faces +z at local z=1.51)
const BUILDING_DOOR = { x: -5, z: 0 };
const COTTAGE_DOOR = { x: 5, z: 2.51 };
const SPINE_Z = 4.0; // east-west spine that actually links both door-spurs, and
                      // lines up exactly with the far edge of the bridge below

function makeWalkSegment(cx, cz, width, length) {
  const seg = new THREE.Mesh(new THREE.PlaneGeometry(width, length), walkMat);
  seg.rotation.x = -Math.PI / 2;
  seg.position.set(cx, 0.01, cz);
  seg.receiveShadow = true;
  scene.add(seg);
  return seg;
}
function makeWalkCurbsZ(cx, cz, halfWidth, length) {
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, length), curbMat);
  l.position.set(cx - halfWidth, 0.05, cz);
  l.castShadow = true; l.receiveShadow = true;
  scene.add(l);
  const r = l.clone();
  r.position.x = cx + halfWidth;
  scene.add(r);
}
function makeWalkCurbsX(cx, cz, halfWidth, length) {
  const n = new THREE.Mesh(new THREE.BoxGeometry(length, 0.1, 0.12), curbMat);
  n.position.set(cx, 0.05, cz - halfWidth);
  n.castShadow = true; n.receiveShadow = true;
  scene.add(n);
  const f = n.clone();
  f.position.z = cz + halfWidth;
  scene.add(f);
}

// Spur straight out from the main building's door up to the spine
const buildingSpurLen = SPINE_Z - BUILDING_DOOR.z;
makeWalkSegment(BUILDING_DOOR.x, (BUILDING_DOOR.z + SPINE_Z) / 2, 1.5, buildingSpurLen);
makeWalkCurbsZ(BUILDING_DOOR.x, (BUILDING_DOOR.z + SPINE_Z) / 2, 0.8, buildingSpurLen);

// Spur straight out from the cottage's door up to the spine
const cottageSpurLen = SPINE_Z - COTTAGE_DOOR.z;
makeWalkSegment(COTTAGE_DOOR.x, (COTTAGE_DOOR.z + SPINE_Z) / 2, 1.5, cottageSpurLen);
makeWalkCurbsZ(COTTAGE_DOOR.x, (COTTAGE_DOOR.z + SPINE_Z) / 2, 0.8, cottageSpurLen);

// East-west spine joining both spurs
const spineLen = COTTAGE_DOOR.x - BUILDING_DOOR.x + 1.5;
makeWalkSegment((BUILDING_DOOR.x + COTTAGE_DOOR.x) / 2, SPINE_Z, spineLen, 1.5);
makeWalkCurbsX((BUILDING_DOOR.x + COTTAGE_DOOR.x) / 2, SPINE_Z, 0.8, spineLen);

// ---------- Pond ----------
export const pondCenter = { x: 0, z: -0.5 };
export const pondRadiusX = 4.6; // east-west (wider, oval)
export const pondRadiusZ = 3.5; // north-south

// Raised earthen bank ring around the pond rim
const bankGeo = new THREE.RingGeometry(1, 1.22, 64);
const bank = new THREE.Mesh(bankGeo, new THREE.MeshStandardMaterial({ map: pondBankTexture() }));
bank.rotation.x = -Math.PI / 2;
bank.scale.set(pondRadiusX, pondRadiusZ, 1);
bank.position.set(pondCenter.x, 0.015, pondCenter.z);
bank.receiveShadow = true;
scene.add(bank);

// A slightly lower "wet mud" fringe right at the waterline, between bank and water
const fringeGeo = new THREE.RingGeometry(0.94, 1.02, 64);
const fringe = new THREE.Mesh(fringeGeo, new THREE.MeshStandardMaterial({ color: 0x5a4a34, roughness: 1 }));
fringe.rotation.x = -Math.PI / 2;
fringe.scale.set(pondRadiusX, pondRadiusZ, 1);
fringe.position.set(pondCenter.x, 0.012, pondCenter.z);
fringe.receiveShadow = true;
scene.add(fringe);

// ---------- Bridge over the pond ----------
const bridgeDeckTex = woodPlankTexture('#8a6a45', '#5b4128');
bridgeDeckTex.repeat.set(1, 4);
const bridgeLen = pondRadiusZ * 2 + 0.6;
const bridgeDeck = new THREE.Mesh(
  new THREE.PlaneGeometry(1.8, bridgeLen),
  new THREE.MeshStandardMaterial({ map: bridgeDeckTex })
);
bridgeDeck.rotation.x = -Math.PI / 2;
bridgeDeck.position.set(pondCenter.x, 0.12, pondCenter.z);
bridgeDeck.receiveShadow = true;
bridgeDeck.castShadow = true;
scene.add(bridgeDeck);

const railMat = new THREE.MeshStandardMaterial({ color: 0x4a3626 });
const bridgeRailLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, bridgeLen), railMat);
bridgeRailLeft.position.set(pondCenter.x - 0.95, 0.32, pondCenter.z);
bridgeRailLeft.castShadow = true;
scene.add(bridgeRailLeft);
const bridgeRailRight = bridgeRailLeft.clone();
bridgeRailRight.position.x = pondCenter.x + 0.95;
scene.add(bridgeRailRight);

// A few support posts poking up from the water to the underside of the deck
[-pondRadiusZ * 0.55, 0, pondRadiusZ * 0.55].forEach((zOff) => {
  [-0.75, 0.75].forEach((xOff) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8), railMat);
    post.position.set(pondCenter.x + xOff, 0.06, pondCenter.z + zOff);
    post.castShadow = true;
    scene.add(post);
  });
});

// The pond surface itself
export const waterY = 0.02;
const waterMat = new THREE.MeshStandardMaterial({
  color: 0x3fa0c9, roughness: 0.1, metalness: 0.65, transparent: true, opacity: 0.9
});
export const water = new THREE.Mesh(new THREE.CircleGeometry(1, 64), waterMat);
water.rotation.x = -Math.PI / 2;
water.scale.set(pondRadiusX, pondRadiusZ, 1);
water.position.set(pondCenter.x, waterY, pondCenter.z);
water.receiveShadow = true; // building/orbit-light shadows sweep across it too
scene.add(water);

// Soft glints standing in for the sun/moon reflecting off the pond surface;
// which one is visible and where it sits is driven by applyDayStage() in lighting.js.
export const waterSunGlint = makeGlowSprite('#fff3c0', 2.0, false);
waterSunGlint.material.opacity = 0.7;
waterSunGlint.rotation.x = -Math.PI / 2;
waterSunGlint.position.set(pondCenter.x, waterY + 0.03, pondCenter.z);
scene.add(waterSunGlint);
export const waterMoonGlint = makeGlowSprite('#dfe9ff', 2.3, false);
waterMoonGlint.rotation.x = -Math.PI / 2;
waterMoonGlint.position.set(pondCenter.x, waterY + 0.03, pondCenter.z);
scene.add(waterMoonGlint);

// Faked reflections of each house's own lit windows, sitting near the pond
// edge closest to that house.
export const buildingReflectGlint = makeGlowSprite('#ffcf8a', 2.6, false);
buildingReflectGlint.rotation.x = -Math.PI / 2;
buildingReflectGlint.position.set(pondCenter.x - pondRadiusX * 0.72, waterY + 0.025, pondCenter.z);
buildingReflectGlint.material.opacity = 0;
scene.add(buildingReflectGlint);
export const cottageReflectGlint = makeGlowSprite('#ffcf8a', 2.0, false);
cottageReflectGlint.rotation.x = -Math.PI / 2;
cottageReflectGlint.position.set(pondCenter.x + pondRadiusX * 0.72, waterY + 0.025, pondCenter.z);
cottageReflectGlint.material.opacity = 0;
scene.add(cottageReflectGlint);

// ---------- Road: pushed further out both ways so it reads as running far off ----------
const roadTex = roadTexture();
roadTex.center.set(0.5, 0.5);
roadTex.rotation = Math.PI / 2;
roadTex.repeat.set(1, 11);
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(3.4, 42),
  new THREE.MeshStandardMaterial({ map: roadTex })
);
road.rotation.x = -Math.PI / 2;
road.rotation.z = Math.PI / 2;
road.position.set(0, 0.008, 7.5);
road.receiveShadow = true;
scene.add(road);

const roadCurbMat = new THREE.MeshStandardMaterial({ color: 0x8f8676 });
const roadCurbNear = new THREE.Mesh(new THREE.BoxGeometry(42, 0.12, 0.18), roadCurbMat);
roadCurbNear.position.set(0, 0.06, 6.0);
roadCurbNear.castShadow = true;
roadCurbNear.receiveShadow = true;
scene.add(roadCurbNear);
const roadCurbFar = roadCurbNear.clone();
roadCurbFar.position.z = 9.0;
scene.add(roadCurbFar);

// Street lamps lining the road - off by day, glowing with visible shadows at night
function makeStreetLamp(x, z) {
  const lamp = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 2.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x2b2b2b })
  );
  pole.position.y = 1.2;
  pole.castShadow = true;
  lamp.add(pole);

  const armLen = 0.5;
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, armLen, 8),
    new THREE.MeshStandardMaterial({ color: 0x2b2b2b })
  );
  arm.rotation.z = Math.PI / 2;
  arm.position.set(armLen / 2, 2.35, 0);
  lamp.add(arm);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
  );
  head.position.set(armLen, 2.3, 0);
  lamp.add(head);

  const light = new THREE.PointLight(0xffdca0, 0, 9);
  light.position.set(armLen, 2.3, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.camera.near = 0.2;
  light.shadow.camera.far = 10;
  lamp.add(light);
  streetLampLights.push(light);

  lamp.position.set(x, 0, z);
  return lamp;
}

const streetLampSpots = [
  [-8, 5.8, 0], [-2, 9.2, Math.PI], [4, 5.8, 0], [9, 9.2, Math.PI]
];
streetLampSpots.forEach(([x, z, rotY]) => {
  const lamp = makeStreetLamp(x, z);
  lamp.rotation.y = rotY;
  scene.add(lamp);
});

// ---------- Small ground decor: bushes and rocks for extra life on the lawn ----------
function makeBush(x, z, scale = 1) {
  const bush = new THREE.Group();
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x3d6b34, roughness: 1 });
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.32 + Math.random() * 0.14, 8, 8), bushMat);
    s.position.set((Math.random() - 0.5) * 0.4, 0.24 + Math.random() * 0.1, (Math.random() - 0.5) * 0.4);
    s.castShadow = true;
    s.receiveShadow = true;
    bush.add(s);
  }
  bush.scale.set(scale, scale, scale);
  bush.position.set(x, 0, z);
  return bush;
}
function makeRock(x, z, scale = 1) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.25, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a8a83, roughness: 1, flatShading: true })
  );
  rock.position.set(x, 0.15, z);
  rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
  rock.scale.set(scale, scale * 0.7, scale);
  rock.castShadow = true;
  rock.receiveShadow = true;
  return rock;
}
[[-6, 1.5], [-3.3, -1.2], [3, 3.6], [6.6, -0.6], [-7.2, 4], [7.6, 3.2]]
  .forEach(([x, z]) => scene.add(makeBush(x, z, 0.8 + Math.random() * 0.4)));
[[-4.6, 0.6], [4.3, 2.1], [6.1, 0.1]]
  .forEach(([x, z]) => scene.add(makeRock(x, z, 0.8 + Math.random() * 0.5)));
