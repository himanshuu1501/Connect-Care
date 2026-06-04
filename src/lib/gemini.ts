import { GoogleGenerativeAI } from "@google/generative-ai";

export async function generatePrescriptionSummary(data: {
  diagnosis: string;
  medicines: string;
  dosage: string;
  notes?: string | null;
}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `You are a helpful healthcare assistant. Write a simple, patient-friendly explanation (2–4 short paragraphs) based on this prescription. Use plain language, avoid medical jargon where possible, and include:
- What the diagnosis means in everyday terms
- What each medicine is for and how to take it (dosage)
- Important precautions and when to seek help

Diagnosis: ${data.diagnosis}
Medicines: ${data.medicines}
Dosage: ${data.dosage}
${data.notes ? `Additional notes from doctor: ${data.notes}` : ""}

Do not invent medicines or advice not listed above. Be reassuring and clear.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  if (!text?.trim()) {
    throw new Error("Empty response from AI");
  }
  return text.trim();
}
