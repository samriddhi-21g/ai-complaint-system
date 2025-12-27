import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const analyzeComplaint = async (description) => {
  try {
    // ✅ FIX: Using the current 2.5 Flash model
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `Analyze this university complaint: "${description}". 
    Categorize it as: Hostel, Academic, Transport, Security, or Infrastructure. 
    Assign an urgency score (0.0 to 1.0). 
    Return ONLY a raw JSON object like this:
    {"category": "Security", "urgencyScore": 0.9, "reasoning": "Brief explanation"}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Cleaning the response (removing markdown)
    const cleanedText = text.replace(/```json|```/g, "").trim();
    
    return JSON.parse(cleanedText);
  } catch (error) {
    console.error("Gemini Error:", error.message);
    // Safe Fallback
    return { 
      category: "General", 
      urgencyScore: 0.5, 
      reasoning: "AI analysis unavailable." 
    };
  }
};