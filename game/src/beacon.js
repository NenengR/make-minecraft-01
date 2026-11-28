// Bloomcraft — beacon: nyala saat 12 sunbloom, beri bonus.
/* Bloomcraft — beacon: nyala saat 12 sunbloom, beri bonus. */
// Ronde 3: beacon aktif saat 12 sunbloom.
(function () {
  'use strict';
  window.BC = window.BC || {};

  const B = BC.blocks.IDS;

  let beaconPos = null;
  let beaconActive = false;
  let beaconLight = null;

  BC.beacon = {
    // Cek apakah beacon aktif.
    check: function () {
      const sunbloomCount = BC.seeds ? BC.seeds.countSunbloom() : 0;
      const needed = 12;

      if (sunbloomCount >= needed && !beaconActive) {
        beaconActive = true;

        // Temukan posisi beacon (blok BEACON di dunia).
        if (BC.world.master) {
          BC.world.master.forEach((id, key) => {
            if (id === B.BEACON) {
              const parts = key.split(',');
              beaconPos = {
                x: +parts[0],
                y: +parts[1],
                z: +parts[2]
              };
            }
          });
        }

        // Jika ada beacon light, nyalakan.
        if (beaconLight) {
          beaconLight.intensity = 1.0;
          beaconLight.color.setHex(0xff8800);
        }

        // Sound.
        if (BC.audio && BC.audio.cue) BC.audio.cue('beacon');

        BC.ui.showToast('Beacon menyala! Pemenang!');

        // Update HUD.
        if (BC.ui && BC.ui.updateBeaconStatus) {
          BC.ui.updateBeaconStatus();
        }

        return true;
      }

      return beaconActive;
    },

    // Set beacon light untuk diatur nanti.
    setLight: function (light) {
      beaconLight = light;
    },

    // Dapatkan status beacon.
    isActive: function () {
      return beaconActive;
    },

    // Reset beacon.
    reset: function () {
      beaconActive = false;
      beaconLight = null;
      beaconPos = null;
    }
  };
})();
