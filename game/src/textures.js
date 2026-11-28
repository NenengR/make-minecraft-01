// Bloomcraft — procedural pixel-art texture atlas for the block faces.
/* Bloomcraft — procedural pixel-art texture atlas for the block faces. */
// Ronde 1/3: TILES + painters untuk blok baru (vine/crystal/sunbloom/beacon).
(function () {
  'use strict';
  window.BC = window.BC || {};

  const TILE = 16;
  const COLS = 4;
  const ATLAS = TILE * COLS; // 64 x 64 px
  const INSET = 0.35 / ATLAS; // half-texel guard against atlas bleeding

  const TILES = {
    GRASS_TOP: 0,
    GRASS_SIDE: 1,
    DIRT: 2,
    STONE: 3,
    WOOD_SIDE: 4,
    WOOD_TOP: 5,
    LEAVES: 6,
    VINE: 7,
    CRYSTAL: 8,
    SUNBLOOM: 9,
    BEACON: 10
  };

  function randInt(a, b) {
    return a + Math.floor(Math.random() * (b - a + 1));
  }

  function pick(list) {
    return list[(Math.random() * list.length) | 0];
  }

  function chance(p) {
    return Math.random() < p;
  }

  function painter(ctx, ox, oy) {
    return {
      px: function (x, y, color) {
        ctx.fillStyle = color;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      },
      rect: function (x, y, w, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(ox + x, oy + y, w, h);
      }
    };
  }

  function paintGrassTop(p) {
    const greens = ['#67b544', '#5da83c', '#72c04d', '#7cca57', '#548f34'];
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.px(x, y, pick(greens));
    }
    for (let i = 0; i < 12; i++) p.px(randInt(0, 15), randInt(0, 15), '#8fd766');
    for (let i = 0; i < 4; i++) {
      const x = randInt(1, 14);
      const y = randInt(1, 14);
      const petal = pick(['#fff3c4', '#ffd9ea', '#ffef9e', '#fdfbf0']);
      p.px(x, y, petal);
      p.px(x + 1, y, petal);
      p.px(x, y + 1, petal);
      p.px(x, y, petal);
      p.px(x + 1, y + 1, '#f6c453');
    }
  }

  function paintGrassSide(p) {
    const dirt = ['#8a6242', '#83603f', '#92694a', '#7b573a'];
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.px(x, y, pick(dirt));
    }
    const drips = [3, 4, 3, 5, 4, 3, 2, 3, 4, 3, 5, 4, 3, 2, 3, 4];
    for (let x = 0; x < TILE; x++) {
      const depth = drips[x] + (chance(0.35) ? 1 : 0);
      for (let y = 0; y < depth; y++) p.px(x, y, pick(['#67b544', '#5da83c', '#72c04d']));
    }
    for (let i = 0; i < 5; i++) p.px(randInt(0, 15), randInt(6, 15), '#6c4c33');
  }

  function paintDirt(p) {
    const browns = ['#8a6242', '#83603f', '#92694a', '#7b573a'];
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.px(x, y, pick(browns));
    }
    for (let i = 0; i < 9; i++) p.px(randInt(0, 15), randInt(0, 15), '#6c4c33');
    for (let i = 0; i < 6; i++) p.px(randInt(0, 15), randInt(0, 15), '#a3785a');
  }

  function paintStone(p) {
    const greys = ['#8b8f95', '#858990', '#93979d', '#7e828a'];
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.px(x, y, pick(greys));
    }
    for (let i = 0; i < 5; i++) {
      let x = randInt(1, 14);
      let y = randInt(1, 13);
      const len = randInt(2, 5);
      for (let j = 0; j < len; j++) {
        p.px(x, y, '#6d7178');
        x += chance(0.5) ? 1 : 0;
        y += chance(0.4) ? 1 : 0;
        if (x > 15 || y > 15) break;
      }
    }
    for (let i = 0; i < 7; i++) p.px(randInt(0, 15), randInt(0, 15), '#a6aab0');
  }

  function paintWoodSide(p) {
    const browns = ['#7a5533', '#6f4c2d', '#845d38'];
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.px(x, y, pick(browns));
    }
    for (let x = 1; x < TILE; x += 3) {
      for (let y = 0; y < TILE; y++) {
        if (chance(0.72)) p.px(x, y, '#5f3f24');
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = randInt(1, 14);
      const y = randInt(1, 13);
      p.px(x, y, '#8e653e');
      p.px(x + 1, y, '#8e653e');
      p.px(x, y + 1, '#553720');
    }
  }

  function paintWoodTop(p) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        const ring = Math.floor(d) % 2 === 0;
        p.px(x, y, ring ? '#b08a5a' : '#9a7448');
      }
    }
    p.rect(7, 7, 2, 2, '#7d5a36');
  }

  function paintLeaves(p) {
    const greens = ['#4c9a35', '#3f8a2c', '#57a83f', '#36781f'];
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.px(x, y, pick(greens));
    }
    for (let i = 0; i < 12; i++) {
      const x = randInt(1, 14);
      const y = randInt(1, 14);
      p.px(x, y, '#2f6a22');
      p.px(x + 1, y, '#2f6a22');
      p.px(x, y + 1, '#2f6a22');
    }
    for (let i = 0; i < 8; i++) p.px(randInt(0, 15), randInt(0, 15), '#6bbb4d');
  }

  function paintVine(p) {
    // Rambat hijau di dinding.
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.px(x, y, '#3a7a2a');
    }
    for (let i = 0; i < 15; i++) {
      const x = randInt(0, 15);
      const y = randInt(0, 15);
      p.px(x, y, '#5a9a3a');
    }
    // Beberapa titik lebih terang.
    for (let i = 0; i < 6; i++) p.px(randInt(0, 15), randInt(0, 15), '#8aca5a');
  }

  function paintCrystal(p) {
    // Kristal biru bercahaya.
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const bright = (x + y) % 2 === 0;
        p.px(x, y, bright ? '#88ddff' : '#55aacc');
      }
    }
    for (let i = 0; i < 8; i++) p.px(randInt(0, 15), randInt(0, 15), '#aadfff');
  }

  function paintSunbloom(p) {
    // Bunga matahari kuning.
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.px(x, y, '#ddaa22');
    }
    // Pusat coklat.
    for (let y = 6; y <= 9; y++) {
      for (let x = 6; x <= 9; x++) p.px(x, y, '#8a5a2a');
    }
    // Kelopak kuning terang.
    for (let i = 0; i < 12; i++) {
      const x = randInt(1, 14);
      const y = randInt(1, 14);
      p.px(x, y, '#ffdd44');
      p.px(x + 1, y, '#ffdd44');
    }
  }

  function paintBeacon(p) {
    // Menara beacon oranye.
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) p.px(x, y, '#cc6600');
    }
    // Garis horizontal.
    for (let y = 2; y < TILE - 2; y += 3) {
      for (let x = 0; x < TILE; x++) p.px(x, y, '#ff8800');
    }
    // Titik bersinar.
    for (let i = 0; i < 10; i++) p.px(randInt(1, 14), randInt(1, 14), '#ffcc44');
  }

  const painters = [
    paintGrassTop,
    paintGrassSide,
    paintDirt,
    paintStone,
    paintWoodSide,
    paintWoodTop,
    paintLeaves,
    paintVine,
    paintCrystal,
    paintSunbloom,
    paintBeacon
  ];

  function createAtlasCanvas() {
    const canvas = document.createElement('canvas');
    canvas.width = ATLAS;
    canvas.height = ATLAS;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#5d7a4a';
    ctx.fillRect(0, 0, ATLAS, ATLAS);
    for (let i = 0; i < painters.length; i++) {
      const ox = (i % COLS) * TILE;
      const oy = Math.floor(i / COLS) * TILE;
      painters[i](painter(ctx, ox, oy));
    }
    return canvas;
  }

  BC.textures = {
    TILE: TILE,
    COLS: COLS,
    TILES: TILES,

    createTexture: function () {
      const texture = new THREE.CanvasTexture(createAtlasCanvas());
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      texture.generateMipmaps = false;
      texture.encoding = THREE.sRGBEncoding;
      texture.needsUpdate = true;
      return texture;
    },

    // UV rectangle for one atlas tile, inset slightly to avoid seams.
    tileUV: function (index) {
      const size = 1 / COLS;
      const col = index % COLS;
      const row = Math.floor(index / COLS);
      const u0 = col * size + INSET;
      const v1 = 1 - row * size - INSET;
      return {
        u0: u0,
        v0: v1 - size + INSET * 2,
        du: size - INSET * 2,
        dv: size - INSET * 2
      };
    }
  };
})();
