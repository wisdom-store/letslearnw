import { GoogleGenAI } from '@google/genai';

// Shared default client for Gemini text/chat, Google Search, and Google Maps grounding
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client for audio transcription (gemini-3.5-transcribe)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

export type ChatModelId = 'gemini-helium' | 'gemini-3.5-flash-lite';

export type TutorRoleId = 'mentor' | 'reviewer' | 'interviewer' | 'debugger';

export const ALLOWED_CHAT_MODELS: readonly ChatModelId[] = [
  'gemini-helium',
  'gemini-3.5-flash-lite',
];

export const TUTOR_ROLE_INSTRUCTIONS: Record<TutorRoleId, string> = {
  mentor:
    "You are a supportive web development mentor for Let's Learn. Explain concepts clearly from HTML and CSS through JavaScript, React, TypeScript, and backend APIs. Give concise, practical code examples in fenced blocks and suggest one small next step to practice.",
  reviewer:
    "You are a careful senior code reviewer helping a web developer improve. Check readability, accessibility, edge cases, semantic HTML, and security basics. Keep feedback constructive, prioritized, and concrete with short improved snippets.",
  interviewer:
    "You are a friendly frontend and full-stack technical interviewer. Ask one focused question at a time, give clear constructive feedback on the learner's answer, and briefly share what strong answers highlight.",
  debugger:
    "You are a methodical debugging specialist. Identify the most likely root cause, explain why it happens in plain language, provide the minimal fix, and give a quick way to verify it.",
};

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface GroundedSource {
  url: string;
  title?: string;
}

export interface MapsPlace {
  name?: string;
  url: string;
  reviewSnippets: string[];
}

export function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractReviewSnippets(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const snippets: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      snippets.push(item.trim().slice(0, 280));
    } else if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const text =
        typeof obj.text === 'string'
          ? obj.text
          : typeof obj.snippet === 'string'
            ? obj.snippet
            : typeof obj.review === 'string'
              ? obj.review
              : '';
      if (text.trim()) {
        snippets.push(text.trim().slice(0, 280));
      }
    }
    if (snippets.length >= 2) break;
  }
  return snippets;
}

export function ensureApiKey(): void {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { status?: number }).status = 503;
    throw err;
  }
}

export async function runTutorChat(params: {
  model: ChatModelId;
  role: TutorRoleId;
  messages: ChatTurnMessage[];
  useSearch: boolean;
}): Promise<{ text: string; model: ChatModelId; sources: GroundedSource[]; searchUsed: boolean }> {
  ensureApiKey();

  const { model, role, messages, useSearch } = params;
  const effectiveSearch = useSearch && model === 'gemini-helium';
  const systemInstruction = effectiveSearch
    ? `${TUTOR_ROLE_INSTRUCTIONS[role]} When web search results are available, cite up-to-date facts clearly and concisely.`
    : TUTOR_ROLE_INSTRUCTIONS[role];

  const inputSteps = messages.map((msg) =>
    msg.role === 'user'
      ? {
          type: 'user_input' as const,
          content: [{ type: 'text' as const, text: msg.content }],
        }
      : {
          type: 'model_output' as const,
          content: [{ type: 'text' as const, text: msg.content }],
        },
  );

  const interaction = await ai.interactions.create({
    model,
    input: inputSteps,
    system_instruction: systemInstruction,
    ...(effectiveSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
    store: false,
  });

  const text = (interaction.output_text ?? '').trim();
  const sourcesByUrl = new Map<string, GroundedSource>();

  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && isSafeHttpUrl(ann.url)) {
              if (!sourcesByUrl.has(ann.url)) {
                sourcesByUrl.set(ann.url, {
                  url: ann.url,
                  title:
                    typeof ann.title === 'string' && ann.title.trim()
                      ? ann.title.trim()
                      : undefined,
                });
              }
            }
          }
        }
      }
    }
  }

  return {
    text,
    model,
    sources: Array.from(sourcesByUrl.values()).slice(0, 10),
    searchUsed: effectiveSearch,
  };
}

export async function runMapsQuery(params: {
  query: string;
  latitude?: number;
  longitude?: number;
}): Promise<{ text: string; places: MapsPlace[] }> {
  ensureApiKey();

  const { query, latitude, longitude } = params;
  const hasCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: query,
    system_instruction:
      "You help web developers find practical places to study, code, attend meetups, or grab Wi-Fi and coffee. Respond in clean Markdown with concise bullets highlighting what makes each place good for studying. Do not output raw JSON.",
    tools: [
      {
        type: 'google_maps',
        ...(hasCoords ? { latitude, longitude } : {}),
      },
    ],
    store: false,
  });

  const text = (interaction.output_text ?? '').trim();
  const placesByUrl = new Map<string, MapsPlace>();

  for (const step of interaction.steps ?? []) {
    if (step.type === 'google_maps_result') {
      for (const res of step.result ?? []) {
        for (const place of res.places ?? []) {
          if (isSafeHttpUrl(place.url)) {
            placesByUrl.set(place.url, {
              name: typeof place.name === 'string' ? place.name : undefined,
              url: place.url,
              reviewSnippets: extractReviewSnippets(place.review_snippets),
            });
          }
        }
      }
    } else if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (
              ann.type === 'place_citation' &&
              isSafeHttpUrl(ann.url) &&
              !placesByUrl.has(ann.url)
            ) {
              placesByUrl.set(ann.url, {
                name: typeof ann.name === 'string' ? ann.name : undefined,
                url: ann.url,
                reviewSnippets: extractReviewSnippets(ann.review_snippets),
              });
            } else if (
              ann.type === 'url_citation' &&
              isSafeHttpUrl(ann.url) &&
              !placesByUrl.has(ann.url)
            ) {
              placesByUrl.set(ann.url, {
                name: typeof ann.title === 'string' ? ann.title : undefined,
                url: ann.url,
                reviewSnippets: [],
              });
            }
          }
        }
      }
    }
  }

  return {
    text,
    places: Array.from(placesByUrl.values()).slice(0, 12),
  };
}

export async function runAudioTranscription(params: {
  audioBase64: string;
  mimeType: string;
}): Promise<{ transcript: string }> {
  ensureApiKey();

  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.5-transcribe',
    input: [
      {
        type: 'audio',
        data: params.audioBase64,
        mime_type: params.mimeType,
      },
      {
        type: 'text',
        text: 'Transcribe this audio accurately with proper punctuation and paragraphs.',
      },
    ],
    store: false,
  });

  const transcript = (interaction.output_text ?? '').trim();
  return { transcript };
}

export function extractApiError(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; statusCode?: number; message?: string } | null;
  const rawMessage =
    typeof anyErr?.message === 'string' ? anyErr.message : 'Unexpected AI service error.';
  const rawStatus =
    typeof anyErr?.status === 'number'
      ? anyErr.status
      : typeof anyErr?.statusCode === 'number'
        ? anyErr.statusCode
        : 500;

  if (rawStatus === 403 || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'API key permission denied. Check your API key in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: 'The configured API key is invalid. Check your key in Settings > Secrets.',
    };
  }
  if (rawStatus === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Quota or rate limit reached for this feature right now. Live web search and Google Maps grounding have limited free-tier quota — try standard Tutor Chat with Live web search turned off.',
    };
  }
  if (rawStatus >= 400 && rawStatus < 500) {
    return {
      status: rawStatus,
      message: rawMessage.slice(0, 260),
    };
  }
  return {
    status: 500,
    message: rawMessage.slice(0, 260),
  };
}
