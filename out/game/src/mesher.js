/* Bloomcraft — turn a voxel map into one culled, textured BufferGeometry. */
(function () {
  'use strict';
  window.BC = window.BC || {};

  BC.mesher = {
    build: function (voxels) {
      const positions = [];
      const normals = [];
      const uvs = [];
      const colors = [];
      const indices = [];
      const faces = BC.blocks.FACES;

      voxels.forEach(function (id, k) {
        const parts = k.split(',');
        const x = +parts[0];
        const y = +parts[1];
        const z = +parts[2];
        const def = BC.blocks.get(id);
        if (!def) return;

        for (let f = 0; f < faces.length; f++) {
          const face = faces[f];
          const nx = x + face.dir[0];
          const ny = y + face.dir[1];
          const nz = z + face.dir[2];
          // Skip faces hidden by a neighbouring block.
          if (voxels.has(nx + ',' + ny + ',' + nz)) continue;

          const tile = face.key === 'top' ? def.top : face.key === 'bottom' ? def.bottom : def.side;
          const uv = BC.textures.tileUV(tile);
          const base = positions.length / 3;

          for (let c = 0; c < 4; c++) {
            const corner = face.corners[c];
            positions.push(x + corner[0], y + corner[1], z + corner[2]);
            normals.push(face.dir[0], face.dir[1], face.dir[2]);
            uvs.push(uv.u0 + face.uv[c][0] * uv.du, uv.v0 + face.uv[c][1] * uv.dv);
            colors.push(face.light, face.light, face.light);
          }

          indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      });

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setIndex(indices);
      geometry.computeBoundingSphere();
      return geometry;
    }
  };
})();
