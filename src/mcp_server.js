#!/usr/bin/env node
/**
 * SpecPass MCP Server (Model Context Protocol — JSON-RPC 2.0 over stdio)
 *
 * Plugs SpecPass directly into Claude Code, Cursor, Codex/ChatGPT, or any MCP client
 * so engineers and QA agents can verify AS9102/PPAP packets, extract local drawings,
 * export Net-Inspect CSVs, and mint SHA-256 Verified Quality Passports natively.
 */
import readline from 'node:readline';
import { runCrossModelVerification, mintQualityPassport } from './verifier.js';
import { extractFromTextLocal, exportNetInspectCsv } from './pdf_extractor.js';

const TOOLS = [
  {
    name: 'verify_as9102_job',
    description: 'Run deterministic GD&T tolerance checks + cross-model audit on an AS9102 Form 3 job.',
    inputSchema: {
      type: 'object',
      properties: {
        partNo: { type: 'string' },
        partName: { type: 'string' },
        material: { type: 'string' },
        chars: { type: 'array', items: { type: 'object' } }
      },
      required: ['partNo', 'chars']
    }
  },
  {
    name: 'extract_drawing_local',
    description: 'ITAR-safe air-gapped local parser for engineering drawing / MTC text.',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string' } },
      required: ['text']
    }
  },
  {
    name: 'mint_quality_passport',
    description: 'Mint a tamper-evident SHA-256 Verified Quality Passport for an OEM buyer.',
    inputSchema: {
      type: 'object',
      properties: {
        partNo: { type: 'string' },
        partName: { type: 'string' },
        oem: { type: 'string' },
        supplier: { type: 'string' },
        material: { type: 'string' },
        chars: { type: 'array', items: { type: 'object' } }
      },
      required: ['partNo', 'chars']
    }
  },
  {
    name: 'export_net_inspect_csv',
    description: 'Export evaluated AS9102 Form 3 characteristics as a Net-Inspect-compatible CSV.',
    inputSchema: {
      type: 'object',
      properties: {
        partNo: { type: 'string' },
        chars: { type: 'array', items: { type: 'object' } }
      },
      required: ['partNo', 'chars']
    }
  }
];

export async function handleMcpRequest(req) {
  const { id, method, params } = req;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-11-25',
        capabilities: { tools: {} },
        serverInfo: { name: 'specpass-mcp', version: '0.2.0' }
      }
    };
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }

  if (method === 'tools/call') {
    const { name, arguments: args = {} } = params || {};
    let output;

    if (name === 'verify_as9102_job') {
      output = await runCrossModelVerification(args);
    } else if (name === 'extract_drawing_local') {
      output = extractFromTextLocal(args.text || '');
    } else if (name === 'mint_quality_passport') {
      const verification = await runCrossModelVerification(args);
      output = mintQualityPassport(args, verification);
    } else if (name === 'export_net_inspect_csv') {
      const verification = await runCrossModelVerification(args);
      output = { csv: exportNetInspectCsv(args, verification.characteristics) };
    } else {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${name}` }
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: JSON.stringify(output, null, 2) }]
      }
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` }
  };
}

// Start stdio transport when executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on('line', async (line) => {
    if (!line.trim()) return;
    try {
      const req = JSON.parse(line);
      if (req.id === undefined) return; // Ignore notifications
      const res = await handleMcpRequest(req);
      process.stdout.write(JSON.stringify(res) + '\n');
    } catch (err) {
      process.stdout.write(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: err.message } }) + '\n'
      );
    }
  });
}
