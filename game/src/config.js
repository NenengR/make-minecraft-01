// Bloomcraft — shared tuning constants.
/* Bloomcraft — shared tuning constants. */
// Ronde 1/2/3: konfigurasi world, player, seed types, nightDuration.
(function () {
  'use strict';
  window.BC = window.BC || {};

  BC.config = {
    world: {
      islandCount: 3,
      ringRadius: 16,
      islandNames: ['Pulau Fajar', 'Pulau Lumut', 'Pulau Senja'],
      islandHeights: [9, 10, 8],
      // Ronde 3: timer malam.
      nightDuration: 360,  // 6 menit dalam detik
      dayLength: 360       // juga 6 menit, total siklus 12 menit
    },
    player: {
      radius: 0.32,
      height: 1.72,
      walkSpeed: 5.8,
      gravity: 26,
      jumpSpeed: 11.2,
      stepHeight: 1.05,
      coyoteTime: 0.12,
      jumpBuffer: 0.16,
      respawnBelowY: -32,
      turnSpeed: 12
    },
    camera: {
      fov: 66,
      distance: 6.4,
      minDistance: 0.9,
      targetHeight: 1.45,
      mouseSensitivity: 0.0024,
      minElevation: 0.06,
      maxElevation: 1.18,
      followSharpness: 16
    },
    render: {
      fogColor: 0xcfe7f3,
      fogNear: 85,
      fogFar: 240,
      pixelRatioCap: 2
    },

    // Block ids the player can place/break (selected with 1-5).
    // Order matters for the HUD label and for the palette cycling.
    placeableIds: [
      BC.blocks.GRASS,
      BC.blocks.DIRT,
      BC.blocks.STONE,
      BC.blocks.WOOD,
      BC.blocks.LEAVES
    ],

    // Ronde 3: seeds yang bisa ditanam dengan E.
    seedTypes: ['vine', 'crystal', 'sunbloom']
  };

  // Current block the player is holding for placement. Defaults to grass.
  BC.config.selectedPlaceBlockId = BC.config.placeableIds[0];

  // Returns a human readable label for a placeable id, for the HUD.
  BC.config.labelForPlaceBlock = function (id) {
    const byId = {
      [BC.blocks.GRASS]: 'Rumput',
      [BC.blocks.DIRT]: 'Tanah',
      [BC.blocks.STONE]: 'Batu',
      [BC.blocks.WOOD]: 'Kayu',
      [BC.blocks.LEAVES]: 'Daun',
      [BC.blocks.VINE]: 'Rambat',
      [BC.blocks.CRYSTAL]: 'Kristal',
      [BC.blocks.SUNBLOOM]: 'Sunbloom',
      [BC.blocks.BEACON]: 'Beacon'
    };
    return byId[id] || '?';
  };

  // Cycle to the next placeable block id (wrap around).  Returns the new id.
  BC.config.cyclePlaceBlock = function () {
    const list = BC.config.placeableIds;
    const cur = BC.config.selectedPlaceBlockId;
    let idx = list.indexOf(cur);
    if (idx < 0) idx = 0;
    idx = (idx + 1) % list.length;
    BC.config.selectedPlaceBlockId = list[idx];
    return BC.config.selectedPlaceBlockId;
  };
})();
