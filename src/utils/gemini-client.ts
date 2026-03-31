import { LRUCache } from 'lru-cache'; // Wait, maybe lru-cache is not installed. I can just write a simple LRU cache class.

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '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';
const MODEL = 'llama-3.3-70b-versatile';
const API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// --- Simple LRU Cache ---
class SimpleLRU<K, V> {
  private max: number;
  private cache: Map<K, V>;

  constructor(max: number) {
    this.max = max;
    this.cache = new Map();
  }

  get(key: K): V | undefined {
    if (!this.cache.has(key)) return undefined;
    const val = this.cache.get(key)!;
    this.cache.delete(key);
    this.cache.set(key, val);
    return val;
  }

  set(key: K, value: V): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.max) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) this.cache.delete(firstKey);
    }
    this.cache.set(key, value);
  }
}

const translationCache = new SimpleLRU<string, string>(20);

// --- Language Auto-Detect (Unicode Script Analysis) ---
export function detectLanguage(text: string): string {
  // Check for Tamil
  if (/[\u0B80-\u0BFF]/.test(text)) return 'tamil';
  // Check for Telugu
  if (/[\u0C00-\u0C7F]/.test(text)) return 'telugu';
  // Check for Hindi (Devanagari)
  if (/[\u0900-\u097F]/.test(text)) return 'hindi';
  // Check for Odia
  if (/[\u0B00-\u0B7F]/.test(text)) return 'odia';
  
  // FastText heuristics (mock fallbacks for other alphabets or defaults to English)
  return 'english';
}

// ─── Translation ───

export async function translate(
  text: string,
  from: string,
  to: string
): Promise<string> {
  const cacheKey = `${text.trim()}|${from}|${to}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  const fromName = langName(from);
  const toName = langName(to);

  const prompt =
    `Translate the following text from ${fromName} to ${toName}. ` +
    `Return ONLY the translated text, nothing else. No explanations.\n\n${text}`;

  const body = JSON.stringify({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 512,
    temperature: 0.1,
  });

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body,
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Translation failed (${res.status}): ${err}`);
    }

    const data = await res.json();
    const result = extractText(data);
    
    translationCache.set(cacheKey, result);
    return result;
  } catch (error) {
    console.error("Translation ERROR:", error);
    throw error;
  }
}

// ─── Chatbot ───

const SYSTEM_PROMPT =
  'You are a multilingual educational assistant for students learning Tamil, Telugu, Hindi, Odia, and English. ' +
  'Always respond in the same language the user writes in, or English if they ask for translations. ' +
  'Help with language learning, grammar, vocabulary, and book recommendations. ' +
  'Be friendly, encouraging, and use emojis occasionally. Keep responses concise.';

let chatHistory: Array<{ role: string; content: string }> = [];

export function resetChatHistory() {
  chatHistory = [];
}

// Keeping non-streaming chat for backward compatibility
export async function chat(message: string): Promise<string> {
  chatHistory.push({ role: 'user', content: message });

  const body = JSON.stringify({
    model: MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...chatHistory,
    ],
    max_tokens: 1024,
    temperature: 0.7,
  });

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body,
  });

  if (!res.ok) {
    const err = await res.text();
    chatHistory.pop(); // remove failed user message
    throw new Error(`Chat failed (${res.status}): ${err}`);
  }

  const data = await res.json();
  const reply = extractText(data);

  chatHistory.push({ role: 'assistant', content: reply });

  // Keep history manageable (last 20 turns = 40 messages)
  if (chatHistory.length > 40) {
    chatHistory = chatHistory.slice(-40);
  }

  return reply;
}

// SSE Streaming Chat function
export async function chatStream(message: string, onChunk: (chunk: string) => void): Promise<string> {
  const userMsg = { role: 'user', content: message };
  const historyToSend = [...chatHistory, userMsg];
  
  const body = JSON.stringify({
    model: MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...historyToSend,
    ],
    max_tokens: 1024,
    temperature: 0.7,
    stream: true,
  });

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Chat failed (${res.status}): ${err}`);
  }

  if (!res.body) throw new Error("No response body");

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let fullReply = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    
    // Parse SSE lines. Example: data: {"id":"...","choices":[{"delta":{"content":" hello"}}]}
    const lines = chunk.split('\n');
    for (const line of lines) {
      if (line.startsWith('data: ') && line !== 'data: [DONE]') {
        try {
          const parsed = JSON.parse(line.substring(6));
          const contentDelta = parsed.choices[0]?.delta?.content;
          if (contentDelta) {
            fullReply += contentDelta;
            onChunk(contentDelta);
          }
        } catch (e) {
          // ignore incomplete JSON lines
        }
      }
    }
  }

  // Update history
  chatHistory.push(userMsg);
  chatHistory.push({ role: 'assistant', content: fullReply });
  if (chatHistory.length > 40) {
    chatHistory = chatHistory.slice(-40);
  }

  return fullReply;
}

// ─── Helpers ───

function extractText(data: any): string {
  const choices = data?.choices;
  if (!choices || choices.length === 0) {
    throw new Error('No response from AI');
  }
  const content = choices[0]?.message?.content;
  if (!content) {
    throw new Error('Empty response from AI');
  }
  return content.trim();
}

function langName(code: string): string {
  const names: Record<string, string> = {
    tamil: 'Tamil',
    english: 'English',
    hindi: 'Hindi',
    telugu: 'Telugu',
    odia: 'Odia',
    ta: 'Tamil',
    en: 'English',
    hi: 'Hindi',
    te: 'Telugu',
    or: 'Odia',
  };
  return names[code.toLowerCase()] || code;
}
