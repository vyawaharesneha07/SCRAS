import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Flashcard, QuizQuestion, AdaptiveMode } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// Helper for handling retries with exponential backoff
async function withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 2000): Promise<T> {
  try {
    return await fn();
  } catch (error: unknown) {
    const errorBody = (error as Error)?.message || "";
    // Detect 429 / Quota errors robustly
    const isQuotaError = 
      error?.status === 429 || 
      errorBody.includes('429') || 
      errorBody.includes('RESOURCE_EXHAUSTED') ||
      errorBody.includes('quota exceeded');

    if (isQuotaError) {
      // If it's a "quota exceeded" (daily limit), don't bother retrying
      if (errorBody.includes('exceeded your current quota')) {
        throw new Error("QUOTA_EXCEEDED", { cause: error });
      }
      
      if (retries > 0) {
        await new Promise(resolve => setTimeout(resolve, delay));
        return withRetry(fn, retries - 1, delay * 1.5);
      }
    }
    throw error;
  }
}

export async function summarizeContent(content: string, detailLevel: 'concise' | 'balanced' | 'detailed', mode: AdaptiveMode = 'standard') {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not defined");
  }

  const modeContexts: Record<string, string> = {
    adhd: "Focus on extreme brevity, high impact, and clear spacing. Use emojis to group concepts.",
    dyslexia: "Use simple, direct language. Avoid complex vocabulary. Keep sentence structures linear.",
    'deep-focus': "Maintain technical depth but provide logical flow and structured hierarchy.",
    standard: "Professional clarity and balanced structure."
  };

  const prompt = `
    Analyze the following educational content and provide a ${detailLevel} version as pure Markdown.
    
    Target Audience Profile: ${modeContexts[mode] || modeContexts.standard}
    
    If level is 'concise': Provide 3-5 Markdown bullet points focusing on core concepts.
    If level is 'balanced': Provide a 2-paragraph summary with key takeaways.
    If level is 'detailed': Keep the core complexity but restructure for readability with Markdown headings and sections.
    
    Do not use introductory text like "Here is your summary". 
    Do not add or generate questions at the end of the content.
    Return only the Markdown content.
    
    IMPORTANT: You must also output exactly 3 REAL and high-authority "Similar Resources" (URLs) at the very end.
    DO NOT use placeholders like "reliable-site.com". DO NOT use "https://" without a real domain.
    Use ACTUAL sites like: khanacademy.org, youtube.com, ted.com, wikipedia.org, etc.
    
    Format EXACTLY as:
    ---
    RESOURCES:
    1. [Real Title](https://real-url.com)
    2. [Real Title](https://real-url.com)
    3. [Real Title](https://real-url.com)
    
    Prefer educational domains like wikipedia.org, khanacademy.org, youtube.com (educational channels), ted.com, or gov/edu sites.
    
    Content:
    ${content}
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    }));
    return response.text;
  } catch (error: unknown) {
    const err = error as Error;
    const isQuota = err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED');
    if (!isQuota) console.error("Gemini summarization error:", error);
    // Provide a more structured fallback for summarization
    return `### Summary (System Busy)\n\n${content.substring(0, 500)}${content.length > 500 ? '...' : ''}\n\n*Note: AI optimization is currently at capacity. Showing original content instead.*`;
  }
}

export async function generateInfographicMarkdown(content: string) {
  const prompt = `
    Convert this text into a simplified SVG-compatible structure described in Markdown. 
    Focus on hierarchy and relationships. Use a structured list that can be visually mapped.
    
    Content:
    ${content}
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    }));
    return response.text;
  } catch (error: unknown) {
    const err = error as Error;
    const isQuota = err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED');
    if (!isQuota) console.error("Gemini infographic error:", error);
    return `### Concept Map\n- ${content.substring(0, 100)}...`;
  }
}

