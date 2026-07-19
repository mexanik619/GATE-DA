import { GoogleGenAI } from "@google/genai";

async function testModel(ai: GoogleGenAI, modelName: string) {
  try {
    console.log(`Testing model: ${modelName}...`);
    const response = await ai.models.generateContent({
      model: modelName,
      contents: "Hello, reply with one word."
    });
    console.log(`[SUCCESS] ${modelName} responded: ${response.text?.trim()}`);
    return true;
  } catch (err: any) {
    console.log(`[FAILED] ${modelName}: ${err.message}`);
    return false;
  }
}

async function run() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set.");
    return;
  }
  const ai = new GoogleGenAI({ apiKey });
  
  const models = [
    "gemini-3-flash-preview",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash-lite"
  ];
  
  for (const m of models) {
    await testModel(ai, m);
  }
}

run();
