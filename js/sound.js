/**
 * 溫柔可愛的兒童遊戲音效合成器（Web Audio API）＋ 台灣國語語音朗讀（SpeechSynthesis）
 */
(function (global) {
  'use strict';

  let audioCtx = null;
  let muted = false;
  let zhVoice = null;

  function ensureCtx() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // iPad / iOS Safari 首次觸控自動解鎖音效引擎
  function unlockForTouch() {
    const ctx = ensureCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx) {
      try {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      } catch (e) {}
    }
    global.removeEventListener('touchstart', unlockForTouch);
    global.removeEventListener('pointerdown', unlockForTouch);
  }
  global.addEventListener('touchstart', unlockForTouch, { passive: true });
  global.addEventListener('pointerdown', unlockForTouch, { passive: true });

  function playTone(freq, duration, type, startDelay, volume) {
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + (startDelay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playClick() {
    playTone(620, 0.08, 'triangle', 0, 0.12);
    playTone(880, 0.06, 'sine', 0.04, 0.08);
  }

  function playPop() {
    playTone(520, 0.09, 'sine', 0, 0.12);
    playTone(780, 0.11, 'sine', 0.05, 0.12);
  }

  function playCorrect() {
    // 歡樂上行大三和弦
    playTone(523.25, 0.14, 'triangle', 0, 0.15);     // C5
    playTone(659.25, 0.14, 'triangle', 0.1, 0.15);   // E5
    playTone(783.99, 0.16, 'triangle', 0.2, 0.16);   // G5
    playTone(1046.5, 0.32, 'sine', 0.3, 0.18);       // C6
  }

  function playGentleWrong() {
    // 溫柔不嚇人的鼓勵提示音
    playTone(392.0, 0.16, 'sine', 0, 0.11);
    playTone(349.23, 0.22, 'sine', 0.14, 0.1);
  }

  function playTrainWhistle() {
    // 可愛小火車「嘟——嘟——！」
    playTone(587.33, 0.24, 'triangle', 0, 0.11);
    playTone(739.99, 0.24, 'sine', 0, 0.08);
    playTone(587.33, 0.32, 'triangle', 0.3, 0.12);
    playTone(739.99, 0.32, 'sine', 0.3, 0.09);
  }

  function playCarBeep() {
    // 可愛小汽車「叭叭！」
    playTone(466.16, 0.12, 'sawtooth', 0, 0.05);
    playTone(587.33, 0.12, 'triangle', 0, 0.08);
    playTone(466.16, 0.14, 'sawtooth', 0.17, 0.05);
    playTone(587.33, 0.14, 'triangle', 0.17, 0.08);
  }

  function playStamp() {
    // 蓋印章音效
    playTone(220, 0.08, 'triangle', 0, 0.18);
    playTone(660, 0.12, 'sine', 0.07, 0.12);
    playTone(990, 0.18, 'sine', 0.15, 0.13);
  }

  function playFanfare() {
    // 過關慶祝旋律
    const notes = [
      [523.25, 0.14, 0],
      [659.25, 0.14, 0.13],
      [783.99, 0.14, 0.26],
      [1046.5, 0.24, 0.4],
      [783.99, 0.14, 0.65],
      [1046.5, 0.45, 0.8]
    ];
    notes.forEach(([f, d, t]) => playTone(f, d, 'triangle', t, 0.15));
  }

  // ===== 台灣國語語音朗讀 =====
  function pickVoice() {
    if (!('speechSynthesis' in global)) return null;
    const voices = global.speechSynthesis.getVoices() || [];
    zhVoice =
      voices.find((v) => /zh[-_]TW/i.test(v.lang) && /HsiaoChen|Yating|Google/i.test(v.name)) ||
      voices.find((v) => /zh[-_]TW/i.test(v.lang)) ||
      voices.find((v) => /zh/i.test(v.lang)) ||
      null;
    return zhVoice;
  }

  if ('speechSynthesis' in global) {
    pickVoice();
    global.speechSynthesis.onvoiceschanged = pickVoice;
  }

  function speak(textWithOrWithoutZhuyin) {
    if (muted || !('speechSynthesis' in global)) return;
    const plain = global.ZY ? global.ZY.strip(textWithOrWithoutZhuyin) : textWithOrWithoutZhuyin;
    // 移除 emoji 避免念出奇怪符號
    const clean = plain.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
    if (!clean) return;
    try {
      global.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = 'zh-TW';
      utter.rate = 0.92; // 稍微放慢，小一小朋友聽得更清楚
      utter.pitch = 1.08;
      const v = zhVoice || pickVoice();
      if (v) utter.voice = v;
      global.speechSynthesis.speak(utter);
    } catch (e) {
      // ignore speech errors
    }
  }

  function stopSpeak() {
    if ('speechSynthesis' in global) {
      try {
        global.speechSynthesis.cancel();
      } catch (e) {}
    }
  }

  function setMuted(isMuted) {
    muted = !!isMuted;
    if (muted) stopSpeak();
  }

  function isMuted() {
    return muted;
  }

  global.SFX = {
    click: playClick,
    pop: playPop,
    correct: playCorrect,
    wrong: playGentleWrong,
    train: playTrainWhistle,
    car: playCarBeep,
    stamp: playStamp,
    fanfare: playFanfare,
    speak,
    stopSpeak,
    setMuted,
    isMuted
  };
})(window);
