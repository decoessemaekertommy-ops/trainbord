// GitHub Pages cannot send security headers, so every page gets them as <meta> tags after the build.
// Content-Security-Policy: only our own scripts run. The small inline scripts Next.js puts in a page are allowed by their hash,
// so a script that somebody manages to slip in does nothing, and data can only go to our own database.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2], db = 'wrgskjnvtdpiutdyjnta.supabase.co';
const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html') && f !== 'offline.html');
for (const f of files) {
  const path = join(root, f), html = readFileSync(path, 'utf8').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/g, '');
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' blob: https://challenges.cloudflare.com ${[...new Set(inline)].join(' ')}`,   // wasm and blob: the 3D model and the posture photos; cloudflare: the robot check at sign-in
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",                                              // news pictures come from the news sites
    `media-src 'self' blob: https://${db}`,
    "font-src 'self' data:",
    `connect-src 'self' blob: data: https://${db} wss://${db} https://storage.googleapis.com`,   // googleapis: the pose model
    "worker-src 'self' blob:", "frame-src https://challenges.cloudflare.com", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
  ].join('; ');
  if (!html.includes('<head>')) throw new Error(`no <head> in ${f}`);
  writeFileSync(path, html.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="${csp}">`));
}
console.log(`Security policy in ${files.length} pages`);
