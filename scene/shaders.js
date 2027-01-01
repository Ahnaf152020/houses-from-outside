// ============================================================
// shaders.js
// Custom shader material (requirement: custom shaders) used for the main
// building's window glass. Handles the pulsing glow, the diagonal light
// streak, and the rain/frost weather overlays entirely on the GPU.
// uTime is driven every frame from houses-scene.js; uWeather/uWeatherAmt
// are driven from weather.js.
// ============================================================

import * as THREE from 'three';

export const windowShaderUniforms = {
  uTime: { value: 0 },
  uColor: { value: new THREE.Color(0xffe28a) },
  uWeather: { value: 0 },
  uWeatherAmt: { value: 0 }
};

export const windowShaderMaterial = new THREE.ShaderMaterial({
  uniforms: windowShaderUniforms,
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uColor;
    uniform float uWeather;
    uniform float uWeatherAmt;
    varying vec2 vUv;
    void main() {
      float pulse = 0.75 + 0.25 * sin(uTime * 1.6 + vUv.x * 8.0);
      vec3 base = uColor * pulse;

      float streak = smoothstep(0.15, 0.0, abs((vUv.x + vUv.y) - 1.0));
      base += vec3(1.0, 1.0, 0.9) * streak * 0.35;

      float edge = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x)
                 * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
      base *= mix(0.75, 1.0, edge);

      if (uWeather > 0.5 && uWeather < 1.5) {
        float streakY = fract(vUv.y * 5.0 - uTime * 0.9 + sin(vUv.x * 24.0) * 0.06);
        float rainStreak = smoothstep(0.0, 0.025, streakY) * smoothstep(0.09, 0.025, streakY);
        base = mix(base, base + vec3(0.35, 0.45, 0.55), rainStreak * uWeatherAmt * 0.85);
      }

      if (uWeather > 1.5) {
        float frostEdge = 1.0 - edge;
        base = mix(base, vec3(0.85, 0.92, 1.0), frostEdge * uWeatherAmt * 0.75);
      }

      gl_FragColor = vec4(base, 1.0);
    }
  `
});
