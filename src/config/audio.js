/**
 * Audio configuration for The Memory Museum.
 *
 * By default, the museum synthesizes a warm, royalty-free Web Audio ambient
 * soundscape, subtle architectural room tone, footsteps, and gentle interaction chimes.
 *
 * To replace the ambient music or room tone with your own royalty-free audio files,
 * place them in `assets/audio/` and set their paths below.
 */
export const AUDIO_CONFIG = {
  defaultVolume: 0.65,
  enabledByDefault: true,

  // Optional custom audio file paths (leave null to use built-in generative museum audio)
  customFiles: {
    ambientMusic: null, // e.g. 'assets/audio/ambient-music.mp3'
    roomAmbience: null, // e.g. 'assets/audio/room-ambience.mp3'
  },
};
