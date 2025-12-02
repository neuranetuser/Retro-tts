export interface VoiceConfig {
    id: string;
    name: string;
    geminiVoiceName: string;
    description: string;
}

export interface GenerationConfig {
    text: string;
    voiceId: string;
    speed: number;
}

export interface AudioState {
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    audioBuffer: AudioBuffer | null;
}

export type ProcessingStatus = 'idle' | 'generating' | 'success' | 'error';
