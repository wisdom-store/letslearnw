import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOWED_CHAT_MODELS,
  ChatModelId,
  ChatTurnMessage,
  extractApiError,
  runAudioTranscription,
  runMapsQuery,
  runTutorChat,
  TUTOR_ROLE_INSTRUCTIONS,
  TutorRoleId,
} from './server/gemini.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const MAX_CHAT_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 6000;
const MAX_QUERY_CHARS = 1000;
const MAX_AUDIO_BYTES = 12 * 1024 * 1024;

const ALLOWED_AUDIO_MIMES: Record<string, string> = {
  'audio/mpeg': 'audio/mpeg',
  'audio/mp3': 'audio/mpeg',
  'audio/wav': 'audio/wav',
  'audio/x-wav': 'audio/wav',
  'audio/wave': 'audio/wav',
  'audio/webm': 'audio/webm',
  'audio/ogg': 'audio/ogg',
  'audio/mp4': 'audio/mp4',
  'audio/m4a': 'audio/mp4',
  'audio/x-m4a': 'audio/mp4',
  'audio/aac': 'audio/aac',
  'audio/flac': 'audio/flac',
};

function estimateBase64Bytes(base64: string): number {
  const clean = base64.replace(/\s/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

function stripDataUrlPrefix(raw: string): string {
  const idx = raw.indexOf(',');
  if (raw.startsWith('data:') && idx !== -1) {
    return raw.slice(idx + 1).trim();
  }
  return raw.trim();
}

function normalizeAudioMime(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const base = raw.split(';')[0].trim().toLowerCase();
  return ALLOWED_AUDIO_MIMES[base] ?? null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const standardJson = express.json({ limit: '1mb' });
  const mediaJson = express.json({ limit: '18mb' });

  // Multi-turn Tutor Chat + optional Google Search Grounding
  app.post('/api/ai/chat', standardJson, async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const rawModel = typeof body.model === 'string' ? body.model : 'gemini-helium';
      if (!ALLOWED_CHAT_MODELS.includes(rawModel as ChatModelId)) {
        res.status(400).json({ error: 'Unsupported model selected.' });
        return;
      }

      const rawRole = typeof body.role === 'string' ? body.role : 'mentor';
      if (!(rawRole in TUTOR_ROLE_INSTRUCTIONS)) {
        res.status(400).json({ error: 'Unsupported tutor role selected.' });
        return;
      }

      const rawMessages = body.messages;
      if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
        res.status(400).json({ error: 'Please include at least one message.' });
        return;
      }

      const messages: ChatTurnMessage[] = [];
      for (const item of rawMessages.slice(-MAX_CHAT_MESSAGES)) {
        if (!item || typeof item !== 'object') continue;
        const msg = item as Record<string, unknown>;
        const role = msg.role === 'assistant' ? 'assistant' : msg.role === 'user' ? 'user' : null;
        const content = typeof msg.content === 'string' ? msg.content.trim() : '';
        if (!role || !content) continue;
        if (content.length > MAX_MESSAGE_CHARS) {
          res
            .status(400)
            .json({ error: `Messages must be ${MAX_MESSAGE_CHARS} characters or fewer.` });
          return;
        }
        messages.push({ role, content });
      }

      if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
        res.status(400).json({ error: 'The latest message must come from the learner.' });
        return;
      }

      const useSearch = body.useSearch === true;
      const result = await runTutorChat({
        model: rawModel as ChatModelId,
        role: rawRole as TutorRoleId,
        messages,
        useSearch,
      });

      res.json(result);
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Google Maps Grounding (Study Spots, Cafes, Libraries, Meetups)
  app.post('/api/ai/maps', standardJson, async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const query = typeof body.query === 'string' ? body.query.trim() : '';
      if (!query) {
        res.status(400).json({ error: 'Please enter what kind of study spot you are looking for.' });
        return;
      }
      if (query.length > MAX_QUERY_CHARS) {
        res.status(400).json({ error: `Search query must be ${MAX_QUERY_CHARS} characters or fewer.` });
        return;
      }

      let latitude: number | undefined;
      let longitude: number | undefined;
      if (body.latitude !== undefined || body.longitude !== undefined) {
        const lat = Number(body.latitude);
        const lng = Number(body.longitude);
        if (
          !Number.isFinite(lat) ||
          lat < -90 ||
          lat > 90 ||
          !Number.isFinite(lng) ||
          lng < -180 ||
          lng > 180
        ) {
          res.status(400).json({ error: 'Location coordinates are out of range.' });
          return;
        }
        latitude = lat;
        longitude = lng;
      }

      const result = await runMapsQuery({ query, latitude, longitude });
      res.json(result);
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Audio Transcription (gemini-3.5-transcribe on v1beta)
  app.post('/api/ai/transcribe', mediaJson, async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const mimeType = normalizeAudioMime(body.mimeType);
      if (!mimeType) {
        res.status(400).json({
          error: 'Unsupported audio format. Please upload MP3, WAV, WebM, OGG, M4A, AAC, or FLAC.',
        });
        return;
      }

      if (typeof body.audioBase64 !== 'string' || !body.audioBase64.trim()) {
        res.status(400).json({ error: 'Please provide an audio recording or file to transcribe.' });
        return;
      }

      const cleanBase64 = stripDataUrlPrefix(body.audioBase64);
      const byteSize = estimateBase64Bytes(cleanBase64);
      if (byteSize === 0 || byteSize > MAX_AUDIO_BYTES) {
        res.status(400).json({ error: 'Audio file must be between 1 byte and 12 MB.' });
        return;
      }

      const result = await runAudioTranscription({ audioBase64: cleanBase64, mimeType });
      res.json(result);
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use(
    (
      err: Error & { type?: string; status?: number },
      _req: Request,
      res: Response,
      next: NextFunction,
    ) => {
      if (err?.type === 'entity.too.large') {
        res.status(413).json({ error: 'Uploaded file is too large.' });
        return;
      }
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: 'Invalid JSON request payload.' });
        return;
      }
      next(err);
    },
  );

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Let's Learn server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
