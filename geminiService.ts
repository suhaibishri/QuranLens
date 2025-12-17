
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { VerseDetails } from "./types";

const OCR_MODEL = "gemini-3-flash-preview";
const TTS_MODEL = "gemini-2.5-flash-preview-tts";

export const analyzeVerseImage = async (base64Image: string): Promise<VerseDetails> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });
  
  const prompt = `
    Analyze this image of a Quranic verse.
    1. Extract the Arabic text exactly as written with all diacritics (harakat).
    2. Identify the Surah name in both Arabic and English.
    3. Identify the Ayah number(s).
    4. Provide the Page number (Standard Madinah Mushaf), Juz, Hizb, and Rub.
    5. Provide a concise 'Tafsir Muyassar' (Arabic).
    6. Provide a simplified English explanation of the verse's core message.
    7. Provide a standard English translation.
    
    If the text is incomplete, use semantic matching to identify the most likely complete verse.
  `;

  const response = await ai.models.generateContent({
    model: OCR_MODEL,
    contents: {
      parts: [
        { inlineData: { data: base64Image.split(',')[1], mimeType: "image/jpeg" } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          arabicText: { type: Type.STRING },
          surahNameAr: { type: Type.STRING },
          surahNameEn: { type: Type.STRING },
          ayahNumber: { type: Type.NUMBER },
          pageNumber: { type: Type.NUMBER },
          juzNumber: { type: Type.NUMBER },
          hizbNumber: { type: Type.NUMBER },
          rubNumber: { type: Type.NUMBER },
          tafsirAr: { type: Type.STRING },
          explanationEn: { type: Type.STRING },
          translationEn: { type: Type.STRING }
        },
        required: ["arabicText", "surahNameAr", "surahNameEn", "ayahNumber", "pageNumber", "juzNumber", "tafsirAr", "explanationEn", "translationEn"]
      }
    }
  });

  const result = JSON.parse(response.text);
  return {
    ...result,
    id: `v-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now()
  };
};

export const searchVerseByText = async (searchText: string): Promise<VerseDetails> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });
  
  const prompt = `Search for the Quranic verse matching or most similar to: "${searchText}". Provide full details in JSON format.`;

  const response = await ai.models.generateContent({
    model: OCR_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          arabicText: { type: Type.STRING },
          surahNameAr: { type: Type.STRING },
          surahNameEn: { type: Type.STRING },
          ayahNumber: { type: Type.NUMBER },
          pageNumber: { type: Type.NUMBER },
          juzNumber: { type: Type.NUMBER },
          hizbNumber: { type: Type.NUMBER },
          rubNumber: { type: Type.NUMBER },
          tafsirAr: { type: Type.STRING },
          explanationEn: { type: Type.STRING },
          translationEn: { type: Type.STRING }
        },
        required: ["arabicText", "surahNameAr", "surahNameEn", "ayahNumber", "pageNumber", "juzNumber", "tafsirAr", "explanationEn", "translationEn"]
      }
    }
  });

  const result = JSON.parse(response.text);
  return {
    ...result,
    id: `v-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now()
  };
};

export const getRecitation = async (text: string): Promise<AudioBuffer | null> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });
    const response = await ai.models.generateContent({
      model: TTS_MODEL,
      contents: [{ parts: [{ text: `Recite the following Quranic verse slowly and clearly with Tajweed: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const binary = atob(base64Audio);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    return await decodeAudioData(bytes, audioContext, 24000, 1);
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
};

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