export async function optimizeNoteContent(content: string, mode: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not defined");
  }

  const prompts: Record<string, string> = {
    adhd: `
      You are an ADHD accessibility expert. Optimize the following text for a learner with ADHD.
      Rules:
      1. CRITICAL: REDUCE TEXT DENSITY BY 50%. "Add half" the whitespace.
      2. Use clear, bold, large headings (Markdown ### or ####).
      3. Chunk long paragraphs into tiny, high-impact cards (MAX 2 sentences each).
      4. Use colorful or emoji-coded bullet points for all lists.
      5. Preserve ALL factual information but explain it in "Plain English".
      6. Provide 3 REAL HIGH-AUTHORITY URL sources. DO NOT use placeholders. DO NOT use "reliable-site.com". 
         Use ACTUAL sites like: Wikipedia, Khan Academy, TED, YouTube EDU.
      7. Return pure Markdown for the optimizedContent field.
    `,
    dyslexia: `
      You are a Dyslexia accessibility expert. Optimize the following text for a learner with Dyslexia.
      Rules:
      1. Simplify complex sentence structures without losing meaning.
      2. Use simple, direct language.
      3. Increase white space by breaking text into smaller paragraphs.
      4. Use Markdown headings (###) and lists.
      5. Avoid underlined text.
      6. Preserve ALL factual information.
      7. Provide 3 REAL HIGH-AUTHORITY URL sources. DO NOT use placeholders. Use reliable educational domains.
      8. Return pure Markdown for the optimizedContent field.
    `,
    standard: `
      Restructure the following text for maximum professional readability using clear Markdown headings and bullet points.
      Provide 3 REAL HIGH-AUTHORITY URL sources from reliable domains. DO NOT use placeholders.
      Return pure Markdown for the optimizedContent field.
    `,
    simplify: `
      You are a Plain Language expert. Rewrite the following text to be as simple and clear as possible.
      Rules:
      1. Use common, everyday words. Avoid jargon or explain it simply.
      2. Keep sentences short and direct.
      3. Use active voice.
      4. Use bullet points for any lists or sequences.
      5. Maintain the original meaning but strip away unnecessary complexity.
      6. Provide 3 REAL HIGH-AUTHORITY URL sources for further simple reading. DO NOT use placeholders.
      7. Return pure Markdown for the optimizedContent field.
    `
  };

  const selectedPrompt = prompts[mode] || prompts.standard;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `${selectedPrompt}\n\nContent:\n${content}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            optimizedContent: { type: Type.STRING },
            sources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  url: { type: Type.STRING }
                },
                required: ["title", "url"]
              }
            }
          },
          required: ["optimizedContent", "sources"]
        }
      }
    }));
    
    const data = JSON.parse(response.text);
    return data as { optimizedContent: string, sources: { title: string, url: string }[] };
  } catch (error: unknown) {
    const err = error as Error;
    const isQuota = err.message === 'QUOTA_EXCEEDED' || err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED');
    if (!isQuota) console.error("Gemini optimization error:", error);
    
    return { 
      optimizedContent: isQuota 
        ? `> **Note:** AI optimization is currently at capacity. Using fallback formatting.\n\n${content}`
        : content, 
      sources: [] 
    };
  }
}

export async function processBrainDump(content: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not defined");
  }

  const prompt = `
    You are a cognitive support assistant for neurodivergent learners. 
    The user has provided a "messy" brain dump of thoughts, ideas, or things they need to do.
    Your job is to organize this into a highly structured, low-friction output.
    
    Format:
    1. Title: A concise, catchy title.
    2. Summary: A 1-sentence overview.
    3. Actionable Pipeline: A checklist of tiny, non-intimidating steps (max 5).
    4. Categorized Notes: Grouped insights if any.
    
    Content:
    ${content}
    
    Return pure Markdown. Focus on making the output feel "small" and "doable".
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    }));
    return response.text;
  } catch (error: unknown) {
    const err = error as Error;
    const isQuota = err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED');
    if (!isQuota) console.error("Gemini brain dump error:", error);
    return `### Organized Note (Cached)\n\n${content}\n\n*System is currently busy. Basic formatting applied.*`;
  }
}

