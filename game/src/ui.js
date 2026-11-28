// Bloomcraft — tata letak HUD dan layar judul.
/* Bloomcraft — tata letak HUD dan layar judul. */
// Ronde 1/2/3: HUD title, sunbloom count, beacon, timer.
(function () {
  'use strict';
  window.BC = window.BC || {};

  BC.ui = {
    build: function () {
      const root = document.getElementById('root');
      if (!root) return this;

      // Layar judul.
      const titleScreen = document.createElement('div');
      titleScreen.className = 'screen';
      titleScreen.innerHTML = `
        <div class="panel">
          <div class="wordmark">Bloomcraft</div>
          <p class="sub">Tiga pulau melayang dari blok kubus</p>
          <div class="controls">
            <div><b>W A S D</b> — bergerak</div>
            <div><b>Spasi</b> — lompat</div>
            <div><b>Mouse</b> — putar kamera</div>
            <div><b>Esc</b> — jeda / kembali</div>
          </div>
          <button class="play" id="playBtn">Bermain</button>
        </div>
      `;
      root.appendChild(titleScreen);

      const playBtn = document.getElementById('playBtn');
      const startGame = () => {
        hidden(titleScreen);
        if (BC.resetRequested && !BC.gameStarted) {
          window.location.reload();
        }
        BC.ui.hideTitle = true;
        if (BC.player && BC.world.islands) {
          BC.ui.attachPlayer(BC.player);
        }
      };
      playBtn.addEventListener('click', () => {
        startGame();
      });

      // HUD.
      const hud = document.createElement('div');
      hud.className = 'hud hide';
      hud.innerHTML = `
        <div class="panel">
          <div class="wordmark">Bloomcraft</div>
          <div class="island" id="islandLabel">Pulau Fajar</div>
          <div class="stats">
            <span id="heightLabel">0</span><span class="unit">blok</span>
            <span class="divider">·</span>
            <span id="leafLabel">0</span><span class="unit">pohon</span>
            <span class="divider">·</span>
            <span id="sunbloomLabel">0</span><span class="unit">/12</span>
          </div>
          <div class="beacon-status" id="beaconStatus"></div>
        </div>
      `;
      root.appendChild(hud);

      // Tips.
      const tips = document.createElement('div');
      tips.className = 'tips hide';
      tips.innerHTML = `
        <div>Klik kanvas untuk <b>mengunci</b> kamera</div>
        <div><b>R</b> — dunia baru</div>
        <div><b>Klik kiri</b> — gali blok · <b>Klik kanan</b> — letak blok</div>
        <div><b>1-5</b> — pilih blok (rumput, tanah, batu, kayu, daun)</div>
        <div><b>E</b> — tanam seed (vine, crystal, sunbloom)</div>
        <div>Tujuan: tanam 12 sunbloom sebelum malam!</div>
      `;
      root.appendChild(tips);

      // Jeda.
      const pauseBar = document.createElement('div');
      pauseBar.className = 'pause hide';
      pauseBar.innerHTML = `
        <div class="panel small">
          <div class="wordmark">Jeda</div>
          <div class="controls">
            Klik untuk lanjut
            <button class="play" id="resumeBtn">Lanjut</button>
            <button class="play" id="newBtn">Dunia Baru</button>
          </div>
        </div>
      `;
      root.appendChild(pauseBar);

      const resumeBtn = document.getElementById('resumeBtn');
      const newBtn = document.getElementById('newBtn');
      resumeBtn.addEventListener('click', () => {
        hidden(pauseBar);
        if (BC.gameStarted) {
          if (document.pointerLockElement !== canvas) {
            canvas.requestPointerLock();
          }
        }
      });
      newBtn.addEventListener('click', () => {
        hidden(pauseBar);
        window.location.reload();
      });

      return {
        playBtn: playBtn,
        root: root,
        titleScreen: titleScreen,
        hud: hud,
        islandLabel: document.getElementById('islandLabel'),
        heightLabel: document.getElementById('heightLabel'),
        leafLabel: document.getElementById('leafLabel'),
        sunbloomLabel: document.getElementById('sunbloomLabel'),
        beaconStatus: document.getElementById('beaconStatus'),
        timerLabel: document.getElementById('timerLabel') || null,
        tips: tips,
        pauseBar: pauseBar,
        resumeBtn: resumeBtn,
        newBtn: newBtn
      };
    },

    attachPlayer: function (p) {
      if (this._p === p) return;
      this._p = p;
      this.p = p;
      this.updateLabels();
    },

    updateLabels: function () {
      if (!this.p || !this.hud) return;
      const p = this.p;

      if (this.heightLabel) {
        this.heightLabel.textContent = Math.round(p.pos.y);
      }

      let leafCount = 0;
      if (BC.world.islands) {
        BC.world.islands.forEach(function (is) {
          leafCount += is.treeCount || 0;
        });
      }
      if (this.leafLabel) this.leafLabel.textContent = leafCount;

      if (this.islandLabel && BC.world.islands) {
        let closestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < BC.world.islands.length; i++) {
          const iso = BC.world.islands[i];
          if (!iso) continue;
          const d = Math.abs(p.pos.x - iso.origin.x) + Math.abs(p.pos.z - iso.origin.z);
          if (d < bestDist) {
            bestDist = d;
            closestIdx = i;
          }
        }
        this.islandLabel.textContent = BC.world.islands[closestIdx].name;
      }
    },

    hideTitle: false,
    showToast: function (msg) {
      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.textContent = msg;
      document.body.appendChild(toast);
      toast.classList.remove('hide');
      setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => {
          if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 500);
      }, 2500);
    },

    pause: function () {
      if (!this.pauseBar) return;
      if (!BC.gameStarted) return;
      visible(this.pauseBar);
      if (document.pointerLockElement === canvas) {
        try { document.exitPointerLock(); } catch (e) {}
      }
    },

    resume: function () {
      hidden(this.pauseBar);
      if (document.pointerLockElement !== canvas && BC.gameStarted) {
        try { canvas.requestPointerLock(); } catch (e) {}
      }
    },

    // Update jumlah sunbloom di HUD.
    updateSunbloomCount: function () {
      if (!this.hud) return;
      const count = BC.seeds ? BC.seeds.countSunbloom() : 0;
      const needed = 12;
      if (this.sunbloomLabel) {
        this.sunbloomLabel.textContent = count + '/' + needed;
      }
      
      // Update beacon status.
      this.updateBeaconStatus();
    },

    // Update status beacon di HUD.
    updateBeaconStatus: function () {
      if (!this.beaconStatus) return;
      const count = BC.seeds ? BC.seeds.countSunbloom() : 0;
      const needed = 12;
      const isActive = BC.beacon && BC.beacon.isActive();
      
      if (isActive) {
        this.beaconStatus.innerHTML = '<span class="beacon-active">Beacon menyala!</span>';
      } else if (count >= needed) {
        this.beaconStatus.innerHTML = '<span class="beacon-ready">Siap nyala</span>';
      } else {
        this.beaconStatus.innerHTML = '';
      }
    },

    // Update timer malam.
    updateTimer: function (remaining) {
      if (!this.timerLabel) return;
      const mins = Math.floor(remaining / 60);
      const secs = Math.floor(remaining % 60);
      this.timerLabel.textContent = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    }
  };

  // Inject CSS once.
  if (!document.getElementById('bloomcraft-css')) {
    const style = document.createElement('style');
    style.id = 'bloomcraft-css';
    style.textContent = `
      .screen, .hud, .tips, .pause {
        color: #f5f2e8;
        position: absolute;
        left: 0; right: 0; bottom: 0; top: 0;
        pointer-events: auto;
      }
      .panel {
        margin: auto;
        width: 100%;
        min-width: 360px;
        max-width: 560px;
        padding: 40px 40px 52px;
        border-radius: 24px;
        background: rgba(60, 40, 20, 0.08);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(255, 250, 230, 0.5);
        text-align: center;
        box-shadow: 0 14px 56px rgba(0, 0, 0, 0.18), inset 0 1px 3px rgba(255, 255, 230, 0.25);
      }
      .wordmark {
        font-family: 'Trebuchet MS', 'Segoe UI', sans-serif;
        font-size: clamp(56px, 9vw, 88px);
        font-weight: 800;
        letter-spacing: -1px;
        line-height: 1;
        color: #ec9f4f;
        text-shadow: 0 4px 16px rgba(120, 70, 30, 0.28);
      }
      .sub {
        margin: 12px 0 18px;
        font-size: 16px;
        color: #1a3436;
        line-height: 1.5;
      }
      .controls {
        margin: 22px auto 26px;
        max-width: 320px;
        color: #1d301e;
        font-size: 14px;
        line-height: 2;
        text-align: left;
        background: rgba(25, 40, 30, 0.45);
        padding: 11px 14px;
        border-radius: 8px;
      }
      .controls b { color: #f4c87d; }
      .play {
        margin: 2px 6px;
        border: none;
        border-radius: 999px;
        padding: 13px 28px;
        font-size: 16px;
        font-weight: 700;
        background: linear-gradient(135deg, #f2b15b, #ec9036);
        color: #14231b;
        box-shadow: 0 8px 0 #95581f, 0 12px 18px rgba(0, 0, 0, 0.2);
        cursor: pointer;
      }
      .play:active { transform: translateY(8px); box-shadow: 0 0 0 #95581f; }
      .play:hover { background: linear-gradient(135deg, #f7c273, #f09a4a); }
      .hud { bottom: 26px; left: 50%; transform: translateX(-50%); pointer-events: none; }
      .hud .panel { background: rgba(55, 50, 35, 0.55); backdrop-filter: blur(6px); padding: 11px 19px; }
      .hud .wordmark { font-size: 16px; font-weight: 700; }
      .island { font-size: 14px; margin: 4px 6px 0; letter-spacing: 0.6px; }
      .stats { font-size: 13px; color: #c0582c; }
      .unit { font-size: 11px; opacity: 0.65; }
      .divider { margin: 0 6px; opacity: 0.4; }
      .beacon-status { font-size: 11px; margin-top: 4px; min-height: 14px; }
      .beacon-active { color: #ff8800; font-weight: bold; text-shadow: 0 0 8px rgba(255,136,0,0.6); }
      .beacon-ready { color: #88ddff; font-style: italic; }
      .tips {
        bottom: 72px; left: 50%; transform: translateX(-50%);
        pointer-events: none;
        font-size: 13px; text-align: center;
        background: rgba(0, 0, 0, 0.25);
        border-radius: 10px;
        padding: 6px 14px;
        width: auto; max-width: 440px;
        backdrop-filter: blur(4px);
      }
      .toast {
        position: fixed;
        bottom: 120px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(40, 30, 20, 0.82);
        color: #f5e9ce;
        padding: 10px 20px;
        border-radius: 999px;
        font-size: 15px;
        z-index: 30;
        pointer-events: none;
        animation: fadeIn 0.3s forwards;
        backdrop-filter: blur(3px);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
      }
      @keyframes fadeIn {
        from { opacity: 0; transform: translateX(-50%) translateY(8px); }
        to { opacity: 1; transform: translateX(-50%) translateY(0); }
      }
      .pause { display: flex; align-items: center; justify-content: center; }
      .pause .panel {
        width: 260px;
        max-width: 40vw;
        padding: 24px 28px;
        transform: scale(0.98);
        transition: 0.12s;
      }
      .screen { display: flex; align-items: center; justify-content: center; }
    `;
    document.head.appendChild(style);
  }
})();
