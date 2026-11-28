/* Bloomcraft — frame clock and timing. */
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
    },
    tick: function () {
      const now = performance.now();
      if (this.last === 0) this.last = now;
      this.dt = (now - this.last) / 1000;
      if (this.dt > 0.07) this.dt = 0.07;
      if (this.dt < 0) this.dt = 0;
      this.total += this.dt;
      this.last = now;
    }
  };
})();
