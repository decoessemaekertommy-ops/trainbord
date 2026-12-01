'use client';
import { noteName, obsidianUrl } from '@trainbord/core/obsidian';

// Sending notes to Obsidian with its own obsidian:// link: no plugin, no account. Works where Obsidian is installed.
// Settings (vault, folder) are per browser; the legacy generator reads the same key.
export type ObsidianSettings = { vault: string; folder: string };
const KEY = 'trainbord.obsidian';

export function obsidianSettings(): ObsidianSettings {
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { vault: String(s.vault || ''), folder: String(s.folder || 'Trainbord') }; }
  catch { return { vault: '', folder: 'Trainbord' }; }
}
export function saveObsidianSettings(s: ObsidianSettings) {
  try { localStorage.setItem(KEY, JSON.stringify({ vault: s.vault.trim(), folder: s.folder.trim().replace(/^\/+|\/+$/g, '') || 'Trainbord' })); } catch {}
}

/** Opens Obsidian with a new note (overwrites a note with the same name). Long notes go via the clipboard. */
export async function sendToObsidian(sub: string, title: string, md: string): Promise<void> {
  const s = obsidianSettings();
  const file = `${s.folder}/${sub}/${noteName(title)}`;
  let viaClipboard = false;
  if (md.length > 4000) {
    try { await navigator.clipboard.writeText(md); viaClipboard = true; } catch { viaClipboard = false; }
  }
  window.location.href = obsidianUrl(file, md, { vault: s.vault || undefined, viaClipboard });
}

export function downloadMarkdown(title: string, md: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }));
  a.download = `${noteName(title)}.md`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
