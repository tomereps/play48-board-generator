#!/usr/bin/env node
// Local web app for the board generator: type a theme, get a reskinned board.
// Usage: node server.mjs   then open http://localhost:8750
//
// The fal.ai key stays in this process; the browser never sees it.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, listBoards, writeGallery, slugify } from './generate.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const BOARDS = path.join(ROOT, 'boards');
const PORT = Number(process.env.PORT) || 8750;
const MAX_RUNNING = 2;
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };

const jobs = new Map(); // slug -> { state: 'running' | 'done' | 'error', step, error, started }
const publicBoard = (b) => ({ slug: b.slug, theme: b.theme, title: b.title, palette: b.palette });
const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(Buffer.isBuffer(body) || typeof body === 'string' ? body : JSON.stringify(body));
};

function start(themeRaw) {
  const theme = String(themeRaw || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (theme.length < 2) return { code: 400, body: { error: 'Type a theme first.' } };
  const slug = slugify(theme);
  if (jobs.get(slug)?.state === 'running') return { code: 200, body: { slug } };
  if ([...jobs.values()].filter((j) => j.state === 'running').length >= MAX_RUNNING)
    return { code: 429, body: { error: 'Two boards are already being made. Try again in a minute.' } };
  const job = { state: 'running', step: 0, started: Date.now() };
  jobs.set(slug, job);
  build(theme, (n) => { job.step = n; })
    .then(() => { job.state = 'done'; writeGallery(); })
    .catch((e) => { job.state = 'error'; job.error = e.message.slice(0, 200); console.error(`[${slug}] FAILED: ${e.message}`); });
  return { code: 202, body: { slug } };
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/') return send(res, 200, fs.readFileSync(path.join(ROOT, 'app.html')), TYPES['.html']);
    if (req.method === 'GET' && url.pathname === '/api/boards') return send(res, 200, listBoards().map(publicBoard));
    if (req.method === 'GET' && url.pathname === '/api/status') {
      const job = jobs.get(url.searchParams.get('slug') || '');
      return job ? send(res, 200, { state: job.state, step: job.step, error: job.error, seconds: Math.round((Date.now() - job.started) / 1000) })
                 : send(res, 404, { error: 'No such job.' });
    }
    if (req.method === 'POST' && url.pathname === '/api/generate') {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (raw.length > 2000) return send(res, 413, { error: 'Too long.' }); }
      let theme; try { theme = JSON.parse(raw).theme; } catch { return send(res, 400, { error: 'Bad request.' }); }
      const r = start(theme);
      return send(res, r.code, r.body);
    }
    if (req.method === 'GET' && url.pathname.startsWith('/boards/')) {
      const file = path.join(BOARDS, decodeURIComponent(url.pathname.slice('/boards/'.length)));
      const type = TYPES[path.extname(file)];
      if (file.startsWith(BOARDS + path.sep) && type && fs.existsSync(file) && fs.statSync(file).isFile()) return send(res, 200, fs.readFileSync(file), type);
    }
    send(res, 404, { error: 'Not found.' });
  } catch (e) { send(res, 500, { error: 'Server error.' }); console.error(e); }
}).listen(PORT, '127.0.0.1', () => console.log(`Play48 board generator: http://localhost:${PORT}`)); // local only: every request spends the key
