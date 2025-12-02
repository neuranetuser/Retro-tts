import { VoiceConfig } from "./types";

export const APP_NAME = "RETRO CINEMA TTS";

export interface ExtendedVoiceConfig extends VoiceConfig {
    gender: 'male' | 'female';
}

export const VOICES: ExtendedVoiceConfig[] = [
    // Female Voices
    { id: 'narrator_f', name: 'Narrator (F)', gender: 'female', geminiVoiceName: 'Kore', description: 'Classic Vintage Narrator' },
    { id: 'hero_f', name: 'Heroine', gender: 'female', geminiVoiceName: 'Fenrir', description: 'Bold and Courageous' },
    { id: 'villain_f', name: 'Femme Fatale', gender: 'female', geminiVoiceName: 'Zephyr', description: 'Sharp and Mysterious' },
    { id: 'radio_f', name: 'Radio Host (F)', gender: 'female', geminiVoiceName: 'Kore', description: 'Clear Broadcast Tone' },
    { id: 'dame', name: 'Leading Lady', gender: 'female', geminiVoiceName: 'Zephyr', description: 'Elegant and Refined' },

    // Male Voices
    { id: 'narrator_m', name: 'Narrator (M)', gender: 'male', geminiVoiceName: 'Charon', description: 'Deep Movie Trailer Tone' },
    { id: 'hero_m', name: 'Hero', gender: 'male', geminiVoiceName: 'Puck', description: 'Earnest and Strong' },
    { id: 'villain_m', name: 'Villain', gender: 'male', geminiVoiceName: 'Charon', description: 'Gritty and Menacing' },
    { id: 'radio_m', name: 'Radio Host (M)', gender: 'male', geminiVoiceName: 'Puck', description: 'Energetic AM Radio' },
    { id: 'detective', name: 'Detective', gender: 'male', geminiVoiceName: 'Charon', description: 'Hard-boiled Noir' },
];

export const GENRES = [
  { id: 'noir', label: 'Film Noir' },
  { id: 'western', label: 'Spaghetti Western' },
  { id: 'scifi', label: '50s Sci-Fi' },
  { id: 'screwball', label: 'Screwball Comedy' },
];

export const INITIAL_SCRIPT = `<speak>
  <p>Welcome to the silver screen.</p>
  <break time="500ms"/>
  <p>Where your words become legend.</p>
</speak>`;