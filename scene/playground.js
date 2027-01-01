// ============================================================
// playground.js
// The play field: a real loaded image texture for the ground, a
// chain-link-style fence with a gate opening facing the houses/pond,
// and two goal posts.
//
// Exports the field's fence bounds (fx0/fx1/fz0/fz1) so trees.js can keep
// trees from landing inside the playground's footprint.
// ============================================================

import * as THREE from 'three';
import { scene, textureLoader } from './core.js';

// ---------- Play field ----------
const playgroundTex = textureLoader.load('./texture/playground-texture3.jpg');
playgroundTex.wrapS = playgroundTex.wrapT = THREE.RepeatWrapping;
playgroundTex.repeat.set(4, 3);

const FIELD_CENTER_Z = -13.5; // pushed further away from the houses
const FIELD_W = 11, FIELD_D = 9;
const playField = new THREE.Mesh(
  new THREE.PlaneGeometry(FIELD_W, FIELD_D),
  new THREE.MeshStandardMaterial({ map: playgroundTex })
);
playField.rotation.x = -Math.PI / 2;
playField.position.set(0, 0.012, FIELD_CENTER_Z);
playField.receiveShadow = true;
scene.add(playField);

// ---------- Field extras: football + Messi/Neymar cutouts, real loaded images ----------
const footballTex = textureLoader.load('./texture/football.jpg');
// -1.png versions: real transparent-background cutouts (the earlier .jpg
// versions had no alpha channel, so they rendered as solid black rectangles
// once the person's silhouette should've been see-through).
const messiTex = textureLoader.load('./texture/messi_new-1.png');
const neymarTex = textureLoader.load('./texture/neymar-1.png');

const football = new THREE.Mesh(
  new THREE.SphereGeometry(0.22, 20, 20),
  new THREE.MeshStandardMaterial({ map: footballTex, roughness: 0.55 })
);
football.position.set(1.3, 0.22, FIELD_CENTER_Z + 1.4);
football.castShadow = true;
football.receiveShadow = true;
scene.add(football);

// Standing photo cutouts so the field reads as "people are out there playing" -
// transparent + alphaTest: the plane itself is only visible where the PNG's
// alpha channel says "opaque" (the person) - everywhere else (background)
// is fully discarded, so you see through to the field/fence behind it
// instead of a solid black card.
//
// Each cutout is actually TWO planes crossed at 90 degrees (a classic
// billboard-cross), not just one flat plane. A single flat plane's shadow
// nearly disappears whenever the light direction lines up with the plane's
// face (edge-on = razor-thin shadow) - crossing two planes means there's
// always at least one facing well away from the light, so a clear body-
// shaped shadow reliably shows up on the field regardless of light angle.
function makePhotoCutout(tex, x, z, rotY) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85
  });

  const planeA = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.15), mat);
  planeA.castShadow = true;
  group.add(planeA);

  const planeB = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.15), mat);
  planeB.rotation.y = Math.PI / 2;
  planeB.castShadow = true;
  group.add(planeB);

  group.position.set(x, 1.075, z);
  group.rotation.y = rotY;
  return group;
}

const MESSI_POS = [-1.5, FIELD_CENTER_Z + 0.4];
const NEYMAR_POS = [2.6, FIELD_CENTER_Z - 0.8];

const messiCutout = makePhotoCutout(messiTex, MESSI_POS[0], MESSI_POS[1], Math.PI / 5.5);
scene.add(messiCutout);

const neymarCutout = makePhotoCutout(neymarTex, NEYMAR_POS[0], NEYMAR_POS[1], -Math.PI / 4.5);
scene.add(neymarCutout);

// Ball sits right between the two of them.
football.position.set(
  (MESSI_POS[0] + NEYMAR_POS[0]) / 2,
  0.22,
  (MESSI_POS[1] + NEYMAR_POS[1]) / 2
);

