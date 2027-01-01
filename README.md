# Houses from Outside

An interactive 3D scene of a building and a cottage, built with Three.js. The camera and a point light orbit the houses while you change the textures, time of day, season and weather.

Final project for **CSE4204: Computer Graphics Lab**, Ahsanullah University of Science and Technology (AUST).

**[Live demo](https://YOUR-USERNAME.github.io/houses-from-outside/)** (best on a computer, see the [note for phones](#on-a-phone-or-tablet))

![The scene in daytime](screenshots/day.jpg)

| Autumn | Night | Snow |
|---|---|---|
| ![Autumn](screenshots/autumn.jpg) | ![Night](screenshots/night.jpg) | ![Snow](screenshots/snow.jpg) |

## Features

- **Orbiting camera** that circles the houses, with manual drag and zoom
- **Click-to-change textures** on the building, the cottage and both of their doors
- **Orbiting light** that casts moving shadows
- **Four times of day:** morning, day, evening and night, each with its own sky, fog and lamp settings
- **Four seasons** that advance automatically every 6 seconds, with trees that lose their leaves in winter
- **Rain and snow** with particles, pond ripples, wet ground and gradual snow build-up
- **Custom GLSL shader** for the building's windows, covering glow, rain streaks and frost
- **Surroundings** including a pond with a bridge, a road with street lamps, and a fenced football field

## Controls

| Input | Action |
|---|---|
| Drag | Rotate the camera (stops the automatic orbit) |
| Scroll | Zoom |
| Click a wall or door | Change that part's texture |
| Click anywhere else, or `N` | Next time of day |
| `T` | Next building texture |
| `C` | Next cottage texture |
| `S` | Next season |
| `W` | Next weather: clear, rain, snow |
| `Space` | Pause or resume the camera orbit |
| `L` | Pause or resume the light orbit |
| `P` | Pause or resume both orbits |
| `↑` / `↓` | Speed up or slow down the light |

### On a phone or tablet

The scene opens and the camera orbits on its own. Tapping works like clicking, so you can change textures and the time of day. Dragging, zooming and the keyboard shortcuts do not work on a touchscreen, so rain, snow and the pause controls need a computer.

## Course requirements

The assigned project called for a building and a cottage seen from outside.

| Requirement | Where it is met |
|---|---|
| Camera moves around the houses | `scene/controls.js` |
| Cottage texture changes | `scene/cottage.js`, by click or `C` |
| Light rotates around the building | `scene/lighting.js`, moved each frame by `scene/controls.js` |
| Custom shader | `scene/shaders.js` |
| Perspective camera | `scene/core.js` |
| Keyboard and mouse interaction | `scene/controls.js` |

## How it works

- **Orbiting light:** each frame the light moves to `(xc + r cos θ, h, zc + r sin θ)`, where `(xc, zc)` is the building's position, `r` is the orbit radius and `h` is a fixed height near the roof. The arrow keys change how fast `θ` grows.
- **Clicks:** a ray is cast from the camera through the pointer. Doors are checked before walls, so clicking a door never changes the wall behind it. Dragging does not count as a click.
- **Seasons:** tree and lawn colours blend to the new season over 3 seconds. In winter the leaves also shrink to nothing, leaving bare branches.
- **Weather:** rain and snow are particle systems. Snow builds up gradually on the ground, pond, roofs and trees, then melts when the weather changes.
- **Window shader:** a time value updated every frame drives the glow and the rain streaks, and the current weather controls how much rain or frost appears.

## Run it locally

There is nothing to build, and Three.js is included. The page does need a local web server, because browsers block JavaScript modules opened directly from disk.

From the project folder, run:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Project structure

```
index.html              Page and on-screen help
houses-scene.js         Entry point and animation loop
scene/
  core.js               Renderer, scene, camera and shared state
  controls.js           Camera orbit, light orbit, mouse and keyboard
  lighting.js           Sun, moon, orbiting light and times of day
  weather.js            Seasons, rain and snow
  shaders.js            Window shader
  house.js              Main building
  cottage.js            Cottage
  environment.js        Lawn, paths, pond, bridge, road and lamps
  playground.js         Football field, fence and goal
  trees.js              Trees and distant houses
  texture-utils.js      Textures generated in code
  shared-materials.js   Shared window-frame materials
texture/                Image textures
vendor/                 Three.js 0.160.0
```

## Authors

Made by Group 08, Section A2.

| Author | Worked on |
|---|---|
| **Ahnaf Amer** | Window shader, lighting and times of day, building and cottage, seasons and weather, keyboard controls, environment and playground |
| **Khaled Hasan Ratin** | Camera and orbiting-light controls, mouse controls, textures generated in code and shared materials, trees and distant houses |

## Credits

Built with [Three.js](https://threejs.org/), used under the [MIT License](vendor/three-LICENSE.txt).
