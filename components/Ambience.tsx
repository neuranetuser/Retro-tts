import React, { useEffect, useRef } from 'react';

interface AmbienceProps {
  isActive: boolean;
  volume: number; // 0 to 100
  audioContext: AudioContext | null;
}

/**
 * Generates synthetic film grain/projector noise using Web Audio API.
 * No external assets required.
 */
export const Ambience: React.FC<AmbienceProps> = ({ isActive, volume, audioContext }) => {
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceNodesRef = useRef<AudioNode[]>([]);

  useEffect(() => {
    if (!audioContext) return;

    // Initialize Gain Node (Master Volume for Ambience)
    if (!gainNodeRef.current) {
      gainNodeRef.current = audioContext.createGain();
      gainNodeRef.current.connect(audioContext.destination);
    }
  }, [audioContext]);

  // Update volume
  useEffect(() => {
    if (gainNodeRef.current) {
        // Convert 0-100 linear to exponential volume, but keep it subtle (max 0.15)
        const vol = (volume / 100) * 0.15;
        gainNodeRef.current.gain.setTargetAtTime(vol, audioContext?.currentTime || 0, 0.1);
    }
  }, [volume, audioContext]);

  // Start/Stop Logic
  useEffect(() => {
    if (!audioContext || !gainNodeRef.current) return;

    const stopNoise = () => {
      sourceNodesRef.current.forEach(node => node.disconnect());
      sourceNodesRef.current = [];
    };

    if (isActive) {
      // 1. White Noise (The "Hiss")
      const bufferSize = audioContext.sampleRate * 2; // 2 seconds buffer
      const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
      const data = buffer.getChannelData(0);
      
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5; // Random noise
      }

      const noiseSource = audioContext.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;

      // Filter the noise to sound like old electronics (Bandpass)
      const noiseFilter = audioContext.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 1000;
      noiseFilter.Q.value = 1;

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(gainNodeRef.current);
      noiseSource.start();
      sourceNodesRef.current.push(noiseSource);

      // 2. Low Hum (Projector Motor)
      const osc = audioContext.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 48; // 48Hz AC hum
      
      const humGain = audioContext.createGain();
      humGain.gain.value = 0.3;

      osc.connect(humGain);
      humGain.connect(gainNodeRef.current);
      osc.start();
      sourceNodesRef.current.push(osc);

      // 3. Random Pops (Dust on film)
      const popBufferSize = audioContext.sampleRate * 5;
      const popBuffer = audioContext.createBuffer(1, popBufferSize, audioContext.sampleRate);
      const popData = popBuffer.getChannelData(0);
      for(let i=0; i<popBufferSize; i++) {
          // Sparse random spikes
          if (Math.random() > 0.9995) {
             popData[i] = (Math.random() * 2 - 1); 
          } else {
             popData[i] = 0;
          }
      }
      const popSource = audioContext.createBufferSource();
      popSource.buffer = popBuffer;
      popSource.loop = true;
      popSource.connect(gainNodeRef.current);
      popSource.start();
      sourceNodesRef.current.push(popSource);

    } else {
      stopNoise();
    }

    return () => stopNoise();
  }, [isActive, audioContext]);

  return null; // No visual UI, just logic
};