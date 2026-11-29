// Bloomcraft — seeds: tanam di blok, tumbuh jadi vine/crystal/sunbloom.
/* Bloomcraft — seeds: tanam di blok, tumbuh jadi vine/crystal/sunbloom. */
// Ronde 3: sistem seeds (tanam E, tumbuh vine/crystal/sunbloom).
(function () {
  'use strict';
  window.BC = window.BC || {};

  window.BC = window.BC || {};
  const B = BC.blocks.IDS;

  // Block IDs baru untuk seeds.
  const SEED_IDS = {
    VINE: 6,        // rambat menjembatani jurang
    CRYSTAL: 7,     // kristal bercahaya (decoration)
    SUNBLOOM: 8,    // bunga matahari, butuh 12 untuk beacon
    BEACON: 9       // menara beacon (aktif saat 12 sunbloom)
  };

  // Tambah ke IDS.
  Object.assign(B, SEED_IDS);

  // Status tanaman yang tumbuh.
  const plants = new Map(); // key -> { type, age, maxAge, pos }

  BC.seeds = {
    IDS: SEED_IDS,
    plants: plants,

    // Types seed yang bisa ditanam.
    types: {
      vine: {
        id: SEED_IDS.VINE,
        name: 'Rambat',
        maxAge: 4,        // detik tumbuh
        growthRate: 0.25, // blok per detik
        color: 0x4a9a35
      },
      crystal: {
        id: SEED_IDS.CRYSTAL,
        name: 'Kristal',
        maxAge: 2,
        growthRate: 1,
        color: 0x88ddff,
        glowing: true
      },
      sunbloom: {
        id: SEED_IDS.SUNBLOOM,
        name: 'Sunbloom',
        maxAge: 3,
        growthRate: 0.33,
        color: 0xffdd44,
        glowing: true
      }
    },

    // Tanam seed di blok yang ditunjuk (E key).
    plant: function (player, targetBlock) {
      if (!targetBlock) return false;
      const { cx, cy, cz } = targetBlock;
      const key = cx + ',' + cy + ',' + cz;

      // Cek apakah blok sudah ada tanaman.
      if (plants.has(key)) {
        BC.ui.showToast('Sudah ada tanaman di sini');
        return false;
      }

      // Pilih tipe seed berdasarkan konteks:
      // - Di atas sunbloom: tanam sunbloom lagi
      // - Di jurang/vine area: vine
      // - Default: crystal
      const existingId = BC.world.master.get(key);
      let typeName = 'crystal';

      if (existingId === B.SUNBLOOM) {
        typeName = 'sunbloom';
      } else if (cy < BC.world.landingTop - 5) {
        // Area rendah: vine untuk menjembatani
        typeName = 'vine';
      }

      const type = this.types[typeName];
      if (!type) return false;

      // Set blok jadi tanaman.
      BC.world.master.set(key, type.id);

      // Registrasi tanaman.
      plants.set(key, {
        type: typeName,
        age: 0,
        maxAge: type.maxAge,
        growthRate: type.growthRate,
        pos: { x: cx, y: cy, z: cz },
        targetId: type.id
      });

      // Sound.
      if (BC.audio && BC.audio.cue) BC.audio.cue('plant');

      // Rebuild mesh untuk blok baru.
      if (BC.render && BC.render.addBlockAt) {
        BC.render.addBlockAt(cx, cy, cz, type.id);
      }

      BC.ui.showToast('Menanam ' + type.name);

      // Update HUD sunbloom count.
      BC.ui.updateSunbloomCount();

      return true;
    },

    // Update semua tanaman: tua, ganti jadi blok permanen.
    update: function (dt) {
      const toRemove = [];

      plants.forEach((plant, key) => {
        plant.age += dt;

        if (plant.age >= plant.maxAge) {
          // Tumbuh jadi blok final.
          const { x, y, z } = plant.pos;
          const finalId = plant.targetId;

          // Pastikan blok masih di master (bisa di-gali pemain).
          const existing = BC.world.master.get(key);
          if (existing !== plant.targetId || existing === B.AIR) {
            // Pemain menghapus sebelum tumbuh.
            toRemove.push(key);
            return;
          }

          // Pertahankan blok, tanaman selesai.
          toRemove.push(key);

          // Jika sunbloom, cek beacon.
          if (finalId === B.SUNBLOOM) {
            BC.ui.updateSunbloomCount();
            if (BC.beacon && BC.beacon.check) BC.beacon.check();
          }
        }
      });

      // Hapus tanaman yang sudah jadi.
      for (const key of toRemove) {
        plants.delete(key);
      }
    },

    // Hitung sunbloom yang ada.
    countSunbloom: function () {
      let count = 0;
      if (BC.world.master) {
        BC.world.master.forEach((id, key) => {
          if (id === B.SUNBLOOM) count++;
        });
      }
      return count;
    },

    // Hapus semua tanaman (saat reset).
    clear: function () {
      plants.clear();
    }
  };
})();
