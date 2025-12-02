import React, { useState, useEffect, useRef } from 'react';
import { VOICES, INITIAL_SCRIPT, APP_NAME, GENRES, ExtendedVoiceConfig } from './constants';
import { streamSpeech, convertTextToSSML, remixScript, deepMethodRewrite, quickPolish } from './services/geminiService';
import { decodeAudioData, mergeUint8Arrays } from './utils/audioUtils';
import { AudioState, ProcessingStatus } from './types';
import { RetroButton, GenreButton, FilmToggle } from './components/RetroUI';
import { Player } from './components/Player';
import { Sparkles, Star, Wand2, FileCode, Megaphone, Zap, BrainCircuit, Clapperboard } from 'lucide-react';

export default function App() {
  const [script, setScript] = useState(INITIAL_SCRIPT);
  const [selectedGender, setSelectedGender] = useState<'male' | 'female'>('female');
  // Filter voices based on gender initially
  const initialVoices = VOICES.filter(v => v.gender === 'female');
  const [selectedVoice, setSelectedVoice] = useState<ExtendedVoiceConfig>(initialVoices[0] || VOICES[0]);
  
  const [status, setStatus] = useState<ProcessingStatus>('idle');
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isRemixing, setIsRemixing] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);
  const [scriptFlash, setScriptFlash] = useState(false);
  const [audioState, setAudioState] = useState<AudioState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    audioBuffer: null,
  });

  // Audio Context State
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);
  const playerRef = useRef<HTMLDivElement>(null);
  
  // Streaming Refs
  const nextStartTimeRef = useRef<number>(0);
  const isStreamingRef = useRef<boolean>(false);

  // Detect if script is plain text or SSML
  const isSSML = script.includes('<speak>');
  const isPlainText = !isSSML && script.trim().length > 0;
  const isBusy = isOptimizing || isRemixing || isThinking || isPolishing || status === 'generating';

  useEffect(() => {
    // Initialize AudioContext on user interaction to comply with browser policies
    const initAudio = () => {
      if (!audioContext) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass({ sampleRate: 24000 });
        setAudioContext(ctx);
      } else if (audioContext.state === 'suspended') {
        audioContext.resume();
      }
    };
    window.addEventListener('click', initAudio, { once: true });
  }, [audioContext]);

  // Update selected voice when gender changes
  useEffect(() => {
    const genderVoices = VOICES.filter(v => v.gender === selectedGender);
    if (!genderVoices.find(v => v.id === selectedVoice.id)) {
        setSelectedVoice(genderVoices[0]);
    }
  }, [selectedGender]);

  const triggerScriptFlash = () => {
    setScriptFlash(true);
    setTimeout(() => setScriptFlash(false), 500);
  };

  const handleGenerate = async () => {
    let ctx = audioContext;
    if (!ctx) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        ctx = new AudioContextClass({ sampleRate: 24000 });
        setAudioContext(ctx);
    }
    if (ctx.state === 'suspended') {
        await ctx.resume();
    }

    setStatus('generating');
    setAudioState(prev => ({ ...prev, isPlaying: true, currentTime: 0, audioBuffer: null })); // Reset buffer
    
    // Stop any existing playback
    if (sourceNodeRef.current) {
        sourceNodeRef.current.stop();
        sourceNodeRef.current = null;
    }
    
    nextStartTimeRef.current = ctx.currentTime + 0.1; // Schedule slightly in future
    isStreamingRef.current = true;
    
    const audioChunks: Uint8Array[] = [];

    try {
      // Scroll to player immediately to show action
      setTimeout(() => {
        playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);

      // Stream Generator
      for await (const chunk of streamSpeech(script, selectedVoice.geminiVoiceName)) {
        if (!isStreamingRef.current) break; // Allow cancellation
        
        audioChunks.push(chunk);
        
        // Decode chunk for immediate playback
        const audioBuffer = await decodeAudioData(chunk, ctx);
        
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.start(nextStartTimeRef.current);
        nextStartTimeRef.current += audioBuffer.duration;
      }
      
      // Generation Complete: Reconstruct full buffer for the "Vinyl" player download/seek
      const fullAudioData = mergeUint8Arrays(audioChunks);
      const fullBuffer = await decodeAudioData(fullAudioData, ctx);
      
      setAudioState(prev => ({
        ...prev,
        isPlaying: false, // Streaming done, user can now replay via Vinyl
        audioBuffer: fullBuffer,
        duration: fullBuffer.duration
      }));
      setStatus('success');

    } catch (error) {
      console.error(error);
      setStatus('error');
      setAudioState(prev => ({ ...prev, isPlaying: false }));
    } finally {
        isStreamingRef.current = false;
    }
  };

  const handleOptimizeScript = async () => {
    if (!script.trim()) return;
    setIsOptimizing(true);
    try {
      const enhancedScript = await convertTextToSSML(script, selectedVoice.name, selectedVoice.description);
      setScript(enhancedScript);
      triggerScriptFlash();
    } catch (error) {
      console.error("Script optimization failed:", error);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleRemix = async (genreId: string) => {
    if (!script.trim()) return;
    const genreLabel = GENRES.find(g => g.id === genreId)?.label;
    if (!genreLabel) return;

    setIsRemixing(true);
    try {
      const cleanText = script.replace(/<[^>]*>/g, ''); 
      const remixed = await remixScript(cleanText, genreLabel);
      setScript(remixed);
      triggerScriptFlash();
    } catch (error) {
      console.error("Remix failed:", error);
    } finally {
      setIsRemixing(false);
    }
  };

  const handleDeepThink = async () => {
    if (!script.trim()) return;
    setIsThinking(true);
    try {
        const cleanText = script.replace(/<[^>]*>/g, '');
        const thoughtOutScript = await deepMethodRewrite(cleanText, selectedVoice.description);
        setScript(thoughtOutScript);
        triggerScriptFlash();
    } catch (error) {
        console.error("Deep think failed:", error);
    } finally {
        setIsThinking(false);
    }
  };

  const handleQuickPolish = async () => {
      if (!script.trim()) return;
      setIsPolishing(true);
      try {
          const cleanText = script.replace(/<[^>]*>/g, '');
          const polished = await quickPolish(cleanText);
          setScript(polished);
          triggerScriptFlash();
      } catch (error) {
          console.error("Polish failed:", error);
      } finally {
          setIsPolishing(false);
      }
  };

  const playAudio = () => {
    if (!audioContext || !audioState.audioBuffer) return;

    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    const source = audioContext.createBufferSource();
    source.buffer = audioState.audioBuffer;
    source.connect(audioContext.destination);
    
    // Calculate start offset
    const offset = pauseTimeRef.current % audioState.audioBuffer.duration;
    
    source.start(0, offset);
    sourceNodeRef.current = source;
    startTimeRef.current = audioContext.currentTime - offset;

    setAudioState(prev => ({ ...prev, isPlaying: true }));

    source.onended = () => {
       setAudioState(prev => {
         if (prev.isPlaying) { 
           pauseTimeRef.current = 0; 
           return { ...prev, isPlaying: false, currentTime: 0 };
         }
         return prev;
       });
    };
  };

  const pauseAudio = () => {
    if (sourceNodeRef.current && audioContext) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current = null;
      pauseTimeRef.current = audioContext.currentTime - startTimeRef.current;
      setAudioState(prev => ({ ...prev, isPlaying: false }));
    }
  };

  const togglePlayPause = () => {
    if (audioState.isPlaying) {
      pauseAudio();
    } else {
      playAudio();
    }
  };

  return (
    <div className="min-h-screen text-gold font-spectral selection:bg-theater-red selection:text-white relative">
      {/* Background Layers */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_20%_20%,_#5c2239_0%,_#111010_80%)] -z-20" />
      <div className="fixed inset-0 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/dark-leather.png')] opacity-30 -z-10" />

      {/* Projector Beam Effect */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] bg-gradient-to-b from-white/5 to-transparent blur-3xl rounded-[50%] pointer-events-none animate-flicker opacity-20 -z-10" />

      <main className="container mx-auto px-4 py-8 relative z-10 max-w-5xl">
        
        {/* Header - Marquee Style */}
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
          
          {/* Left Column: Script & Controls */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            
            {/* The Script Doctor (Genre Remix) */}
            <div className="flex flex-col gap-3">
              <label className="font-bebas text-xl text-gold/70 flex items-center gap-2">
                 <Megaphone size={18} /> THE SCRIPT DOCTOR
              </label>
              <div className="flex flex-wrap gap-2">
                {GENRES.map(genre => (
                  <GenreButton 
                    key={genre.id}
                    name={genre.label} 
                    selected={false} 
                    onClick={() => handleRemix(genre.id)}
                    disabled={isBusy}
                  />
                ))}
              </div>
            </div>

            {/* Script Input */}
            <div className={`bg-black-velvet/80 border-2 rounded-lg p-1 relative shadow-[0_0_15px_rgba(0,0,0,0.5)] transition-colors duration-500 ${isPlainText ? 'border-emerald/50 shadow-[0_0_20px_rgba(86,255,198,0.2)]' : 'border-gold'}`}>
               <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-theater-red" />
               <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-theater-red" />
               <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-theater-red" />
               <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-theater-red" />
               
               <div className="bg-[#1a1a1a] p-4 rounded h-full flex flex-col">
                 <div className="flex justify-between items-center mb-2 font-vt323 text-xl border-b border-white/10 pb-1">
                    <span className="text-emerald/80 flex items-center gap-2">
                        {isSSML ? <FileCode size={16} /> : <div className="w-2 h-2 rounded-full bg-emerald animate-pulse" />}
                        {isThinking ? "THINKING..." : isPolishing ? "POLISHING..." : isSSML ? "FORMAT: SSML (READY)" : isRemixing ? "STATUS: REWRITING..." : "FORMAT: PLAIN TEXT"}
                    </span>
                    <span className="text-gold/50">LENGTH: {script.length}</span>
                 </div>
                 <textarea 
                   value={script}
                   onChange={(e) => setScript(e.target.value)}
                   disabled={isBusy}
                   className={`w-full h-64 border-none outline-none resize-none font-spectral text-lg text-gold/90 placeholder-gold/30 leading-relaxed custom-scrollbar disabled:opacity-50 transition-colors duration-300 ${scriptFlash ? 'bg-emerald/10' : 'bg-transparent'}`}
                   placeholder="Type your masterpiece here..."
                 />
                 
                 {/* Toolbar for Script Actions */}
                 <div className="mt-2 flex flex-wrap gap-2 justify-end border-t border-white/10 pt-2">
                    
                    {/* Quick Polish */}
                    <button 
                      onClick={handleQuickPolish}
                      disabled={isBusy || !script.trim()}
                      className="group flex items-center gap-1 font-vt323 text-lg text-gold/60 hover:text-emerald border border-transparent hover:border-emerald/30 px-3 py-1 rounded transition-all disabled:opacity-30"
                    >
                      <Zap size={16} className={isPolishing ? 'animate-pulse text-emerald' : ''} />
                      <span>{isPolishing ? "POLISHING..." : "QUICK POLISH"}</span>
                    </button>

                    {/* Method Act */}
                    <button 
                      onClick={handleDeepThink}
                      disabled={isBusy || !script.trim()}
                      className="group flex items-center gap-1 font-vt323 text-lg text-gold/60 hover:text-theater-red border border-transparent hover:border-theater-red/30 px-3 py-1 rounded transition-all disabled:opacity-30"
                    >
                      <BrainCircuit size={16} className={isThinking ? 'animate-pulse text-theater-red' : ''} />
                      <span>{isThinking ? "DEEP THOUGHT..." : "METHOD ACT"}</span>
                    </button>

                    <div className="w-px bg-white/10 mx-1" />

                    {/* SSML Convert */}
                    <button 
                      onClick={handleOptimizeScript}
                      disabled={isBusy || !script.trim()}
                      className={`
                        relative group flex items-center gap-2 font-vt323 transition-all duration-300 px-4 py-1 rounded
                        ${isPlainText 
                          ? 'bg-emerald/10 text-emerald border border-emerald/50 hover:bg-emerald/20 hover:shadow-[0_0_10px_rgba(86,255,198,0.4)] animate-pulse' 
                          : 'text-gold/70 hover:text-emerald border border-transparent'}
                        disabled:opacity-30 disabled:cursor-not-allowed disabled:animate-none
                      `}
                    >
                      <Wand2 size={18} className={`transition-transform duration-500 ${isOptimizing ? 'animate-spin' : 'group-hover:rotate-12'}`} />
                      <span className="tracking-widest uppercase text-lg">
                        {isOptimizing ? "DIRECTING..." : isPlainText ? "CONVERT TO SSML" : "RE-OPTIMIZE"}
                      </span>
                    </button>
                 </div>
               </div>
            </div>

            {/* Voice Selection with Gender Toggle */}
            <div className="flex flex-col gap-3">
               <div className="flex justify-between items-end border-b border-gold/30 pb-2">
                    <label className="font-bebas text-xl text-gold/70">CASTING CALL</label>
                    <div className="scale-75 origin-right">
                        <FilmToggle 
                            label={selectedGender === 'male' ? "MALE ACTORS" : "FEMALE ACTORS"} 
                            checked={selectedGender === 'male'} 
                            onChange={() => setSelectedGender(prev => prev === 'male' ? 'female' : 'male')} 
                        />
                    </div>
               </div>
               
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {VOICES.filter(v => v.gender === selectedGender).map((voice) => (
                    <button
                    key={voice.id}
                    onClick={() => setSelectedVoice(voice)}
                    className={`relative p-3 rounded border border-gold/30 transition-all duration-300 group overflow-hidden ${selectedVoice.id === voice.id ? 'bg-maroon shadow-[0_0_15px_rgba(214,42,80,0.5)] border-theater-red' : 'bg-black-velvet hover:bg-white/5'}`}
                    >
                    <div className="relative z-10 flex flex-col items-center gap-1">
                        <Star size={16} className={`${selectedVoice.id === voice.id ? 'fill-gold text-gold' : 'text-gray-500'} mb-1 transition-colors`} />
                        <span className="font-bebas text-xl tracking-wide">{voice.name}</span>
                        <span className="font-vt323 text-xs text-gold/60">{voice.description}</span>
                    </div>
                    
                    {selectedVoice.id === voice.id && (
                        <div className="absolute inset-0 bg-theater-red/10 animate-pulse pointer-events-none" />
                    )}
                    </button>
                ))}
                </div>
            </div>

          </div>

          {/* Right Column: Player */}
          <div ref={playerRef} className="lg:col-span-5 space-y-8">
            
            {/* Main Action */}
            <RetroButton 
              label={status === 'generating' ? 'Streaming Audio...' : 'Make it Vintage!'}
              onClick={handleGenerate}
              disabled={isBusy}
              variant="primary"
              className="w-full h-24 text-3xl shadow-[0_0_30px_rgba(214,42,80,0.4)]"
              icon={status === 'generating' ? <Sparkles className="animate-spin-slow w-8 h-8" /> : <Clapperboard className="w-8 h-8" />}
            />

            {/* The Player */}
            <Player 
              audioState={audioState} 
              onPlayPause={togglePlayPause} 
              onStop={() => {}} 
              audioContext={audioContext}
              scriptSnippet={script}
            />

            {/* Error / Success Messages */}
            {status === 'error' && (
              <div className="bg-maroon/20 border border-theater-red text-theater-red px-4 py-2 rounded text-center font-vt323 text-lg">
                CUT! SOMETHING WENT WRONG. CHECK API KEY OR CONNECTION.
              </div>
            )}
          </div>
        </div>

        <footer className="mt-16 text-center text-gold/30 font-vt323 text-sm">
           RETRO CINEMA TTS • POWERED BY GEMINI • EST. 2025
        </footer>
      </main>
    </div>
  );
}