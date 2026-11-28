/* Bloomcraft — generate the voxels of one floating island. */
(function () {
  'use strict';
  window.BC = window.BC || {};

  const B = BC.blocks.IDS;

  function key(x, y, z) {
    return x + ',' + y + ',' + z;
  }

  BC.island = {
    /**
     * Builds a single floating island: a grassy top over dirt and stone,
     * a jagged stone underside, and a few small trees.
     * Returns voxels plus metadata used for meshing and spawning.
     */
    generate: function (rng, opts) {
      const cx = opts.cx;
      const cz = opts.cz;
      const baseY = opts.baseY;
      const rx = opts.rx;
      const rz = opts.rz;
      const seed = opts.seed >>> 0;
      const voxels = new Map();
      const tops = new Map();
      const bottoms = new Map();

      const put = function (x, y, z, id) {
        voxels.set(key(x, y, z), id);
      };

      const w1 = rng.range(0, Math.PI * 2);
      const w2 = rng.range(0, Math.PI * 2);
      const w3 = rng.range(0, Math.PI * 2);

      const wobble = function (x, z) {
        const a = Math.atan2(z - cz, x - cx);
        return 1 + 0.13 * Math.sin(3 * a + w1) + 0.08 * Math.sin(5 * a + w2) + 0.05 * Math.sin(7 * a + w3);
      };

      const heightAt = function (x, z) {
        const n = BC.random.fbm2(x * 0.1, z * 0.1, seed, 3);
        return baseY + Math.round((n - 0.5) * 4.4);
      };

      const x0 = Math.floor(cx - rx * 1.4);
      const x1 = Math.ceil(cx + rx * 1.4);
      const z0 = Math.floor(cz - rz * 1.4);
      const z1 = Math.ceil(cz + rz * 1.4);

      for (let x = x0; x <= x1; x++) {
        for (let z = z0; z <= z1; z++) {
          const dx = (x - cx) / rx;
          const dz = (z - cz) / rz;
          const d = Math.sqrt(dx * dx + dz * dz);
          if (d > wobble(x, z)) continue;

          const top = heightAt(x, z);
          const depth = Math.max(2, Math.round(2.5 + (1 - d) * 6 + (rng.next() - 0.5) * 2.2));
          const ck = x + ',' + z;
          tops.set(ck, top);
          bottoms.set(ck, top - depth);

          for (let i = 0; i <= depth; i++) {
            const y = top - i;
            let id = B.STONE;
            if (i === 0) id = B.GRASS;
            else if (i <= 3) id = B.DIRT;
            put(x, y, z, id);
          }
        }
      }

      // Jagged stone spikes hanging below the island.
      const spikeCount = Math.round(rx * rz * 0.045);
      for (let i = 0; i < spikeCount; i++) {
        const a = rng.range(0, Math.PI * 2);
        const rr = Math.sqrt(rng.next()) * 0.85;
        const x = Math.round(cx + Math.cos(a) * rx * rr);
        const z = Math.round(cz + Math.sin(a) * rz * rr);
        const bottom = bottoms.get(x + ',' + z);
        if (bottom === undefined) continue;
        const len = rng.int(1, 5);
        for (let j = 1; j <= len; j++) {
          if (!voxels.has(key(x, bottom - j, z))) put(x, bottom - j, z, B.STONE);
        }
      }

      // Small trees: wood trunk with a leafy canopy.
      const placed = [];
      const wanted = opts.treeCount || 0;
      const clearRadius = opts.clearRadius || 0;
      let made = 0;
      for (let attempt = 0; attempt < wanted * 8 && made < wanted; attempt++) {
        const a = rng.range(0, Math.PI * 2);
        const rr = Math.sqrt(rng.next()) * 0.6;
        const tx = Math.round(cx + Math.cos(a) * rx * rr);
        const tz = Math.round(cz + Math.sin(a) * rz * rr);
        const top = tops.get(tx + ',' + tz);
        if (top === undefined) continue;
        if (Math.hypot(tx - cx, tz - cz) < clearRadius) continue;
        let tooClose = false;
        for (let p = 0; p < placed.length; p++) {
          if (Math.hypot(placed[p][0] - tx, placed[p][1] - tz) < 3.4) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const h = rng.int(3, 5);
        for (let y = 1; y <= h; y++) put(tx, top + y, tz, B.WOOD);

        const leafBase = top + h - 2;
        for (let ly = 0; ly <= 3; ly++) {
          const y = leafBase + ly;
          const rad = ly === 3 ? 1 : 2;
          for (let lx = -rad; lx <= rad; lx++) {
            for (let lz = -rad; lz <= rad; lz++) {
              const manhattan = Math.abs(lx) + Math.abs(lz);
              if (manhattan > rad + 1) continue;
              if (ly === 3 && manhattan > 1) continue;
              if (lx === 0 && lz === 0 && y <= top + h) continue;
              if (voxels.has(key(tx + lx, y, tz + lz))) continue;
              put(tx + lx, y, tz + lz, B.LEAVES);
            }
          }
        }

        placed.push([tx, tz]);
        made++;
      }

      const centerX = Math.round(cx);
      const centerZ = Math.round(cz);
      const centerTop = tops.get(centerX + ',' + centerZ);
      let lowest = Infinity;
      bottoms.forEach(function (bottom) {
        if (bottom < lowest) lowest = bottom;
      });

      return {
        name: '',
        center: { x: cx, z: cz },
        baseY: baseY,
        topY: centerTop === undefined ? baseY : centerTop,
        lowestY: lowest === Infinity ? baseY : lowest - 6,
        radius: Math.max(rx, rz),
        rx: rx,
        rz: rz,
        treeCount: made,
        voxels: voxels,
        tops: tops
      };
    }
  };
})();
