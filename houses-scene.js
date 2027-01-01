// ============================================================
// CSE4204 | Computer Graphics Lab | Final Project
// Project 8: Houses from Outside  (Ahnaf Amer, 20220104040)
//
// Core requirements (must clearly execute):
//   1. Camera moves around the houses           -> scene/controls.js "CAMERA ORBIT"
//   2. Texture of the cottage will change        -> scene/cottage.js "COTTAGE TEXTURE CYCLE"
//   3. Light position rotates around the building -> scene/lighting.js "ORBIT LIGHT"
//
// Extra interaction (as discussed, similar to Lab-2's onmousedown toggle):
//   - Mouse DRAG   -> manually rotates the camera around the houses
//   - Mouse CLICK on empty ground -> toggles Morning -> Day -> Evening -> Night
//   - Mouse CLICK on the house body   -> changes the house texture
//   - Mouse CLICK on the house door   -> changes the house door texture
//   - Mouse CLICK on the cottage body -> changes the cottage texture
//   - Mouse CLICK on the cottage door -> changes the cottage door texture
// General requirements: custom shader, lighting, perspective
// projection, texture per object, animation, mouse+keyboard.
// Only depends on 'three' core (no addons).
//
// Revision notes (feedback round):
//   - Real walkway spurs now lead straight to each door (building + cottage)
//     instead of one centered path that lined up with neither.
//   - Cottage now has 3 lit-at-night windows (left / right / back faces).
//   - The old "mystery" centered path is now an explicit wooden bridge with a
//     river underneath (connects the play field to the road), with a sun/moon
//     glint on the water and shadows falling on it like everywhere else.
//   - Road extended so it visually runs far off into the distance.
//   - A few bushes and rocks scattered on the lawn for extra detail.
//
// Revision notes (round 2):
//   - Added a combined "P" key: pauses/resumes BOTH the camera orbit and the
//     light orbit together in one action, without changing what Space (camera
//     only) and L (light only) already do independently. Space and L still
//     control their own system exactly as before — P is just a convenience
//     that synchronizes them, it does not replace them. Note that even with
//     both stopped via P, if you use Space/L again afterward they go back to
//     being independent, so a strong shadow sweep while the camera is still
//     is expected behavior (moving light -> moving shadow), not a bug; P is
//     simply for when you want a fully still frame.
//   - Moved the two trees that used to sit close to the cottage (they visually
//     read as "inside"/behind the pond from some camera angles) further out
//     to the side of the cottage, clear of the pond's footprint and the
//     bridge sightline.
//
// Revision notes (round 3):
//   - Added a "S" key: cycles every tree's foliage color through
//     Summer -> Autumn -> Winter -> Spring -> back to Summer, with a matching
//     light tint on the lawn. Summer restores each tree's own original random
//     green exactly; Autumn gives each tree its own red/orange/yellow shade
//     (using a per-tree random seed) so the treeline looks natural rather
//     than one flat color; Winter turns foliage pale/snow-white; Spring is a
//     brighter fresh green than the Summer default.
//
// Revision notes (round 4):
//   - Added a "W" key: cycles weather Clear -> Rain -> Snow -> back to Clear.
//     * Rain: falling streak particles across the whole plot, small ripple
//       rings spawn continuously on the pond surface, every window (building
//       AND cottage) gets a subtle sliding rain-streak/wet tint, and every
//       tree's foliage darkens slightly (wet look) while it rains - restored
//       to the exact current season color the moment rain stops.
//     * Snow: falling snowflake particles (slower, drifting sideways), and a
//       slow build-up (not instant) of visible snow: a pale icy layer grows
//       across the pond, a light dusting spreads over the lawn, a snow cap
//       fades in on top of the building's roof AND the cottage's roof, a
//       small snow cap fades in at the tip of every tree, and every window
//       gets a frosted edge. All of this melts back away (fades out) once
//       weather leaves Snow, at the same gradual pace.
//     Works independently of Space/L/P/S/N - none of their behavior changed.
//
// Revision notes (round 5):
//   - Rain particles were rendering as oversized rectangular blobs instead of
//     thin realistic drops. Fixed by shrinking the particle sprite size and
//     narrowing the streak texture used for each raindrop sprite (see
//     rainStreakTexture() in scene/texture-utils.js and the rainMat
//     "size"/"opacity" values in scene/weather.js).
//   - The window "rain effect" wasn't actually reading as rain: the
//     building's shared glass shader streaks were too faint/sparse, and the
//     cottage windows only got a flat, static blue tint (no motion at all).
//     Fixed both: the shader streaks on the building's glass are now denser,
//     faster and more visible (see scene/shaders.js's fragment shader's Rain
//     block), and the cottage windows now use an actual animated streak
//     texture (rainWindowStreakTexture()) whose vertical offset is scrolled
//     every frame in updateWeather() (scene/weather.js), so real diagonal/
//     vertical streaks visibly slide down the cottage glass while it rains,
//     fading in/out with weatherAmt exactly as before.
//
// Revision notes (round 6):
//   - Play field now uses a real loaded image texture (from the project's own
//     /texture folder, same place as the other texture files) instead of the
//     old procedural stripes+boundary-line+center-circle canvas texture, so
//     it reads as a plain kids' playground surface rather than a sports pitch.
//     Path/filename: ./texture/playground-texture.jpg - drop the image there
//     (or edit the path in scene/playground.js to match whatever you name it.
//   - The fence around the play field is no longer a fully sealed rectangle:
//     the side facing the houses/pond now has a gap (a "gate" opening) so it
//     reads as an accessible playground rather than a locked box.
//   - Fixed a tree landing inside the play field's fence (visible in the
//     feedback screenshot): perimeter-ring and distant-treeline tree spots
//     that fall inside/near the field's footprint are now skipped, so the
//     playground area stays clear of trees.
//
// Revision notes (round 7):
//   - House body, house door, cottage body and cottage door each now use real
//     loaded image textures from ./texture/ (house_texture1-4.jpg,
//     house_door_texture1-3.jpg, cottage_texture1-3.jpg, cottage_door_1-2.jpg)
//     instead of procedural canvas textures.
//   - All four now change independently on a plain mouse click on that exact
//     part: click the house body -> next house texture; click the house door
//     -> next house door texture; click the cottage body -> next cottage
//     texture; click the cottage door -> next cottage door texture. Clicking
//     empty ground still toggles Morning/Day/Evening/Night as before. The
//     old 4-second auto-cycle on the cottage texture has been removed since
//     the cottage now only changes texture on click, same as the house.
//
// Revision notes (round 8 - THIS FILE):
//   - Split the single ~1800-line file into one module per concern, all
//     wired together from here, so no single file is more than a few hundred
//     lines and each part of the scene is easy to point to when asked about
//     it (e.g. in a viva/demo):
//       scene/core.js             renderer, scene, camera, shared state
//       scene/texture-utils.js    procedural canvas textures + sprite helpers
//       scene/shaders.js          the custom window glow/rain/frost shader
//       scene/shared-materials.js window frame/sill/mullion materials
//       scene/environment.js      lawn, walkways, pond, bridge, road, lamps
//       scene/playground.js       play field, fence + gate, goal posts
//       scene/trees.js            tree factory, tree placement, distant houses
//       scene/house.js            the main building + its click-to-cycle textures
//       scene/cottage.js          the cottage + its click-to-cycle textures
//       scene/lighting.js         ambient/sun/moon/orbit light + day-night stages
//       scene/weather.js          season cycle + rain/snow weather system
//       scene/controls.js         camera orbit + mouse/keyboard interaction
//     No behavior was changed - every value, function and code path here is
//     the same as before, just organized into files.
// ============================================================

import { scene, camera, renderer, clock } from './scene/core.js';
import { windowShaderUniforms } from './scene/shaders.js';

// Order matters here only in that a module must be imported before anything
// that reads the values it creates - see each module's own header comment
// for exactly what it needs from earlier modules.
import './scene/environment.js';
import './scene/playground.js';
import './scene/house.js';
import './scene/cottage.js';
import { applyDayStage } from './scene/lighting.js';
import './scene/trees.js';
import { updateWeather } from './scene/weather.js';
import { updateCameraOrbit, updateLightOrbit } from './scene/controls.js';

console.log('houses-scene.js loaded');

// Apply the initial (Morning) day stage now that the building, cottage,
// pond glints, porch/roof lamps and street lamps all exist.
applyDayStage(0);

// ---------- Animation loop ----------
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const elapsed = clock.elapsedTime;

  updateCameraOrbit(delta);
  updateLightOrbit(delta);

  windowShaderUniforms.uTime.value = elapsed;

  updateWeather(delta, elapsed);

  renderer.render(scene, camera);
}
animate();