// Low chain-link-style fence around the ground: simple posts + horizontal rails
function makeFencePost(x, z) {
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.1, 8),
    new THREE.MeshStandardMaterial({ color: 0x555550 })
  );
  post.position.set(x, 0.55, z);
  post.castShadow = true;
  return post;
}
function makeFenceRail(cx, cz, length, alongX) {
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(alongX ? length : 0.04, 0.04, alongX ? 0.04 : length),
    new THREE.MeshStandardMaterial({ color: 0x3f3f3c })
  );
  rail.position.set(cx, 0.95, cz);
  rail.castShadow = true;
  return rail;
}
const fenceGroup = new THREE.Group();
export const fx0 = -FIELD_W / 2 - 0.15, fx1 = FIELD_W / 2 + 0.15;
export const fz0 = FIELD_CENTER_Z - FIELD_D / 2 - 0.15, fz1 = FIELD_CENTER_Z + FIELD_D / 2 + 0.15;
const postSpacingX = (fx1 - fx0) / 6, postSpacingZ = (fz1 - fz0) / 5;
const GATE_HALF = 1.1;
for (let i = 0; i <= 6; i++) {
  fenceGroup.add(makeFencePost(fx0 + i * postSpacingX, fz0));
  const px = fx0 + i * postSpacingX;
  if (Math.abs(px) > GATE_HALF) fenceGroup.add(makeFencePost(px, fz1)); // skip posts inside the gate
}
fenceGroup.add(makeFencePost(-GATE_HALF, fz1)); // gate post, left
fenceGroup.add(makeFencePost(GATE_HALF, fz1));  // gate post, right
for (let i = 0; i <= 5; i++) {
  fenceGroup.add(makeFencePost(fx0, fz0 + i * postSpacingZ));
  fenceGroup.add(makeFencePost(fx1, fz0 + i * postSpacingZ));
}
fenceGroup.add(makeFenceRail((fx0 + fx1) / 2, fz0, fx1 - fx0, true));
fenceGroup.add(makeFenceRail((fx0 - GATE_HALF) / 2, fz1, (-GATE_HALF) - fx0, true));
fenceGroup.add(makeFenceRail((GATE_HALF + fx1) / 2, fz1, fx1 - GATE_HALF, true));
fenceGroup.add(makeFenceRail(fx0, (fz0 + fz1) / 2, fz1 - fz0, false));
fenceGroup.add(makeFenceRail(fx1, (fz0 + fz1) / 2, fz1 - fz0, false));
scene.add(fenceGroup);

const goalpostTex = textureLoader.load('./texture/goalpost.png');
const goalPostMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4 });
const GOAL_WIDTH = 2.2, GOAL_HEIGHT = 1.5, GOAL_POST_R = 0.05;

// facing: +1 or -1, which way the net should face (toward the field center)
function makeGoalPost(x, z, facing) {
  const group = new THREE.Group();

  const postL = new THREE.Mesh(new THREE.CylinderGeometry(GOAL_POST_R, GOAL_POST_R, GOAL_HEIGHT, 8), goalPostMat);
  postL.position.set(-GOAL_WIDTH / 2, GOAL_HEIGHT / 2, 0);
  postL.castShadow = true;
  group.add(postL);

  const postR = new THREE.Mesh(new THREE.CylinderGeometry(GOAL_POST_R, GOAL_POST_R, GOAL_HEIGHT, 8), goalPostMat);
  postR.position.set(GOAL_WIDTH / 2, GOAL_HEIGHT / 2, 0);
  postR.castShadow = true;
  group.add(postR);

  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(GOAL_POST_R, GOAL_POST_R, GOAL_WIDTH, 8), goalPostMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, GOAL_HEIGHT, 0);
  crossbar.castShadow = true;
  group.add(crossbar);

  // The actual net image, filling the goal mouth
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_HEIGHT),
    new THREE.MeshStandardMaterial({
      map: goalpostTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9
    })
  );
  net.position.set(0, GOAL_HEIGHT / 2, facing * 0.05);
  net.castShadow = true;
  group.add(net);

  group.position.set(x, 0, z);
  if (facing < 0) group.rotation.y = Math.PI;
  return group;
}
scene.add(makeGoalPost(0, fz0 + 0.2, 1));
scene.add(makeGoalPost(0, fz1 - 0.2, -1));