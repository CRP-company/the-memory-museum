import { AUDIO_CONFIG } from '../config/audio.js';

/**
 * Dual-mode museum audio engine:
 * - Plays user-configured audio files from `assets/audio/` when provided
 * - Otherwise generates a royalty-free, peaceful Web Audio ambient soundscape,
 *   natural room tone, surface-aware footsteps (oak vs travertine), and soft UI chimes.
 */
export class AudioManager {
  constructor() {
    this.volume = AUDIO_CONFIG.defaultVolume;
    this.muted = !AUDIO_CONFIG.enabledByDefault;
    this.initialized = false;
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.musicTimer = null;
    this.chordIndex = 0;
    this.customElements = [];
    this.preSequence = AUDIO_CONFIG.customFiles.introSequence || [];
  }

  async init() {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.reverbNode = this.#createGalleryReverb(2.6, 2.8);
    const reverbGain = this.ctx.createGain();
    reverbGain.gain.value = 0.42;
    this.reverbNode.connect(reverbGain);
    reverbGain.connect(this.masterGain);

    this.initialized = true;

    // Play the intro sequence (e.g. welcome speech, then a wow effect) before starting ambient music
    if (this.preSequence.length) {
      await this.#playIntroSequence(this.preSequence);
    }

    // Start ambient music (custom file or procedural generative pad)
    if (AUDIO_CONFIG.customFiles.ambientMusic) {
      this.#startCustomLoop(AUDIO_CONFIG.customFiles.ambientMusic, 0.35);
    } else {
      this.#startProceduralMusic();
    }

    // Start natural room ambience (custom file or subtle acoustic air)
    if (AUDIO_CONFIG.customFiles.roomAmbience) {
      this.#startCustomLoop(AUDIO_CONFIG.customFiles.roomAmbience, 0.22);
    } else {
      this.#startRoomAmbience();
    }
  }

  #createGalleryReverb(durationSec, decay) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = this.ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }

    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  #startCustomLoop(url, gainLevel) {
    try {
      const audio = new Audio(url);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      const source = this.ctx.createMediaElementSource(audio);
      const gain = this.ctx.createGain();
      gain.gain.value = gainLevel;
      source.connect(gain);
      gain.connect(this.masterGain);
      audio.play().catch(() => {});
      this.customElements.push(audio);
    } catch {
      // Ignore if file cannot be loaded
    }
  }

  #startRoomAmbience() {
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    // Warm brownian-tinted acoustic room noise
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 3.2;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.032;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();
  }

  #playIntroFile(url, gainLevel = 1) {
    return new Promise((resolve) => {
      try {
        const audio = new Audio(url);
        audio.preload = 'auto';
        // Route through the shared master gain so volume/mute controls apply to the intro too
        const source = this.ctx.createMediaElementSource(audio);
        const gain = this.ctx.createGain();
        gain.gain.value = gainLevel;
        source.connect(gain);
        gain.connect(this.masterGain);
        this.customElements.push(audio);
        let done = false;
        const next = () => {
          if (done) return;
          done = true;
          resolve();
        };
        audio.addEventListener('ended', next, { once: true });
        audio.addEventListener('error', next, { once: true });
        audio.play().catch(next);
      } catch {
        resolve();
      }
    });
  }

  async #playIntroSequence(files) {
    for (const file of files) {
      await this.#playIntroFile(file);
    }
  }

  #startProceduralMusic() {
    // Warm nostalgic museum chord progression (Fmaj9 -> Dm9 -> Bbmaj7 -> C6sus4)
    const chords = [
      [174.61, 261.63, 329.63, 392.0], // Fmaj9
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [116.54, 220.0, 293.66, 349.23], // Bbmaj7
      [130.81, 196.0, 293.66, 329.63], // Cadd9
    ];

    const schedulePhrase = () => {
      if (!this.ctx || !this.initialized) return;
      const chord = chords[this.chordIndex % chords.length];
      this.chordIndex += 1;

      const now = this.ctx.currentTime;
      chord.forEach((freq, idx) => {
        const start = now + idx * 0.42;
        this.#playPadNote(freq, start, 6.2, idx === 0 ? 0.032 : 0.021);
      });

      this.musicTimer = window.setTimeout(schedulePhrase, 5800);
    };

    schedulePhrase();
  }

  #playPadNote(freq, startTime, duration, peakGain) {
    const osc = this.ctx.createOscillator();
    const oscWarm = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    oscWarm.type = 'triangle';
    oscWarm.frequency.setValueAtTime(freq * 1.0015, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 1.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    oscWarm.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.reverbNode);

    osc.start(startTime);
    oscWarm.start(startTime);
    osc.stop(startTime + duration + 0.1);
    oscWarm.stop(startTime + duration + 0.1);
  }

  playFootstep(surface = 'oak') {
    if (!this.initialized || !this.ctx || this.muted || this.volume <= 0.01) return;

    const now = this.ctx.currentTime;
    const isStone = surface === 'travertine';

    // Subtle heel thump
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    const baseFreq = isStone ? 125 + Math.random() * 18 : 152 + Math.random() * 18;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(isStone ? 68 : 74, now + 0.055);

    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(isStone ? 0.042 : 0.052, now + 0.005);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    oscGain.connect(this.reverbNode);
    osc.start(now);
    osc.stop(now + 0.08);

    // Soft filtered sole texture burst
    const len = Math.floor(this.ctx.sampleRate * 0.035);
    const noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isStone ? 820 : 480;
    filter.Q.value = isStone ? 1.8 : 1.2;

    const nGain = this.ctx.createGain();
    nGain.gain.value = isStone ? 0.04 : 0.028;

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    nGain.connect(this.reverbNode);
    noise.start(now);
  }

  playInteract(opening = true) {
    if (!this.initialized || !this.ctx || this.muted || this.volume <= 0.01) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const f0 = opening ? 440 : 349.23;
    const f1 = opening ? 523.25 : 293.66;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f1, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.038, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.reverbNode);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.volume > 0 && this.muted) {
      this.muted = false;
    }
    this.#applyGain();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.#applyGain();
    return this.muted;
  }

  #applyGain() {
    if (!this.masterGain || !this.ctx) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  dispose() {
    if (this.musicTimer) window.clearTimeout(this.musicTimer);
    for (const el of this.customElements) {
      el.pause();
    }
    this.ctx?.close?.();
  }
}
