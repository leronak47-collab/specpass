import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  runCrossModelVerification,
  mintQualityPassport,
  parseInspectionCsv
} from './verifier.js';
import {
  extractDrawingAndMtc,
  exportNetInspectCsv
} from './pdf_extractor.js';
import { DEFAULT_ROCKETS_AGENTS, runRocketsAgent } from './rockets.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(data, null, 2));
}

async function readBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try {
        return req.body ? JSON.parse(req.body) : {};
      } catch {
        const err = new Error('Invalid JSON body');
        err.statusCode = 400;
        throw err;
      }
    }
    return req.body ?? {};
  }
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > MAX_BODY_BYTES) {
      const err = new Error('Payload too large');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Invalid JSON body');
    err.statusCode = 400;
    throw err;
  }
}

export function createRequestHandler() {
  const passports = new Map();

  return async (req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      });
      return res.end();
    }

    try {
      // Static UI routes
      if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html' || url.pathname.startsWith('/p/'))) {
        const html = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(html);
      }

      if (req.method === 'GET' && url.pathname === '/health') {
        return sendJson(res, 200, {
          ok: true,
          service: 'specpass-api',
          version: '0.2.0',
          airGapped: process.env.SPECPASS_AIR_GAPPED === 'true' || !process.env.GEMINI_API_KEY
        });
      }

      if (req.method === 'POST' && url.pathname === '/api/extract/pdf') {
        const payload = await readBody(req);
        if (typeof payload.text !== 'string' && !payload.base64Pdf) {
          return sendJson(res, 400, { error: 'Provide either "text" or "base64Pdf"' });
        }
        const extracted = await extractDrawingAndMtc(payload);
        return sendJson(res, 200, extracted);
      }

      if (req.method === 'POST' && url.pathname === '/api/verify') {
        const job = await readBody(req);
        if (job.csv && !job.chars) {
          job.chars = parseInspectionCsv(job.csv);
        }
        if (!Array.isArray(job.chars)) {
          return sendJson(res, 400, { error: '"chars" array or "csv" string is required' });
        }
        const result = await runCrossModelVerification(job);
        return sendJson(res, 200, result);
      }

      if (req.method === 'POST' && url.pathname === '/api/export/net-inspect') {
        const job = await readBody(req);
        if (!Array.isArray(job.chars)) {
          return sendJson(res, 400, { error: '"chars" array is required' });
        }
        const result = await runCrossModelVerification(job);
        const csv = exportNetInspectCsv(job, result.characteristics);
        const safeName = (job.partNo || 'AS9102').replace(/[^a-zA-Z0-9._-]/g, '_');
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${safeName}_NetInspect.csv"`,
          'Access-Control-Allow-Origin': '*'
        });
        return res.end(csv);
      }

      if (req.method === 'POST' && url.pathname === '/api/passport/mint') {
        const job = await readBody(req);
        if (!Array.isArray(job.chars)) {
          return sendJson(res, 400, { error: '"chars" array is required' });
        }
        const result = await runCrossModelVerification(job);
        const passport = mintQualityPassport(job, result);
        passports.set(passport.passportId, passport);
        return sendJson(res, 201, passport);
      }

      if (req.method === 'GET' && url.pathname === '/api/passports') {
        return sendJson(res, 200, { passports: [...passports.values()] });
      }

      if (req.method === 'GET' && url.pathname.startsWith('/api/passport/')) {
        const id = decodeURIComponent(url.pathname.slice('/api/passport/'.length));
        const passport = passports.get(id);
        if (!passport) return sendJson(res, 404, { error: 'Passport not found' });
        return sendJson(res, 200, passport);
      }

      if (req.method === 'GET' && url.pathname === '/api/rockets') {
        return sendJson(res, 200, { agents: DEFAULT_ROCKETS_AGENTS });
      }

      if (req.method === 'POST' && url.pathname === '/api/rockets/run') {
        const { agentId, job } = await readBody(req);
        if (!job || !Array.isArray(job.chars)) {
          return sendJson(res, 400, { error: '"job.chars" array is required' });
        }
        const agent =
          DEFAULT_ROCKETS_AGENTS.find(a => a.id === agentId) ||
          DEFAULT_ROCKETS_AGENTS[0];
        const report = await runRocketsAgent(agent, job);
        return sendJson(res, 200, report);
      }

      // Safe static asset fallback from /public
      if (req.method === 'GET') {
        const requested = path.normalize(path.join(PUBLIC_DIR, url.pathname));
        if (requested.startsWith(PUBLIC_DIR)) {
          try {
            const stat = await fs.stat(requested);
            if (stat.isFile()) {
              const ext = path.extname(requested);
              const content = await fs.readFile(requested);
              res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
              return res.end(content);
            }
          } catch {
            // fall through to 404
          }
        }
      }

      return sendJson(res, 404, { error: 'Route not found' });
    } catch (err) {
      return sendJson(res, err.statusCode || 500, { error: err.message });
    }
  };
}

export function createAppServer() {
  return http.createServer(createRequestHandler());
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const PORT = Number(process.env.PORT) || 3000;
  const server = createAppServer();
  server.listen(PORT, () => {
    console.log(`SpecPass running at http://localhost:${PORT}`);
  });
}
