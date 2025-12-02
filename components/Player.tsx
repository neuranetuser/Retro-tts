import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Rewind, FastForward, Download } from 'lucide-react';
import { AudioState } from '../types';

interface PlayerProps {
  audioState: AudioState;
  onPlayPause: () => void;
  onStop: () => void;
  audioContext: AudioContext | null;
  scriptSnippet: string;
}

export const Player: React.FC<PlayerProps> = ({ audioState, onPlayPause, onStop, audioContext, scriptSnippet }) => {
  const [rotation, setRotation] = useState(0);
  const requestRef = useRef<number>();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Animate the vinyl rotation
  const animate = () => {
    if (audioState.isPlaying) {
      setRotation(prev => (prev + 1) % 360);
    }
    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [audioState.isPlaying]);

  // Audio Visualizer (Simulated on the vinyl grooves)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw static vinyl texture
    const drawVinyl = () => {
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.translate(-cx, -cy);

        // Record Base
        ctx.beginPath();
        ctx.arc(cx, cy, w/2 - 5, 0, Math.PI * 2);
        ctx.fillStyle = '#111';
        ctx.fill();
        
        // Grooves
        for(let i = 20; i < w/2 - 10; i += 4) {
             ctx.beginPath();
             ctx.arc(cx, cy, i, 0, Math.PI * 2);
             ctx.strokeStyle = '#222';
             ctx.lineWidth = 1;
             ctx.stroke();
        }

        // Label
        ctx.beginPath();
        ctx.arc(cx, cy, w/6, 0, Math.PI * 2);
        ctx.fillStyle = '#d62a50';
        ctx.fill();
        ctx.strokeStyle = '#e7c57a';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();

        // Highlight/Reflection (Static)
        ctx.beginPath();
        ctx.arc(cx, cy, w/2 - 5, -0.5, 0.5);
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 20;
        ctx.stroke();
    };
    drawVinyl();
  }, [rotation]);

  const handleDownload = () => {
    if (!audioState.audioBuffer || !audioContext) return;
    
    // Create WAV file from AudioBuffer (simplified PCM)
    const buffer = audioState.audioBuffer;
    const length = buffer.length * buffer.numberOfChannels * 2 + 44;
    const arrayBuffer = new ArrayBuffer(length);
    const view = new DataView(arrayBuffer);
    
    // RIFF chunk descriptor
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + buffer.length * 2, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, buffer.sampleRate, true);
    view.setUint32(28, buffer.sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, 'data');
    view.setUint32(40, buffer.length * 2, true);

    const channelData = buffer.getChannelData(0);
    let offset = 44;
    for (let i = 0; i < buffer.length; i++) {
        const s = Math.max(-1, Math.min(1, channelData[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        offset += 2;
    }

    const blob = new Blob([view], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    
    // Generate filename from script snippet
    const sanitizedTitle = scriptSnippet
      .replace(/<[^>]*>/g, '') // remove xml tags
      .replace(/[^a-zA-Z0-9\s]/g, '') // remove special chars
      .trim()
      .split(/\s+/)
      .slice(0, 4)
      .join('-')
      .toLowerCase();
    
    a.download = `${sanitizedTitle || 'retro-cinema-reel'}.wav`;
    a.click();
  };

  const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-black-velvet border-4 border-double border-gold rounded-lg shadow-[0_0_30px_rgba(231,197,122,0.1)] relative overflow-hidden group">
      {/* Background radial glow */}
      <div className="absolute inset-0 bg-gradient-to-t from-maroon/20 to-transparent pointer-events-none" />

      {/* Vinyl Disc */}
      <div className="relative mb-8 transform transition-transform duration-500 hover:scale-105">
        <canvas ref={canvasRef} width={250} height={250} className="rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.8)]" />
        {/* Tonearm graphic could go here */}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-6 z-10">
        <button className="text-gold hover:text-emerald transition-colors transform active:scale-95" title="Rewind">
            <Rewind size={32} />
        </button>

        <button 
            onClick={onPlayPause}
            disabled={!audioState.audioBuffer}
            className={`w-16 h-16 flex items-center justify-center rounded-full border-4 border-gold bg-maroon text-gold shadow-[0_0_15px_#e7c57a] hover:bg-gold hover:text-black-velvet hover:scale-110 transition-all ${!audioState.audioBuffer ? 'opacity-50 grayscale' : ''}`}
        >
            {audioState.isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1"/>}
        </button>

        <button className="text-gold hover:text-emerald transition-colors transform active:scale-95" title="Fast Forward">
            <FastForward size={32} />
        </button>
      </div>

      {/* Status Text */}
      <div className="mt-4 font-vt323 text-xl text-emerald tracking-widest uppercase">
          {audioState.isPlaying ? "NOW PLAYING..." : audioState.audioBuffer ? "READY TO PLAY" : "INSERT SCRIPT"}
      </div>

        {/* Download */}
        {audioState.audioBuffer && (
            <button 
                onClick={handleDownload}
                className="absolute top-4 right-4 text-gold hover:text-emerald transition-colors"
                title="Download Reel"
            >
                <Download size={24} />
            </button>
        )}
    </div>
  );
};