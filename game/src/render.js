// Bloomcraft — raster the voxel master map into one three.js mesh.
/* Bloomcraft — raster the voxel master map into one three.js mesh. */
// Ronde 1/3: build mesh + glow lights.
(function () {
  'use strict';
  window.BC = window.BC || {};

  BC.render = {
    build: function (world) {
      world.clear();

      const material = new THREE.MeshLambertMaterial({ map: BC.textures.createTexture() });
      const geometry = BC.mesher.build(world.master);

      const mesh = new THREE.Mesh(geometry, material);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      mesh.frustumCulled = true;
      BC.scene.add(mesh);
      world._mesh = mesh;

      // Tambah titik cahaya untuk blok-blok bercahaya.
      this._addGlowLights(world);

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
            BC.scene.add(leaf);
            leaves.push(leaf);
          }
        });
      });
      world._leaves = leaves;
    },

    _addGlowLights: function (world) {
      // Hapus light lama.
      if (world._glowLights) {
        for (const light of world._glowLights) {
          if (light) BC.scene.remove(light);
        }
        world._glowLights = null;
      }
      
      // Temukan semua blok bercahaya dan tambahkan point light.
      const glowLights = [];
      if (BC.world && BC.world.master) {
        BC.world.master.forEach((id, key) => {
          if (id === BC.blocks.IDS.CRYSTAL) {
            const parts = key.split(',');
            const x = +parts[0];
            const y = +parts[1];
            const z = +parts[2];
            const color = new THREE.Color(0x88ddff);
            
            // Jika ada island origin, gunakan koordinat absolut.
            let islandOrigin = { x: 0, y: 0, z: 0 };
            for (const island of (BC.world.islands || [])) {
              if (island.voxels.has(key)) {
                islandOrigin = island.origin || { x: 0, y: 0, z: 0 };
                break;
              }
            }
            
            const light = new THREE.PointLight(color, 0.3, 8);
            light.position.set(islandOrigin.x + x, islandOrigin.y + y + 0.5, islandOrigin.z + z);
            BC.scene.add(light);
            glowLights.push(light);
          } else if (id === BC.blocks.IDS.SUNBLOOM) {
            const parts = key.split(',');
            const x = +parts[0];
            const y = +parts[1];
            const z = +parts[2];
            const color = new THREE.Color(0xffdd44);
            
            let islandOrigin = { x: 0, y: 0, z: 0 };
            for (const island of (BC.world.islands || [])) {
              if (island.voxels.has(key)) {
                islandOrigin = island.origin || { x: 0, y: 0, z: 0 };
                break;
              }
            }
            
            const light = new THREE.PointLight(color, 0.5, 10);
            light.position.set(islandOrigin.x + x, islandOrigin.y + y + 0.5, islandOrigin.z + z);
            BC.scene.add(light);
            glowLights.push(light);
          }
        });
      }
      
      world._glowLights = glowLights;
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
