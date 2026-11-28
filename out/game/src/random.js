/* Bloomcraft — seeded random numbers and smooth noise. */
(function () {
  'use strict';
  window.BC = window.BC || {};

  function hashInt(x, y, seed) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 69069);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  // Value noise in [0, 1] with smooth bilinear interpolation.
  function valueNoise2(x, y, seed) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const tx = smooth(x - xi);
    const ty = smooth(y - yi);
    const a = hashInt(xi, yi, seed);
    const b = hashInt(xi + 1, yi, seed);
    const c = hashInt(xi, yi + 1, seed);
    const d = hashInt(xi + 1, yi + 1, seed);
    const top = a + (b - a) * tx;
    const bottom = c + (d - c) * tx;
    return top + (bottom - top) * ty;
  }

  // Fractal value noise in [0, 1].
  function fbm2(x, y, seed, octaves) {
    let total = 0;
    let amplitude = 1;
    let norm = 0;
    let frequency = 1;
    for (let i = 0; i < (octaves || 3); i++) {
      total += valueNoise2(x * frequency, y * frequency, (seed + i * 1013) >>> 0) * amplitude;
      norm += amplitude;
      amplitude *= 0.5;
      frequency *= 2;
    }
    return total / norm;
  }

  BC.random = {
    make: function (seed) {
      let state = (seed >>> 0) || 1; // mulberry32
      const next = function () {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      return {
        next: next,
        range: function (min, max) {
          return min + next() * (max - min);
        },
        int: function (min, max) {
          return Math.floor(min + next() * (max - min + 1));
        },
        pick: function (list) {
          return list[Math.floor(next() * list.length)];
        },
        chance: function (p) {
          return next() < p;
        }
      };
    },
    valueNoise2: valueNoise2,
    fbm2: fbm2
  };
})();
