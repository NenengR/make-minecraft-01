// Bloomcraft — world setup: three floating islands and a shared voxel master map.
/* Bloomcraft — world setup: three floating islands and a shared voxel master map. */
// Ronde 1/3: generate pulau + beacon block.
(function () {
  'use strict';
  window.BC = window.BC || {};

  BC.world = {
    generate: function (rng) {
      const layout = [
        { angle: rng.range(-18, -13), dist: rng.range(44, 54), scale: 11 },
        { angle: rng.range(35, 45),   dist: rng.range(30, 40),  scale: 9 },
        { angle: rng.range(162, 175), dist: rng.range(36, 46),  scale: 8 }
      ];

      const islands = [];
      for (let i = 0; i < layout.length; i++) {
        const row = layout[i];
        const rad = row.angle * Math.PI / 180;
        const cx = Math.round(Math.cos(rad) * row.dist);
        const cz = Math.round(Math.sin(rad) * row.dist);
        const scale = row.scale;
        const rx = scale + rng.range(-1, 1);
        const rz = scale + rng.range(-1.2, 0.6);
        const baseY = Math.round(rng.range(7, 12));
        const seed = (rng.next() * 1e9) | 0;
        const treeCount = Math.min(Math.round(scale * 0.55 + rng.range(1, 3)), i === 0 ? 5 : 4);

        const island = BC.island.generate(rng, {
          cx: cx,
          cz: cz,
          baseY: baseY,
          rx: rx,
          rz: rz,
          seed: seed,
          treeCount: treeCount,
          clearRadius: i === 0 ? 4 : 0
        });
        island.origin = new THREE.Vector3(cx, 0, cz);
        island.radius = Math.max(rx, rz);
        island.name = BC.config.world.islandNames[i] || 'Pulau ' + (i + 1);

        islands.push(island);
      }

      // Master voxel map: union of all three island voxel maps.
      const master = new Map();
      for (const island of islands) {
        island.voxels.forEach(function (id, k) {
          master.set(k, id);
        });
      }

      // Tambah beacon di pulau pertama (untuk ronde 3).
      const firstIsland = islands[0];
      if (firstIsland) {
        const bx = Math.round(firstIsland.origin.x);
        const bz = Math.round(firstIsland.origin.z);
        const by = firstIsland.topY + 1;
        const beaconKey = bx + ',' + by + ',' + bz;
        if (!master.has(beaconKey)) {
          master.set(beaconKey, BC.blocks.IDS.BEACON);
          firstIsland.voxels.set(beaconKey, BC.blocks.IDS.BEACON);
        }
      }

      // Landing position: start near the center of the largest island.
      let landing = islands[0].origin.clone();
      for (const island of islands) {
        const d1 = Math.abs(island.origin.x) + Math.abs(island.origin.z);
        const d2 = Math.abs(landing.x) + Math.abs(landing.z);
        if (d1 < d2) {
          landing.copy(island.origin);
        }
      }
      const landingTop = islands.reduce(function (best, is) {
        return is.topY > best ? is.topY : best;
      }, 0);

      return {
        islands: islands,
        master: master,
        landingOrigin: landing,
        landingTop: landingTop
      };
    },

    clear: function () {
      window.BC = window.BC || {};
      if (this._mesh) {
        BC.scene.remove(this._mesh);
        if (this._mesh.geometry) this._mesh.geometry.dispose();
        this._mesh = null;
      }
      if (this._leaves) {
        for (const leaf of this._leaves) BC.scene.remove(leaf);
        this._leaves = null;
      }
    }
  };
})();
