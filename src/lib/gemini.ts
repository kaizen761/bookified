import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function generateSummary(text: string) {
  // We send only the first X characters or a consolidated version if it's too long, 
  // but Gemini 1.5/2.0 Flash can handle quite a lot.
  const prompt = `
    Analyze the following text from a book and provide:
    1. A short one-paragraph summary.
    2. A detailed multi-paragraph summary.
    3. Key ideas as a bulleted list.
    
    Text:
    ${text.slice(0, 50000)} 
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          shortSummary: { type: Type.STRING },
          detailedSummary: { type: Type.STRING },
          keyIdeas: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["shortSummary", "detailedSummary", "keyIdeas"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
}

export async function extractInsights(text: string) {
  const prompt = `
    Analyze the following text and extract:
    1. Main themes (list).
    2. Important quotes (list of {quote, context}).
    3. Characters (list of {name, role, description}).
    4. Main takeaways/lessons (list).
    
    Text:
    ${text.slice(0, 50000)}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          themes: { type: Type.ARRAY, items: { type: Type.STRING } },
          quotes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                quote: { type: Type.STRING },
                context: { type: Type.STRING }
              }
            }
          },
          characters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                role: { type: Type.STRING },
                description: { type: Type.STRING }
              }
            }
          },
          takeaways: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      }
    }
  });

  return JSON.parse(response.text || '{}');
}

export async function getEmbedding(text: string) {
  const result = await ai.models.embedContent({
    model: "gemini-embedding-2-preview",
    contents: [text],
  });
  return result.embeddings[0].values;
}

export async function askQuestion(question: string, contextChunks: string[]) {
  const context = contextChunks.join("\n\n---\n\n");
  const prompt = `
    You are an AI reading assistant. Use the provided book context to answer the user's question.
    Only answer based on the provided context. If the answer is not in the context, say so.
    
    Context:
    ${context}
    
    Question: ${question}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt
  });

  return response.text;
}

// Bonus features
export async function explainLikeI5(text: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Explain the following text like I'm 10 years old:\n\n${text.slice(0, 5000)}`
  });
  return response.text;
}

export async function generateFlashcards(text: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate 5 flashcards (front and back) based on the following text:\n\n${text.slice(0, 10000)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            front: { type: Type.STRING },
            back: { type: Type.STRING }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || '[]');
}
