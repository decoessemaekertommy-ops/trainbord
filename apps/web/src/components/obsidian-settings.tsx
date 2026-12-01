'use client';
import { useState } from 'react';
import { obsidianSettings, saveObsidianSettings } from '@/lib/obsidian';

/** Which Obsidian vault and folder notes go to. Stored in this browser. */
export function ObsidianSettings() {
  const [s, setS] = useState<{ vault: string; folder: string } | null>(() => (typeof window === 'undefined' ? null : obsidianSettings()));
  const [saved, setSaved] = useState(false);
  if (!s) return null;
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); saveObsidianSettings(s); setSaved(true); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold">Vault name</span>
          <input className="field mt-1" value={s.vault} onChange={(e) => { setS({ ...s, vault: e.target.value }); setSaved(false); }} placeholder="Empty = the vault you used last" maxLength={100} />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Folder in the vault</span>
          <input className="field mt-1" value={s.folder} onChange={(e) => { setS({ ...s, folder: e.target.value }); setSaved(false); }} placeholder="Trainbord" maxLength={100} />
        </label>
      </div>
      <p className="text-sm text-muted">Notes go to {s.folder || 'Trainbord'}/Workouts, /Programs and /Athletes. A note with the same name is replaced, so sending again updates it. Works on devices where Obsidian is installed.</p>
      <div className="flex items-center gap-3"><button className="btn btn-primary">Save</button>{saved && <span role="status" className="text-sm">Saved on this device.</span>}</div>
    </form>
  );
}
