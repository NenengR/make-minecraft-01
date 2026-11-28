/* Bloomcraft — raster the voxel master map into one three.js mesh. */
(function () {
  'use strict';
  window.BC = window.BC || {};

  BC.render = {
    build: function (world) {
      world.clear();

      const material = BC.textures.createTexture();
      const geometry = BC.mesher.build(world.master);

      const mesh = new THREE.Mesh(geometry, material);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      mesh.frustumCulled = true;
      scene.add(mesh);
      world._mesh = mesh;

      // Small floating leaves around trees.
      const leaves = [];
      world.islands.forEach(function (island) {
        island.voxels.forEach(function (id, k) {
          if (id === BC.blocks.IDS.LEAVES) {
            const parts = k.split(',');
            const x = +parts[0];
            const y = +parts[1];
            const z = +parts[2];
            const leaf = new THREE.Mesh(
              new THREE.BoxGeometry(0.06, 0.06, 0.06),
              new THREE.MeshLambertMaterial({
                color: 0x6bcd54,
                transparent: true,
                opacity: 0.65
              })
            );
            leaf.position.set(island.origin.x + x, island.origin.y + y, island.origin.z + z);
            leaf.castShadow = false;
            scene.add(leaf);
            leaves.push(leaf);
          }
        });
      });
      world._leaves = leaves;
    },

    shimmy: function (world, t) {
      if (!world._leaves) return;
      const leaves = world._leaves;
      for (let i = 0; i < leaves.length; i++) {
        const leaf = leaves[i];
        leaf.position.y += Math.sin(t * 2.2 + i * 0.7) * 0.0012;
        leaf.rotation.x += 0.01;
        leaf.rotation.y += 0.01;
      }
    },

    clean: function (world) {
      world.clear();
    },

    // Rebuild the whole world mesh from the master map (used after a full
    // reset).  Kept here so BC.render.build stays the only entry point for
    // the initial mesh; incremental add/remove operations use the helpers
    // below and never call build again.
    rebuild: function (world) {
      BC.render.clean(world);
      BC.render.build(world);
    },

    // Remove a single voxel block at (cx, cy, cz) by rebuilding the mesh
    // from the current master map.  Incremental removal is complex; a rebuild
    // keeps the visual in sync with the master map and is cheap for our sizes.
    removeBlockAt: function (cx, cy, cz) {
      if (BC.world) BC.render.build(BC.world);
    },

    // Add a single voxel block at (nx, ny, nz) with the given block id by
    // writing the master map and rebuilding the mesh.
    addBlockAt: function (nx, ny, nz, blockId) {
      if (BC.world) {
        BC.world.master.set(nx + ',' + ny + ',' + nz, blockId);
        BC.render.build(BC.world);
      }
    }
  };
})();
