// Bloomcraft — frame clock, timer malam, dan sistem beacon.
/* Bloomcraft — frame clock, timer malam, dan sistem beacon. */
// Ronde 3: timer malam 6 menit, win/lose.
(function () {
  'use strict';
  window.BC = window.BC || {};

  BC.timer = {
    last: 0,
    dt: 0,
    total: 0,
    start: function () {
      this.last = performance.now();
      this.total = 0;
      this.dt = 0;
      // Reset timer malam.
      this.nightStartTime = 0;
      this.nightRemaining = 0;
    },
    tick: function () {
      const now = performance.now();
      if (this.last === 0) this.last = now;
      this.dt = (now - this.last) / 1000;
      if (this.dt > 0.07) this.dt = 0.07;
      if (this.dt < 0) this.dt = 0;
      this.total += this.dt;
      this.last = now;

      // Update timer malam.
      if (this.nightStartTime > 0) {
        const elapsed = this.total - this.nightStartTime;
        const totalNight = BC.config && BC.config.world ? BC.config.world.nightDuration : 360;
        this.nightRemaining = Math.max(0, totalNight - elapsed);
        
        // Update HUD timer.
        if (BC.ui && BC.ui.updateTimer) {
          BC.ui.updateTimer(this.nightRemaining);
        }
        
        // Cek jika malam selesai (kalah).
        if (this.nightRemaining <= 0 && BC.gameStarted) {
          this._onNightFall();
        }
      }
    },

    // Mulai timer malam.
    startNight: function () {
      this.nightStartTime = this.total;
      this.nightRemaining = (BC.config && BC.config.world ? BC.config.world.nightDuration : 360);
      if (BC.ui && BC.ui.updateTimer) {
        BC.ui.updateTimer(this.nightRemaining);
      }
      BC.ui.showToast('Malam mulai dalam 6 menit! Tanam 12 sunbloom!');
    },

    // Saat malam tiba.
    _onNightFall: function () {
      BC.ui.showToast('Malam tiba! Kamu kalah.');
      // Tunggu 2 detik lalu restart.
      setTimeout(() => {
        if (BC.resetRequested === undefined) BC.resetRequested = true;
        window.location.reload();
      }, 2000);
    }
  };
})();
