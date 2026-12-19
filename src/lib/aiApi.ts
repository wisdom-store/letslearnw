export type ChatModelId = 'gemini-helium' | 'gemini-3.5-flash-lite';

export type TutorRoleId = 'mentor' | 'reviewer' | 'interviewer' | 'debugger';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  model?: ChatModelId;
  sources?: GroundedSource[];
  searchUsed?: boolean;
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

export function isSafeWebUrl(raw: string | undefined): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // non-JSON response handled below
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(
        'Tutor API route not found (404). Make sure you are using the live AI Studio app server (static hosts like Vercel do not run server.ts routes).',
      );
    }
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload as T;
}

export async function sendTutorChat(params: {
  model: ChatModelId;
  role: TutorRoleId;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  useSearch: boolean;
}): Promise<{ text: string; model: ChatModelId; sources: GroundedSource[]; searchUsed: boolean }> {
  return postJson('/api/ai/chat', params);
}

export async function searchStudySpots(params: {
  query: string;
  latitude?: number;
  longitude?: number;
}): Promise<{ text: string; places: MapsPlace[] }> {
  return postJson('/api/ai/maps', params);
}

export async function transcribeAudio(params: {
  audioBase64: string;
  mimeType: string;
}): Promise<{ transcript: string }> {
  return postJson('/api/ai/transcribe', params);
}

export function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Could not read file data.'));
        return;
      }
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
}
