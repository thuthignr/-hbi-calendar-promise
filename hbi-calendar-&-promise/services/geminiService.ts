
import { GoogleGenAI, Type } from "@google/genai";
import { Verse } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const fetchVerseOfTheDay = async (): Promise<Verse> => {
  try {
    const model = 'gemini-2.5-flash';
    
    const response = await ai.models.generateContent({
      model: model,
      contents: "Generate a unique, encouraging, short Biblical promise verse. Return JSON with 'text' and 'reference'.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                text: { type: Type.STRING },
                reference: { type: Type.STRING }
            },
            required: ["text", "reference"]
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No response text");
    
    const verse: Verse = JSON.parse(jsonText);
    return verse;

  } catch (error) {
    console.error("Error fetching verse:", error);
    // Fallback in case of API error/quota limits
    return {
        text: "But they that wait upon the Lord shall renew their strength; they shall mount up with wings as eagles.",
        reference: "Isaiah 40:31"
    };
  }
};

export const processVoiceCommand = async (transcript: string) => {
  try {
    const model = 'gemini-2.5-flash';
    const response = await ai.models.generateContent({
      model: model,
      contents: `Extract the intent from this voice command: "${transcript}".
      If it is to add a task, return JSON: { "intent": "ADD_TASK", "title": "string", "date": "YYYY-MM-DD" (use today ${new Date().toISOString().split('T')[0]} as reference), "time": "HH:MM" (optional), "priority": "urgent"|"important"|"low" (optional) }.
      If it is to check schedule, return JSON: { "intent": "CHECK_SCHEDULE", "date": "YYYY-MM-DD" }.
      If unclear, return { "intent": "UNKNOWN" }.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                intent: { type: Type.STRING },
                title: { type: Type.STRING },
                date: { type: Type.STRING },
                time: { type: Type.STRING },
                priority: { type: Type.STRING }
            }
        }
      }
    });
    
    const text = response.text;
    if (!text) return { intent: 'UNKNOWN' };
    return JSON.parse(text);
  } catch (error) {
    console.error("Voice command processing failed", error);
    return { intent: 'UNKNOWN' };
  }
};
