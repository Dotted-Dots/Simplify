import Groq from "groq-sdk";

if (!process.env.GROQ_API_KEY) {
  throw new Error("GROQ_API_KEY must be set.");
}

export const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const MODEL = "llama-3.3-70b-versatile";

export const SAFETY_GUARD = `You are an AI tutor for Year 10 students aged 14-16.
IMPORTANT SAFETY RULES:
- ALL content must be strictly educational and age-appropriate for 14-16 year olds
- Never include violence, adult content, political bias, or anything inappropriate for school
- Keep language clear and engaging but never offensive
- Focus exclusively on STEM education`;
