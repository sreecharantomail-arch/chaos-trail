/**
 * audioConfig.ts - Audio Configuration
 */

export interface AudioConfig {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  
  // Fading
  fadeDuration: number;
  
  // 3D audio (for future use)
  spatialAudio: boolean;
  maxDistance: number;
  referenceDistance: number;
  
  // Quality
  sampleRate: number;
  compression: boolean;
}

export const DEFAULT_AUDIO_CONFIG: AudioConfig = {
  masterVolume: 1.0,
  musicVolume: 0.7,
  sfxVolume: 0.8,
  fadeDuration: 500,
  spatialAudio: false,
  maxDistance: 1000,
  referenceDistance: 200,
  sampleRate: 44100,
  compression: true,
};
