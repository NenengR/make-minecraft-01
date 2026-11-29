// Bloomcraft — pemain: WASD jalan, Spasi lompat, mouse putar kamera.
/* Bloomcraft — pemain: WASD jalan, Spasi lompat, mouse putar kamera. */
// Ronde 1/2: pemain, kamera, input, raycast.
(function () {
  'use strict';
  window.BC = window.BC || {};

  const C = BC.config;
  const g = C.player.gravity;
  const spd = C.player.walkSpeed;
  const jump = C.player.jumpSpeed;
  const RAD = C.player.radius;
  const HEIGHT = C.player.height;
  const BOOST = C.player.stepHeight;
  const HALF = new THREE.Vector3(RAD, RAD, RAD);
  const Y_AXIS = 1;

  function masterGet(k) { return BC.world.master.get(k); }

  function isSolid(x, y, z) {
    const v = masterGet(x + ',' + y + ',' + z);
    return v !== undefined && v !== BC.blocks.IDS.AIR;
  }

  function aabbCollidesAt(px, py, pz) {
    const x0 = Math.floor(px - RAD), x1 = Math.ceil(px + RAD);
    const y0 = Math.floor(py - RAD) - 1, y1 = Math.ceil(py + HEIGHT - RAD);
    const z0 = Math.floor(pz - RAD), z1 = Math.ceil(pz + RAD);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          if (isSolid(x, y, z)) return true;
        }
      }
    }
    return false;
  }

  function resolveAxis(axis, step, px, py, pz) {
    if (step === 0) return { success: true, px: px, py: py, pz: pz, grounded: false };

    const sign = Math.sign(step);
    const maxSteps = Math.min(12, Math.ceil(Math.abs(step) / 0.2) + 1);
    let remaining = Math.abs(step);

    for (let s = 0; s < maxSteps && remaining > 1e-5; s++) {
      const inc = Math.min(remaining, 0.2);
      let candidate;
      if (axis === 'x') candidate = px + sign * inc;
      else if (axis === 'z') candidate = pz + sign * inc;
      else candidate = py + sign * inc;

      const ok = axis === 'y'
        ? aabbCollidesAt(px, candidate, pz) === false
        : aabbCollidesAt(candidate, py, pz) === false;

      if (ok) {
        if (axis === 'x') px = candidate;
        else if (axis === 'z') pz = candidate;
        else py = candidate;
        remaining -= inc;
      } else {
        remaining = 0;
        break;
      }
    }

    const grounded = axis === 'y' && step < 0 && py <= Math.floor(py + HEIGHT) &&
      (isSolid(Math.floor(px), Math.floor(py), Math.floor(pz)) ||
       isSolid(Math.ceil(px), Math.floor(py), Math.floor(pz)));

    return { success: true, px: px, py: py, pz: pz, grounded: grounded };
  }

  function tryStepMove(px, py, pz, dirX, dirZ, dt, canStep, grounded) {
    const moveAmount = spd * dt;
    const xInc = dirX * moveAmount;
    const zInc = dirZ * moveAmount;
    const absStep = Math.max(Math.abs(xInc), Math.abs(zInc));

    if (absStep > 0.001) {
      const resolved = resolveAxis('x', xInc, px, py, pz);
      px = resolved.px;

      const resolvedZ = resolveAxis('z', zInc, px, py, pz);
      pz = resolvedZ.pz;

      if (!resolved.success || !resolvedZ.success) {
        // One axis blocked: try step up if grounded.
        if (grounded && canStep) {
          const savedY = py;
          py += BOOST;
          const can = aabbCollidesAt(px, py, pz) === false;
          if (can) {
            const rx = resolveAxis('x', xInc, px, py, pz);
            const rz = resolveAxis('z', zInc, px, py, pz);
            px = rx.px;
            pz = rz.pz;
            // Let gravity settle.
            py = savedY + BOOST;
            return { px: px, py: py, pz: pz, grounded: false, stepped: true };
          }
          py = savedY;
        }
        return { px: px, py: py, pz: pz, grounded: grounded, stepped: false };
      }
    }
    return { px: px, py: py, pz: pz, grounded: grounded, stepped: false };
  }

  window.BC = window.BC || {};
  BC.player = function (startOrigin) {
    const origin = startOrigin || new THREE.Vector3();
    const pos = new THREE.Vector3(origin.x, origin.y, origin.z);
    const vel = new THREE.Vector3();
    let onGround = false;
    let coyote = 0;

    const input = {
      forward: false,
      back: false,
      left: false,
      right: false,
      jump: false
    };

    const camera = {
      yaw: 0.7,
      pitch: 0.35
    };

    let stepCounter = 0;

    return {
      pos: pos,
      vel: vel,
      input: input,
      camera: camera,
      onGround: function () { return onGround; },
      setOnGround: function (v) { onGround = v; },

      update: function (dt) {
        if (dt <= 0) return { pos: pos, camera: camera, grounded: onGround };

        // Snapshot the held block id for placement at tick start so clicks
        // during the tick resolve against a stable value.
        input.placeBlockId = BC.config ? BC.config.selectedPlaceBlockId : null;

        // Camera yaw from middle of input.
        let fwd = 0, side = 0;
        if (input.forward) fwd += 1;
        if (input.back) fwd -= 1;
        if (input.right) side += 1;
        if (input.left) side -= 1;

        const cos = Math.cos(camera.yaw);
        const sin = Math.sin(camera.yaw);
        let targetVX = 0, targetVZ = 0;
        if (fwd !== 0 || side !== 0) {
          const len = Math.sqrt(fwd * fwd + side * side);
          const nx = fwd / len;
          const nz = side / len;
          targetVX = nx * cos - nz * sin;
          targetVZ = nx * sin + nz * cos;
        }

        // Acceleration.
        const accel = (onGround ? 16 : 5);
        const k = 1 - Math.exp(-accel * dt);
        vel.x += (targetVX * spd - vel.x) * k;
        vel.z += (targetVZ * spd - vel.z) * k;
        if (!onGround) {
          vel.x *= 0.94;
          vel.z *= 0.94;
        }

        // Gravity.
        vel.y -= g * dt;
        const maxFall = 28;
        if (vel.y < -maxFall) vel.y = -maxFall;

        // Jump.
        if (input.jump && onGround) {
          vel.y = jump;
          onGround = false;
          coyote = 0;
          input.jump = false;
          if (BC.audio && BC.audio.cue) BC.audio.cue('jump');
        }

        // Horizontal movement with collision.
        const px = pos.x, py = pos.y, pz = pos.z;
        const canStep = onGround;

        const resolved = tryStepMove(px, py, pz, vel.x, vel.z, dt, canStep, onGround);
        pos.x = resolved.px;
        pos.z = resolved.pz;

        if (resolved.stepped) {
          pos.y = resolved.py;
          onGround = false;
        } else {
          pos.y = resolved.py;
        }

        // Vertical movement.
        const yRes = resolveAxis('y', vel.y * dt, pos.x, pos.y, pos.z);
        pos.y = yRes.py;

        if (yRes.grounded) {
          if (vel.y < 0) {
            pos.y = Math.floor(pos.y) + 1 + 0.001;
            vel.y = 0;
            onGround = true;
            coyote = C.player.coyoteTime;
          }
        }

        // Step up additional single-block stairs.
        if (!onGround && yRes.success && canStep) {
          const foot = Math.floor(pos.y);
          const cx = Math.floor(pos.x);
          const cz = Math.floor(pos.z);
          if (isSolid(cx, foot + 1, cz) || isSolid(Math.ceil(pos.x), foot + 1, cz) ||
              isSolid(cx, foot - 1, cz)) {
            // Try boost.
            const savedY = pos.y;
            pos.y += BOOST;
            if (aabbCollidesAt(pos.x, pos.y, pos.z) === false) {
              // Keep raised.
            } else {
              pos.y = savedY;
            }
          }
        }

        // Click-based mining / placement (processed after movement so the
        // player is where the click rect was cast from).
        if (input.mouseDown && input.mouseButton === 0) {
          this._tryMine();
        } else if (input.mouseDown && input.mouseButton === 2) {
          this._tryPlace();
        }

        // Airborne camera pitch control.
        if (!onGround && vel.y < 0) {
          camera.pitch = Math.min(camera.pitch + dt * 0.3, 0.7);
        } else if (onGround) {
          camera.pitch = Math.max(camera.pitch - dt * 0.15, 0.3);
        }

        // Fall off islands.
        if (pos.y < C.world.landingTop - 60) {
          pos.set(origin.x, origin.y, origin.z);
          vel.set(0, 0, 0);
          onGround = false;
          coyote = 0;
          if (BC.audio && BC.audio.cue) BC.audio.cue('fall');
          if (BC.ui && BC.ui.showToast) BC.ui.showToast('Jatuh — kembali ke pulau.');
        }

        // Step sound every few move frames.
        stepCounter++;
        if (stepCounter > 8) {
          stepCounter = 0;
          if (onGround && (input.forward || input.back || input.left || input.right)) {
            BC.audio.step();
          }
        }

        return {
          pos: pos,
          camera: camera,
          grounded: onGround
        };
      },

      // Returns the eye (camera) position used for raycasting clicks.
      getEyePos: function () {
        return new THREE.Vector3(pos.x, pos.y + HEIGHT, pos.z);
      },

      _tryPlant: function () {
        // Raycast ke blok yang ditunjuk, tanam seed di sana.
        const dir = this.getPlayerDirForClick();
        const origin = this.getEyePos();
        const maxDist = 7;
        const hit = this._raycastBlock(origin, dir, maxDist);
        if (!hit) return;
        
        // Dapatkan tipe seed dari konfigurasi.
        const seedTypes = BC.config && BC.config.seedTypes ? BC.config.seedTypes : ['crystal'];
        const typeName = seedTypes[0] || 'crystal';
        
        // Tanam.
        if (BC.seeds && BC.seeds.plant) {
          BC.seeds.plant(this, hit);
        }
      },

      _tryMine: function () {
        const dir = this.getPlayerDirForClick();
        const origin = this.getEyePos();
        // Hand-mined range.
        const maxDist = 9;
        const hit = this._raycastBlock(origin, dir, maxDist);
        if (!hit) return;
        const { cx, cy, cz } = hit;
        const existingId = masterGet(cx + ',' + cy + ',' + cz);
        if (existingId === undefined || existingId === BC.blocks.IDS.AIR) return;
        // Never mine the block you are standing on (the floor block right
        // under the player's feet) so you don't fall through your own world.
        const foot = Math.floor(pos.y);
        if (cy === foot - 1 && Math.abs(cx - Math.round(pos.x)) <= 1 &&
            Math.abs(cz - Math.round(pos.z)) <= 1) return;
        masterGet(cx + ',' + cy + ',' + cz);
        // Remove the block from the master map (set to AIR).
        const key = cx + ',' + cy + ',' + cz;
        BC.world.master.set(key, BC.blocks.IDS.AIR);
        if (BC.audio && typeof BC.audio.cue === 'function') BC.audio.cue('mine');
        if (BC.ui && typeof BC.ui.showToast === 'function') {
          BC.ui.showToast('Menggali ' + (BC.config ? BC.config.labelForPlaceBlock(existingId) : '?'));
        }
        if (BC.render && typeof BC.render.removeBlockAt === 'function') {
          BC.render.removeBlockAt(cx, cy, cz);
        }
      },

      _tryPlace: function () {
        const dir = this.getPlayerDirForClick();
        const origin = this.getEyePos();
        // Place one block short of the block we are looking at, so the new
        // block sits just before the face the cursor is on.
        const maxDist = 9;
        const hit = this._raycastBlock(origin, dir, maxDist);
        if (!hit) return;
        const { cx, cy, cz } = hit;
        // Place in front of the face (offset by +1 along the hit direction).
        const nx = cx + Math.round(dir.x);
        const ny = cy + Math.round(dir.y);
        const nz = cz + Math.round(dir.z);
        const key = nx + ',' + ny + ',' + nz;
        if (BC.world.master.get(key) !== undefined) return; // already filled
        // Do not place a block inside the player's own body.
        const foot = Math.floor(pos.y);
        if (ny === foot - 1 && Math.abs(nx - Math.round(pos.x)) <= 1 &&
            Math.abs(nz - Math.round(pos.z)) <= 1) return;
        const placeId = input.placeBlockId;
        if (placeId === null || placeId === undefined) return;
        BC.world.master.set(key, placeId);
        if (BC.audio && typeof BC.audio.cue === 'function') BC.audio.cue('place');
        if (BC.ui && typeof BC.ui.showToast === 'function') {
          BC.ui.showToast('Meletak ' + (BC.config ? BC.config.labelForPlaceBlock(placeId) : '?'));
        }
        if (BC.render && typeof BC.render.addBlockAt === 'function') {
          BC.render.addBlockAt(nx, ny, nz, placeId);
        }
      },

      // Raycast from `origin` along `dir` up to `maxDist`; returns the first
      // solid block hit, in voxel coordinates { cx, cy, cz }, or null.
      _raycastBlock: function (origin, dir, maxDist) {
        const step = 0.25;
        const dist = maxDist;
        let x = origin.x, y = origin.y, z = origin.z;
        // Walk in small increments and sample the voxel at each step.
        const steps = Math.ceil(dist / step);
        for (let i = 0; i <= steps; i++) {
          const cx = Math.round(x - 0.5);
          const cy = Math.round(y - 0.5);
          const cz = Math.round(z - 0.5);
          const v = masterGet(cx + ',' + cy + ',' + cz);
          if (v !== undefined && v !== BC.blocks.IDS.AIR) {
            return { cx: cx, cy: cy, cz: cz, t: i * step };
          }
          x += dir.x * step;
          y += dir.y * step;
          z += dir.z * step;
        }
        return null;
      },


      jumpPressed: function () {
        input.jump = true;
      },

      keyDown: function (code) {
        switch (code) {
          case 'KeyW': input.forward = true; break;
          case 'KeyS': input.back = true; break;
          case 'KeyA': input.left = true; break;
          case 'KeyD': input.right = true; break;
          case 'Space': input.jump = true; break;
          case 'KeyE':
            // Tanam seed di blok yang ditunjuk.
            this._tryPlant();
            break;
          case 'Digit1':
            if (BC.config) BC.config.cyclePlaceBlock();
            this._playPickBlock();
            break;
          case 'Digit2':
            if (BC.config) BC.config.cyclePlaceBlock();
            this._playPickBlock();
            break;
          case 'Digit3':
            if (BC.config) BC.config.cyclePlaceBlock();
            this._playPickBlock();
            break;
          case 'Digit4':
            if (BC.config) BC.config.cyclePlaceBlock();
            this._playPickBlock();
            break;
          case 'Digit5':
            if (BC.config) BC.config.cyclePlaceBlock();
            this._playPickBlock();
            break;
        }
      },

      keyUp: function (code) {
        switch (code) {
          case 'KeyW': input.forward = false; break;
          case 'KeyS': input.back = false; break;
          case 'KeyA': input.left = false; break;
          case 'KeyD': input.right = false; break;
          case 'Space': input.jump = false; break;
        }
      },

      mouseDown: function (button) {
        input.mouseDown = true;
        input.mouseButton = button;
      },

      mouseUp: function (button) {
        if (input.mouseButton === button) {
          input.mouseDown = false;
        }
      },

      mouseMove: function (dx, dy) {
        camera.yaw -= dx * C.camera.mouseSensitivity;
        camera.pitch = camera.pitch + dy * C.camera.mouseSensitivity;
        if (camera.pitch > C.camera.maxElevation) camera.pitch = C.camera.maxElevation;
        if (camera.pitch < C.camera.minElevation) camera.pitch = C.camera.minElevation;
      },

      _playPickBlock: function () {
        if (BC.audio && typeof BC.audio.cue === 'function') BC.audio.cue('pick');
      },

      getHeldBlockId: function () {
        return BC.config ? BC.config.selectedPlaceBlockId : null;
      },

      getPlayerDirForClick: function () {
        return new THREE.Vector3(Math.cos(camera.yaw), 0, Math.sin(camera.yaw));
      },


      getPos: function () { return pos.clone(); },
      getDir: function () {
        return new THREE.Vector3(Math.cos(camera.yaw), 0, Math.sin(camera.yaw));
      }
    };
  };

  // Singleton controller so the main loop can call player.update(dt) and the
  // input hooks, and the bootstrap can call player.mouseDown / mouseUp.
  BC.player.controller = function (startOrigin) {
    if (!BC._playerInst || startOrigin) {
      BC._playerInst = BC.player(startOrigin || new THREE.Vector3(BC.world.landingOrigin.x, BC.world.landingOrigin.y, BC.world.landingOrigin.z));
    }
    return BC._playerInst;
  };

  // Convenience wrappers exposed on BC.player for the bootstrap and the main
  // loop (so other files can call BC.player.mouseDown(0) etc. without knowing
  // about the internal instance).
  BC.player.mouseDown = function (button) {
    const p = BC._playerInst || BC.player.controller();
    if (p && p.mouseDown) p.mouseDown(button);
  };
  BC.player.mouseUp = function (button) {
    const p = BC._playerInst || BC.player.controller();
    if (p && p.mouseUp) p.mouseUp(button);
  };
  BC.player.mouseMove = function (dx, dy) {
    const p = BC._playerInst || BC.player.controller();
    if (p && p.mouseMove) p.mouseMove(dx, dy);
  };
  BC.player.keyDown = function (code) {
    const p = BC._playerInst || BC.player.controller();
    if (p && p.keyDown) p.keyDown(code);
  };
  BC.player.keyUp = function (code) {
    const p = BC._playerInst || BC.player.controller();
    if (p && p.keyUp) p.keyUp(code);
  };
  BC.player.update = function (dt) {
    const p = BC._playerInst || BC.player.controller();
    if (p && p.update) return p.update(dt);
    return null;
  };
  BC.player.getPos = function () {
    const p = BC._playerInst || BC.player.controller();
    return p ? p.pos.clone() : null;
  };
})();
