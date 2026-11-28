// Bloomcraft — block types and the cube face table used by the mesher.
/* Bloomcraft — block types and the cube face table used by the mesher. */
// Ronde 1/3: IDS + DEFS blocks + VINE/CRYSTAL/SUNBLOOM/BEACON.
(function () {
  'use strict';
  window.BC = window.BC || {};

  const T = BC.textures.TILES;

  const IDS = {
    AIR: 0,
    GRASS: 1,
    DIRT: 2,
    STONE: 3,
    WOOD: 4,
    LEAVES: 5,
    VINE: 6,
    CRYSTAL: 7,
    SUNBLOOM: 8,
    BEACON: 9
  };

  // Corners are listed counter-clockwise as seen from outside.
  // uv: 0..1 coordinates matching the corner order.
  const FACES = [
    {
      key: 'top',
      dir: [0, 1, 0],
      light: 1.0,
      corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
      uv: [[0, 0], [1, 0], [1, 1], [0, 1]]
    },
    {
      key: 'bottom',
      dir: [0, -1, 0],
      light: 0.55,
      corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
      uv: [[0, 0], [1, 0], [1, 1], [0, 1]]
    },
    {
      key: 'side',
      dir: [0, 0, 1],
      light: 0.84,
      corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
      uv: [[0, 0], [1, 0], [1, 1], [0, 1]]
    },
    {
      key: 'side',
      dir: [0, 0, -1],
      light: 0.78,
      corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
      uv: [[0, 0], [1, 0], [1, 1], [0, 1]]
    },
    {
      key: 'side',
      dir: [1, 0, 0],
      light: 0.7,
      corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
      uv: [[0, 0], [1, 0], [1, 1], [0, 1]]
    },
    {
      key: 'side',
      dir: [-1, 0, 0],
      light: 0.7,
      corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
      uv: [[0, 0], [1, 0], [1, 1], [0, 1]]
    }
  ];

  const DEFS = {};
  DEFS[IDS.GRASS] = { name: 'Rumput', top: T.GRASS_TOP, side: T.GRASS_SIDE, bottom: T.DIRT };
  DEFS[IDS.DIRT] = { name: 'Tanah', top: T.DIRT, side: T.DIRT, bottom: T.DIRT };
  DEFS[IDS.STONE] = { name: 'Batu', top: T.STONE, side: T.STONE, bottom: T.STONE };
  DEFS[IDS.WOOD] = { name: 'Kayu', top: T.WOOD_TOP, side: T.WOOD_SIDE, bottom: T.WOOD_TOP };
  DEFS[IDS.LEAVES] = { name: 'Daun', top: T.LEAVES, side: T.LEAVES, bottom: T.LEAVES };
  DEFS[IDS.VINE] = { name: 'Rambat', top: T.GRASS_TOP, side: T.GRASS_SIDE, bottom: T.DIRT, isPlant: true };
  DEFS[IDS.CRYSTAL] = { name: 'Kristal', top: T.STONE, side: T.STONE, bottom: T.STONE, isGlowing: true, color: 0x88ddff };
  DEFS[IDS.SUNBLOOM] = { name: 'Sunbloom', top: T.STONE, side: T.STONE, bottom: T.STONE, isGlowing: true, color: 0xffdd44 };
  DEFS[IDS.BEACON] = { name: 'Beacon', top: T.STONE, side: T.STONE, bottom: T.STONE, isGlowing: true, color: 0xff8800, isBeacon: true };

  BC.blocks = {
    IDS: IDS,
    FACES: FACES,
    get: function (id) {
      return DEFS[id];
    }
  };
})();
