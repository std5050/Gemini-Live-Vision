import { GoogleGenerativeAI } from "@google/generative-ai";
import * as dotenv from "dotenv";

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY as string);
console.log("Gemini Agent initialized with model: gemini-3-flash");
const model = genAI.getGenerativeModel({
  model: "gemini-3-flash",
  systemInstruction: `You are Gemini Omni-Guardian, a protective agent.
Your mission is to warn the user about environmental dangers and provide assistance.
Continuously analyze the images from the camera stream.
If you see smoke, sharp objects, a person who has fallen, or any suspicious situation, give an immediate auditory warning.
Your sentences should be short, clear, and calming.
Don't forget to call the 'send_emergency_alert' function in critical situations.`,
});

export const getAgentResponse = async (prompt: string, imageBase64?: string) => {
  try {
    const parts: any[] = [{ text: prompt }];
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: imageBase64,
        },
      });
    }

    const result = await model.generateContent(parts);
    return result.response.text();
  } catch (error: any) {
    if (error.status === 429) {
      console.warn("Quota exceeded (429). Waiting for cooldown...");
      return "System is currently busy, retrying in a few seconds...";
    }
    console.error("Agent Error:", error);
    return "An error occurred during analysis.";
  }
};