export async function convertToChecklist(content: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not defined");
  }

  const prompt = `
    Transform the following text into a bite-sized checklist.
    Rules:
    1. Only output Markdown checkboxes (- [ ]).
    2. Each task must be extremely small (1-sentence).
    3. Maximum 7 items.
    
    Content:
    ${content}
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    }));
    return response.text;
  } catch (error: unknown) {
    const err = error as Error;
    const isQuota = err.message === 'QUOTA_EXCEEDED' || err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED');
    if (!isQuota) console.error("Gemini checklist error:", error);
    return content.split('.').slice(0, 5).map(s => `- [ ] ${s.trim()}`).join('\n');
  }
}

export async function getFirstTinyStep(content: string) {
  const prompt = `
    The user is "stuck" on the following task/note. 
    Analyze the progress and provide EXACTLY ONE tiny, 10-second first step they can take RIGHT NOW to break the friction.
    Make it active and incredibly easy (e.g., "Open the browser tab," "Write one word," "Move the mouse").
    Return ONLY the step text.
    
    Content:
    ${content}
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    }));
    return response.text;
  } catch (error: unknown) {
    const err = error as Error;
    const isQuota = err.message === 'QUOTA_EXCEEDED' || err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED');
    if (!isQuota) console.error("Gemini first step error:", error);
    return "Just make one small mark to begin.";
  }
}

export async function generateFlashcards(content: string, mode: AdaptiveMode = 'standard'): Promise<Flashcard[]> {
  const modeContexts: Record<string, string> = {
    adhd: "Brevity is key. Focus on one single, high-impact concept per card. Use simple language.",
    dyslexia: "Use clear, direct questions. Avoid tricky phrasing. High visual structure in 'front' and 'back'.",
    'deep-focus': "Focus on critical thinking and relationships between complex concepts.",
    standard: "Standard effective active recall prompts."
  };

  const prompt = `
    Create 5 high-quality active recall flashcards from the following content.
    Target Learning Profile: ${modeContexts[mode] || modeContexts.standard}

    Rules:
    1. Front: Concise question or prompt.
    2. Back: Clear, bite-sized answer.
    3. Return as a JSON array of objects with "front" and "back" keys.
    
    Content:
    ${content}
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              front: { type: Type.STRING },
              back: { type: Type.STRING }
            },
            required: ["front", "back"]
          }
        }
      }
    }));
    const data = JSON.parse(response.text) as { front: string; back: string }[];
    return data.map(item => ({ ...item, id: Math.random().toString(36).substring(7) }));
  } catch (error: unknown) {
    const err = error as Error;
    if (err.message === 'QUOTA_EXCEEDED') {
      throw err;
    }
    console.error("Gemini flashcard error:", error);
    return [];
  }
}

export async function generateQuiz(content: string, mode: AdaptiveMode = 'standard'): Promise<QuizQuestion[]> {
  const modeContexts: Record<string, string> = {
    adhd: "Keep questions short and Punchy. Avoid 'all of the above' or 'none of the above' if possible. Clear distinction between distractors.",
    dyslexia: "Use simple sentence structures. Group options clearly. Avoid double negatives.",
    'deep-focus': "Focus on application and synthesis of the material. Higher taxonomic difficulty.",
    standard: "Standard multiple choice quiz format."
  };

  const prompt = `
    Create a 3-question multiple choice quiz to test deep understanding of this content.
    Target Learning Profile: ${modeContexts[mode] || modeContexts.standard}

    Rules:
    1. Each question must have 4 plausible options.
    2. Provide an explanation for why the correct answer is right.
    3. Return as a JSON array of objects with "question", "options" (array), "correctAnswer" (0-3 index), and "explanation".
    
    Content:
    ${content}
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswer: { type: Type.NUMBER },
              explanation: { type: Type.STRING }
            },
            required: ["question", "options", "correctAnswer", "explanation"]
          }
        }
      }
    }));
    const data = JSON.parse(response.text) as { question: string; options: string[]; correctAnswer: number; explanation: string }[];
    return data.map(item => ({ ...item, id: Math.random().toString(36).substring(7) }));
  } catch (error: unknown) {
    const err = error as Error;
    if (err.message === 'QUOTA_EXCEEDED') {
      throw err;
    }
    console.error("Gemini quiz error:", error);
    return [];
  }
}

