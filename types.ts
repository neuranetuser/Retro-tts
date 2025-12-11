
export interface AudioState {
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    audioBuffer: AudioBuffer | null;
}

export type ProcessingStatus = 'idle' | 'generating' | 'success' | 'error';
