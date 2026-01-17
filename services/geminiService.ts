
import { GoogleGenAI, Type } from "@google/genai";
import { AmazonProduct, TikTokListing } from "../types";

// The API key is injected via environment variables on Vercel.
// We initialize inside the function or ensure process.env exists.
const getAIClient = () => {
  const apiKey = process.env.API_KEY || (window as any).process?.env?.API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API Key is missing. Please set API_KEY in your Vercel Environment Variables.");
  }
  return new GoogleGenAI({ apiKey });
};

export async function rewriteAndCheckCompliance(product: AmazonProduct): Promise<TikTokListing> {
  const ai = getAIClient();
  
  const prompt = `
    Transform this Amazon product listing for TikTok Shop.
    
    PRODUCT INFO:
    Title: ${product.title}
    Bullets: ${product.bulletPoints.join(', ')}
    Description: ${product.description}
    Price: $${product.price}
    
    TIKTOK REQUIREMENTS:
    1. Short Title: Max 60 characters.
    2. Tone: Friendly, natural, trustworthy, TikTok-ready.
    3. Hashtags: Include 3-5 relevant hashtags.
    4. MANDATORY COMPLIANCE (Must be present):
       - "Feed as a treat"
       - "Supervise your dog while chewing"
       - "Provide fresh water"
       - "Store in a cool, dry place"
    5. STRICT SAFETY: Remove any medical or health claims (e.g., "cures", "treats disease", "medicinal").
    
    Output the result as a structured JSON object.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'The rewritten short TikTok title.' },
          description: { type: Type.STRING, description: 'The TikTok-friendly description including compliance phrases.' },
          hashtags: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Relevant hashtags.' },
          compliancePassed: { type: Type.BOOLEAN, description: 'Whether the AI successfully included all mandatory phrases.' },
          warnings: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Any removed medical claims or warnings.' }
        },
        required: ['title', 'description', 'hashtags', 'compliancePassed', 'warnings']
      }
    }
  });

  const result = JSON.parse(response.text || '{}');
  
  return {
    asin: product.asin,
    title: result.title,
    description: result.description,
    price: product.price,
    hashtags: result.hashtags,
    compliancePassed: result.compliancePassed,
    warnings: result.warnings,
    finalContent: `${result.description}\n\n${result.hashtags.join(' ')}`
  };
}
