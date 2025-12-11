
import React, { useState, useEffect, useRef } from 'react';
import { INITIAL_SCRIPT, APP_NAME } from './constants';
import { AudioState, ProcessingStatus } from './types';
import { RetroButton, FilmToggle } from './components/RetroUI';
import { Player } from './components/Player';
import { Sparkles, Star, Clapperboard } from 'lucide-react';

export default function App() {
  const [script, setScript] = useState(INITIAL_SCRIPT);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [status, setStatus] = useState<ProcessingStatus>('idle');
  const [audioState, setAudioState] = useState<AudioState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    audioBuffer: null,
  });

  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const playerRef = useRef<HTMLDivElement>(null);

  const isBusy = status === 'generating';

  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      if (availableVoices.length > 0) {
        setVoices(availableVoices);
        setSelectedVoice(availableVoices[0]);
      }
    };

    // Load voices immediately
    loadVoices();

    // And also listen for changes
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  useEffect(() => {
    const initAudio = () => {
      if (!audioContext) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass({ sampleRate: 44100 });
        setAudioContext(ctx);
      } else if (audioContext.state === 'suspended') {
        audioContext.resume();
      }
    };
    window.addEventListener('click', initAudio, { once: true });
  }, [audioContext]);

  const handleGenerate = async () => {
    if (!script.trim() || !window.speechSynthesis || !selectedVoice) {
      console.error('Speech synthesis not supported, script is empty, or no voice is selected.');
      return;
    }

    let ctx = audioContext;
    if (!ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      ctx = new AudioContextClass({ sampleRate: 44100 });
      setAudioContext(ctx);
    }
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    setStatus('generating');
    setAudioState({ isPlaying: true, currentTime: 0, duration: 0, audioBuffer: null });
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(script);
    utterance.voice = selectedVoice;

    utterance.onend = () => {
      setStatus('success');
      setAudioState(prev => ({ ...prev, isPlaying: false }));
    };

    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event.error);
      setStatus('error');
      setAudioState(prev => ({ ...prev, isPlaying: false }));
    };

    window.speechSynthesis.speak(utterance);
  };

  const togglePlayPause = () => {
    if (audioState.isPlaying) {
      window.speechSynthesis.pause();
      setAudioState(prev => ({ ...prev, isPlaying: false }));
    } else {
      window.speechSynthesis.resume();
      setAudioState(prev => ({ ...prev, isPlaying: true }));
    }
  };

  return (
    <div className="min-h-screen text-gold font-spectral selection:bg-theater-red selection:text-white relative">
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_20%_20%,_#5c2239_0%,_#111010_80%)] -z-20" />
      <div className="fixed inset-0 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/dark-leather.png')] opacity-30 -z-10" />
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] bg-gradient-to-b from-white/5 to-transparent blur-3xl rounded-[50%] pointer-events-none animate-flicker opacity-20 -z-10" />

      <main className="container mx-auto px-4 py-8 relative z-10 max-w-5xl">
        <header className="mb-12 text-center relative group">
          <div className="absolute inset-0 bg-gold/10 blur-[50px] rounded-full opacity-0 group-hover:opacity-30 transition-opacity duration-1000" />
          <h1 className="font-bebas text-6xl md:text-8xl tracking-widest text-gold text-shadow-glow animate-flicker">
            {APP_NAME}
          </h1>
          <div className="flex justify-center items-center gap-4 mt-2">
            <div className="h-0.5 w-16 bg-theater-red shadow-[0_0_10px_#d62a50]" />
            <p className="font-vt323 text-2xl text-emerald uppercase tracking-widest">
              Direct Your Voice
            </p>
            <div className="h-0.5 w-16 bg-theater-red shadow-[0_0_10px_#d62a50]" />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="bg-black-velvet/80 border-2 rounded-lg p-1 relative shadow-[0_0_15px_rgba(0,0,0,0.5)] border-gold">
              <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-theater-red" />
              <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-theater-red" />
              <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-theater-red" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-theater-red" />
              <div className="bg-[#1a1a1a] p-4 rounded h-full flex flex-col">
                <div className="flex justify-between items-center mb-2 font-vt323 text-xl border-b border-white/10 pb-1">
                  <span className="text-emerald/80 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald animate-pulse" />
                    FORMAT: PLAIN TEXT
                  </span>
                  <span className="text-gold/50">LENGTH: {script.length}</span>
                </div>
                <textarea
                  value={script}
                  onChange={(e) => setScript(e.target.value)}
                  disabled={isBusy}
                  className="w-full h-64 border-none outline-none resize-none font-spectral text-lg text-gold/90 placeholder-gold/30 leading-relaxed custom-scrollbar disabled:opacity-50 transition-colors duration-300 bg-transparent"
                  placeholder="Type your masterpiece here..."
                />
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-end border-b border-gold/30 pb-2">
                <label className="font-bebas text-xl text-gold/70">CASTING CALL</label>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {voices.map((voice) => (
                  <button
                    key={voice.name}
                    onClick={() => setSelectedVoice(voice)}
                    className={`relative p-3 rounded border border-gold/30 transition-all duration-300 group overflow-hidden ${selectedVoice?.name === voice.name ? 'bg-maroon shadow-[0_0_15px_rgba(214,42,80,0.5)] border-theater-red' : 'bg-black-velvet hover:bg-white/5'}`}
                  >
                    <div className="relative z-10 flex flex-col items-center gap-1">
                      <Star size={16} className={`${selectedVoice?.name === voice.name ? 'fill-gold text-gold' : 'text-gray-500'} mb-1 transition-colors`} />
                      <span className="font-bebas text-xl tracking-wide">{voice.name}</span>
                      <span className="font-vt323 text-xs text-gold/60">{voice.lang}</span>
                    </div>
                    {selectedVoice?.name === voice.name && (
                      <div className="absolute inset-0 bg-theater-red/10 animate-pulse pointer-events-none" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div ref={playerRef} className="lg:col-span-5 space-y-8">
            <RetroButton
              label={status === 'generating' ? 'Generating Audio...' : 'Make it Vintage!'}
              onClick={handleGenerate}
              disabled={isBusy}
              variant="primary"
              className="w-full h-24 text-3xl shadow-[0_0_30px_rgba(214,42,80,0.4)]"
              icon={status === 'generating' ? <Sparkles className="animate-spin-slow w-8 h-8" /> : <Clapperboard className="w-8 h-8" />}
            />

            <Player
              audioState={audioState}
              onPlayPause={togglePlayPause}
              onStop={() => window.speechSynthesis.cancel()}
              audioContext={audioContext}
              scriptSnippet={script}
            />

            {status === 'error' && (
              <div className="bg-maroon/20 border border-theater-red text-theater-red px-4 py-2 rounded text-center font-vt323 text-lg">
                CUT! SOMETHING WENT WRONG. PLEASE TRY AGAIN.
              </div>
            )}
          </div>
        </div>

        <footer className="mt-16 text-center text-gold/30 font-vt323 text-sm">
          RETRO CINEMA TTS • POWERED BY YOUR BROWSER • EST. 2025
        </footer>
      </main>
    </div>
  );
}
