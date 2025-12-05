import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { UploadedFile } from "../types";

// Initialize Gemini client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// The specific model optimized for text tasks
const MODEL_NAME = 'gemini-2.5-flash';

let chatSession: Chat | null = null;

export const initializeChat = (file: UploadedFile) => {
  // We initialize the chat with the file in the history as the first user message.
  // This effectively "uploads" the context to the model for this session.
  
  const systemInstruction = `You are a helpful and precise document assistant. 
  You have been provided with a PDF document. 
  Answer the user's questions based ONLY on the content of this document. 
  If the answer is not in the document, state that you cannot find the information in the provided text.
  Keep your answers clear and relevant.`;

  chatSession = ai.chats.create({
    model: MODEL_NAME,
    config: {
      systemInstruction,
    },
    history: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: file.type,
              data: file.data
            }
          },
          {
            text: "Here is the document I want to discuss. Please analyze it and be ready to answer questions."
          }
        ]
      },
      {
        role: 'model',
        parts: [
          {
            text: "I have analyzed the document. I am ready to answer your questions based on its content."
          }
        ]
      }
    ]
  });

  return chatSession;
};

export const sendMessageStream = async (message: string) => {
  if (!chatSession) {
    throw new Error("Chat session not initialized");
  }

  const result = await chatSession.sendMessageStream({ message });
  return result;
};

export const resetChat = () => {
  chatSession = null;
};