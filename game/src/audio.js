// Bloomcraft — suara WebAudio sederhana: loncat dan langkah.
/* Bloomcraft — suara WebAudio sederhana: loncat dan langkah. */
// Ronde 2: WebAudio suara mine/place/beacon.
(function () {
  'use strict';
  window.BC = window.BC || {};

  let actx = null;
  let ready = false;

  window.BC.audio = {
    ctx: function () {
      return actx;
    },

    init: function () {
      if (actx) return;
      try {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended' && actx.resume) actx.resume();
        ready = true;
      } catch (e) {
        actx = null;
      }
    },

    cue: function (type) {
      const ctx = actx;
      if (!ctx) return;
      if (ctx.state === 'suspended' && ctx.resume) {
        ctx.resume();
      }
      const now = ctx.currentTime;

      if (type === 'plant') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(500, now);
        osc.frequency.exponentialRampToValueAtTime(700, now + 0.1);
        gain.gain.setValueAtTime(0.00002, now);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.00002, now + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'jump') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.06);
        gain.gain.setValueAtTime(0.00002, now);
        gain.gain.exponentialRampToValueAtTime(0.00002, now + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
      } else if (type === 'step') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(90, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
        gain.gain.setValueAtTime(0.00002, now);
        gain.gain.exponentialRampToValueAtTime(0.00002, now + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'fall') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
        gain.gain.setValueAtTime(0.00003, now);
        gain.gain.exponentialRampToValueAtTime(0.00003, now + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === 'mine') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.18);
        gain.gain.setValueAtTime(0.00003, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.00003, now + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (type === 'place') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
        gain.gain.setValueAtTime(0.00003, now);
        gain.gain.exponentialRampToValueAtTime(0.10, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.00003, now + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'pick') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(460, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.025);
        gain.gain.setValueAtTime(0.00002, now);
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.00002, now + 0.04);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (type === 'beacon') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(330, now + 0.3);
        gain.gain.setValueAtTime(0.00003, now);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.00003, now + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    },

    step: function () {
      if (ready && Math.random() < 0.02) {
        window.BC.audio.cue('step');
      }
    },

    jump: function () {
      if (ready) window.BC.audio.cue('jump');
    },

    mine: function () {
      if (ready) window.BC.audio.cue('mine');
    },

    place: function () {
      if (ready) window.BC.audio.cue('place');
    },

    pick: function () {
      if (ready) window.BC.audio.cue('pick');
    },

    plant: function () {
      if (ready) window.BC.audio.cue('plant');
    },

    beacon: function () {
      if (ready) window.BC.audio.cue('beacon');
    }
  };
})();
