import http from 'node:http';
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

const PORT = process.env.PORT || 3000;
const passports = new Map();

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(data, null, 2));
}

async function readBody(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return body ? JSON.parse(body) : {};
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  try {
    if (req.method === 'GET' && url.pathname === '/health') {
      return sendJson(res, 200, { ok: true, service: 'specpass-api', version: '0.2.0' });
    }

    if (req.method === 'POST' && url.pathname === '/api/extract/pdf') {
      const payload = await readBody(req);
      const extracted = await extractDrawingAndMtc(payload);
      return sendJson(res, 200, extracted);
    }

    if (req.method === 'POST' && url.pathname === '/api/verify') {
      const job = await readBody(req);
      if (job.csv && !job.chars) {
        job.chars = parseInspectionCsv(job.csv);
      }
      const result = await runCrossModelVerification(job);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && url.pathname === '/api/export/net-inspect') {
      const job = await readBody(req);
      const result = await runCrossModelVerification(job);
      const csv = exportNetInspectCsv(job, result.characteristics);
      res.writeHead(200, {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${job.partNo || 'AS9102'}_NetInspect.csv"`,
        'Access-Control-Allow-Origin': '*'
      });
      return res.end(csv);
    }

    if (req.method === 'POST' && url.pathname === '/api/passport/mint') {
      const job = await readBody(req);
      const result = await runCrossModelVerification(job);
      const passport = mintQualityPassport(job, result);
      passports.set(passport.passportId, passport);
      return sendJson(res, 201, passport);
    }

    if (req.method === 'GET' && url.pathname.startsWith('/api/passport/')) {
      const id = url.pathname.split('/').pop();
      const passport = passports.get(id);
      if (!passport) return sendJson(res, 404, { error: 'Passport not found' });
      return sendJson(res, 200, passport);
    }

    if (req.method === 'POST' && url.pathname === '/api/rockets/run') {
      const { agentId, job } = await readBody(req);
      const agent =
        DEFAULT_ROCKETS_AGENTS.find(a => a.id === agentId) ||
        DEFAULT_ROCKETS_AGENTS[0];
      const report = await runRocketsAgent(agent, job);
      return sendJson(res, 200, report);
    }

    return sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    return sendJson(res, 500, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`SpecPass API listening on port ${PORT}`);
});
