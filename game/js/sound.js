// Procedural WebAudio synthesizer for typewriter clicks, stamps, and breaking keys.
(function (global) {
  'use strict';

  var ctx = null;
  var muted = false;

  function ensureContext() {
    if (muted) return null;
    if (ctx) {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function playNoiseBurst(audioCtx, duration, filterFreq, gainVal, startTime) {
    var length = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
    var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.35));
    }
    var src = audioCtx.createBufferSource();
    src.buffer = buffer;

    var filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);
    filter.Q.setValueAtTime(1.4, startTime);

    var gain = audioCtx.createGain();
    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(startTime);
  }

  function playTone(audioCtx, type, startFreq, endFreq, duration, gainVal, startTime) {
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  function safeRun(fn) {
    try {
      var audioCtx = ensureContext();
      if (!audioCtx) return;
      fn(audioCtx, audioCtx.currentTime);
    } catch (e) {
      // Ignore WebAudio restrictions or missing hardware.
    }
  }

  function playKeyClick() {
    safeRun(function (audioCtx, t) {
      playNoiseBurst(audioCtx, 0.03, 2400, 0.14, t);
      playTone(audioCtx, 'triangle', 190, 80, 0.035, 0.09, t);
    });
  }

  function playBrokenKey() {
    safeRun(function (audioCtx, t) {
      playTone(audioCtx, 'sawtooth', 120, 72, 0.08, 0.08, t);
      playNoiseBurst(audioCtx, 0.04, 700, 0.07, t);
    });
  }

  function playReject() {
    safeRun(function (audioCtx, t) {
      playTone(audioCtx, 'square', 175, 130, 0.1, 0.07, t);
      playTone(audioCtx, 'square', 135, 95, 0.12, 0.07, t + 0.09);
    });
  }

  function playStamp() {
    safeRun(function (audioCtx, t) {
      playTone(audioCtx, 'sine', 150, 55, 0.1, 0.2, t);
      playNoiseBurst(audioCtx, 0.045, 1600, 0.12, t + 0.01);
      playTone(audioCtx, 'triangle', 520, 780, 0.09, 0.08, t + 0.04);
    });
  }

  function playBreak() {
    safeRun(function (audioCtx, t) {
      playNoiseBurst(audioCtx, 0.14, 3200, 0.25, t);
      playTone(audioCtx, 'sawtooth', 420, 110, 0.16, 0.12, t);
      playTone(audioCtx, 'triangle', 980, 310, 0.09, 0.08, t + 0.03);
    });
  }

  function playHint() {
    safeRun(function (audioCtx, t) {
      playTone(audioCtx, 'sine', 660, 660, 0.14, 0.08, t);
      playTone(audioCtx, 'sine', 880, 880, 0.18, 0.08, t + 0.07);
    });
  }

  function playRoundEnd() {
    safeRun(function (audioCtx, t) {
      playTone(audioCtx, 'sine', 1120, 1120, 0.26, 0.1, t);
      playNoiseBurst(audioCtx, 0.06, 1200, 0.08, t + 0.06);
    });
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  global.BrokenKeysSound = {
    isMuted: isMuted,
    toggleMute: toggleMute,
    playKeyClick: playKeyClick,
    playBrokenKey: playBrokenKey,
    playReject: playReject,
    playStamp: playStamp,
    playBreak: playBreak,
    playHint: playHint,
    playRoundEnd: playRoundEnd
  };
})(window);
