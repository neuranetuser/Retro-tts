import { GoogleGenAI, Modality } from "@google/genai";
import { decodeBase64 } from "../utils/audioUtils";

/**
 * Generators that streams raw audio chunks from Gemini.
 */
export async function* streamSpeech(
  text: string,
  voiceName: string
): AsyncGenerator<Uint8Array, void, unknown> {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });

    for await (const chunk of responseStream) {
      // Check for text refusal/error first
      if (chunk.candidates?.[0]?.content?.parts?.[0]?.text) {
        const errorText = chunk.candidates[0].content.parts[0].text;
        console.warn("Gemini returned text instead of audio:", errorText);
        throw new Error(`Gemini Refusal: ${errorText}`);
      }

      const base64Audio = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        yield decodeBase64(base64Audio);
      }
    }
  } catch (error) {
    console.error("Gemini TTS Stream Error:", error);
    throw error;
  }
}

export const convertTextToSSML = async (text: string, voiceName: string, voiceDescription: string): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  
  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    Act as a professional vintage radio drama director.
    Your task is to rewrite the input text into valid SSML (Speech Synthesis Markup Language) for a specific character voice.
    
    Character: "${voiceName}"
    Personality: "${voiceDescription}"
    
    Directing Guidelines:
    1.  **Mood & Tone:** The output must feel cinematic and expressive, fitting the character's description.
    2.  **SSML Tags:**
        *   Wrap everything in \`<speak>\`.
        *   Use \`<break time="300ms"/>\` (or up to 1s) for dramatic pauses, especially after ellipses or heavy punctuation.
        *   Use \`<emphasis level="moderate|strong">\` for impactful words.
        *   Use \`<p>\` and \`<s>\` tags to structure the sentences.
    3.  **Content:** Keep the original meaning but you may adjust punctuation to guide the text-to-speech engine (e.g., adding commas for breath).
    4.  **Format:** Return ONLY the raw XML string. Do NOT use markdown code blocks.

    Input Text:
    "${text}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    let ssml = response.text || "";
    ssml = ssml.replace(/^```xml\s*/, '').replace(/^```\s*/, '').replace(/```$/, '');
    return ssml.trim();
  } catch (error) {
    console.error("SSML Conversion Error:", error);
    throw error;
  }
};

export const remixScript = async (text: string, genre: string): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    You are a legendary Hollywood script doctor.
    Rewrite the following text to perfectly match the "${genre}" movie genre.
    
    Rules:
    1. Keep the core message/meaning of the original text.
    2. Change the vocabulary, slang, and sentence structure to fit the ${genre} trope (e.g., if Noir: use gritty, cynical metaphors. If Sci-Fi: use technobabble and robotic tones).
    3. Do NOT add SSML tags yet, just plain text suitable for a script.
    4. Keep it concise but flavorful.

    Original Text: "${text}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("Remix Error:", error);
    throw error;
  }
};

export const deepMethodRewrite = async (text: string, characterDescription: string): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    Act as an intense Method Acting Coach.
    Analyze the following script for a character described as: "${characterDescription}".
    
    Task:
    1. Think deeply about the character's hidden motivations, the subtext, and the emotional weight of the scene.
    2. Rewrite the script to be significantly more profound, emotional, and award-winning.
    3. You can expand on the dialogue to add depth.
    4. Do not add SSML tags yet, just the raw, powerful text.
    
    Script: "${text}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 32768 },
      },
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("Thinking Mode Error:", error);
    throw error;
  }
};

export const quickPolish = async (text: string): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
      contents: `Act as a fast script editor. Instantly fix any grammar issues and improve flow for clarity. Keep it punchy and cinematic. Text: "${text}"`,
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("Quick Polish Error:", error);
    throw error;
  }
};