// Makes a clip from a phone small enough to show with an exercise, on the phone itself: only the chosen seconds, at most 960 px, no sound
// and no hidden data such as the place where it was filmed. An iPhone films in a format that many Android phones cannot play; the
// result is an ordinary MP4 that plays everywhere. The clip is played once while it is recorded again, so it takes as long as it lasts.
const TYPES = ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4'];
export const LONGEST = 15;
const recordType = () => (typeof MediaRecorder === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype) ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t)));
export const canShrink = () => !!recordType();

const once = (el: HTMLVideoElement, ok: string) => new Promise<void>((yes, no) => {
  const t = setTimeout(() => no(new Error('timeout')), 20_000), end = (f: () => void) => () => { clearTimeout(t); f(); };
  el.addEventListener(ok, end(yes), { once: true }); el.addEventListener('error', end(() => no(new Error('video'))), { once: true });
});

export async function shrinkVideo(file: File, from: number, to: number, onPart: (part: number) => void): Promise<{ video: Blob; poster: Blob }> {
  const type = recordType(); if (!type) throw new Error('unsupported');
  const v = document.createElement('video'), url = URL.createObjectURL(file);
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  // Safari only decodes a video that is part of the page
  Object.assign(v.style, { position: 'fixed', width: '2px', height: '2px', opacity: '0.01', pointerEvents: 'none', bottom: '0', left: '0' }); document.body.append(v);
  let raf = 0, stream: MediaStream | null = null;
  try {
    const ready = once(v, 'loadeddata'); v.src = url; v.load(); await ready;
    const scale = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)), even = (n: number) => Math.max(2, Math.round(n * scale / 2) * 2);
    const c = document.createElement('canvas'); c.width = even(v.videoWidth); c.height = even(v.videoHeight);
    const g = c.getContext('2d', { alpha: false }); if (!g) throw new Error('canvas');
    if (from > 0) { const there = once(v, 'seeked'); v.currentTime = from; await there; }
    const draw = () => g.drawImage(v, 0, 0, c.width, c.height); draw();
    const end = Math.min(to, from + LONGEST, v.duration || to), half = (from + end) / 2;
    stream = c.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 1_800_000 }), parts: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    const stopped = new Promise<void>((yes, no) => { rec.onstop = () => yes(); rec.onerror = () => no(new Error('record')); });
    let poster: Promise<Blob | null> | null = null; const still = () => { poster ??= new Promise((yes) => c.toBlob(yes, 'image/jpeg', 0.82)); };
    rec.start(500); await v.play();
    await new Promise<void>((yes, no) => {
      let last = v.currentTime, since = performance.now();
      const step = () => {
        draw();
        if (v.currentTime >= half) still();   // the picture before it plays: halfway, usually the lowest point
        onPart(Math.min(1, (v.currentTime - from) / Math.max(0.1, end - from)));
        if (v.ended || v.currentTime >= end) return yes();
        if (v.currentTime !== last) { last = v.currentTime; since = performance.now(); } else if (performance.now() - since > 8000) return no(new Error('stuck'));
        raf = requestAnimationFrame(step);
      };
      step();
    });
    v.pause(); still(); rec.stop(); await stopped;
    const image = await poster!, video = new Blob(parts, { type: 'video/mp4' });
    if (!image || video.size < 1000) throw new Error('empty');
    return { video, poster: image };
  } finally { cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); v.remove(); URL.revokeObjectURL(url); }
}
