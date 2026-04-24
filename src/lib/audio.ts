// src/lib/audio.ts

let audioContext: AudioContext | null = null;
let oscillator: OscillatorNode | null = null;
let gainNode: GainNode | null = null;

export const initAmbientSound = () => {
  if (typeof window === 'undefined') return;
  if (audioContext) return;

  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return;

  audioContext = new AudioCtx();

  // Create Oscillator (432 Hz)
  oscillator = audioContext.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(432, audioContext.currentTime);

  // Create Gain Node (Volume Control)
  gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(0.05, audioContext.currentTime); // Very subtle

  // Connect: Osc -> Gain -> Destination
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.start();
};

export const stopAmbientSound = () => {
  if (oscillator && audioContext) {
    oscillator.stop();
    oscillator.disconnect();
    gainNode?.disconnect();
    audioContext.close();
    audioContext = null;
    oscillator = null;
    gainNode = null;
  }
};