export async function getChatResponse(message: string, context?: string) {
  const prompt = `
    You are the SCRAS Neural Assistant. You help neurodivergent learners optimize their focus and retention.
    
    Context about the learner's recent material (if any):
    ${context || "No specific context shared yet."}
    
    User thought: "${message}"
    
    Response Guidelines:
    1. Be empathetic, encouraging, and highly concise.
    2. Use Markdown for clarity (bolding, lists).
    3. If they sound overwhelmed, suggest a "Tiny Win" or "Brain Break".
    4. If they ask about their notes, refer to the context provided.
    
    Keep response under 3 sentences unless technical detail is requested.
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    }));
    return response.text;
  } catch (error: unknown) {
    const err = error as Error;
    if (err.message === 'QUOTA_EXCEEDED') throw err;
    console.error("Gemini chat error:", error);
    return "Neural bridge is currently busy. Focus on your current unit, and I'll be back online shortly.";
  }
}

export async function splitIntoChunks(content: string) {
  const prompt = `
    Split the following long note into a few "Micro-Cards". 
    Each card should be a specific concept or sub-task.
    Keep them short (max 200 characters each).
    Return a JSON array of strings.
    
    Content:
    ${content}
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    }));
    return JSON.parse(response.text) as string[];
  } catch (error: unknown) {
    const err = error as Error;
    const isQuota = err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED');
    if (!isQuota) console.error("Gemini split error:", error);
    return [content.substring(0, 200)]; // Minimal fallback
  }
}

// Helper to encode PCM into WAV
function encodeWAV(samples: Int16Array, sampleRate: number = 24000) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  // RIFF identifier
  view.setUint32(0, 0x52494646, false); // "RIFF"
  // file length
  view.setUint32(4, 36 + samples.length * 2, true);
  // RIFF type
  view.setUint32(8, 0x57415645, false); // "WAVE"
  // format chunk identifier
  view.setUint32(12, 0x666d7420, false); // "fmt "
  // format chunk length
  view.setUint32(16, 16, true);
  // sample format (raw)
  view.setUint16(20, 1, true); // PCM - 1
  // channel count
  view.setUint16(22, 1, true); // Mono - 1
  // sample rate
  view.setUint32(24, sampleRate, true);
  // byte rate (sample rate * block align)
  view.setUint32(28, sampleRate * 2, true);
  // block align (channel count * bytes per sample)
  view.setUint16(32, 2, true);
  // bits per sample
  view.setUint16(34, 16, true);
  // data chunk identifier
  view.setUint32(36, 0x64617461, false); // "data"
  // data chunk length
  view.setUint32(40, samples.length * 2, true);

  for (let i = 0; i < samples.length; i++) {
    view.setInt16(44 + i * 2, samples[i], true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}

export async function generateSpeech(text: string) {
  try {
    const result = await withRetry(() => ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Read this clearly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Zephyr' },
          },
        },
      },
    }));

    const audioPart = result.candidates?.[0]?.content?.parts?.find((p: { inlineData?: { data: string } }) => p.inlineData);
    const base64Audio = (audioPart as any)?.inlineData?.data;
    
    if (base64Audio) {
      const binaryString = atob(base64Audio as string);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      // Gemini returns 16-bit PCM at 24kHz
      const pcm16 = new Int16Array(bytes.buffer);
      return encodeWAV(pcm16, 24000);
    }
  } catch (error: unknown) {
    const err = error as Error;
    const isQuota = err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED');
    if (!isQuota) console.error("Gemini TTS error:", error);
  }
  return null;
}
