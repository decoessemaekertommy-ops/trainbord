'use client';
// Finds the body points on a photo with MediaPipe Pose, in the browser: the photo is not sent anywhere for this.
// The engine (WebAssembly, ~14 MB) comes from this site, the model (~9 MB) from Google's model storage; both are
// loaded only when a coach asks for an analysis, and the browser keeps them for the next time.
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Pt } from '@trainbord/core/posture';

const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
const MODEL = process.env.NEXT_PUBLIC_POSE_MODEL || 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';

let ready: Promise<PoseLandmarker> | null = null;

function landmarker(): Promise<PoseLandmarker> {
  ready ??= (async () => {
    const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
    const files = await FilesetResolver.forVisionTasks(`${base}/mediapipe`);
    const make = (delegate: 'GPU' | 'CPU') => PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'IMAGE', numPoses: 1,
    });
    try { return await make('GPU'); } catch { return make('CPU'); }   // no WebGL: slower, same result
  })();
  ready.catch(() => { ready = null; });   // try again next time
  return ready;
}

export type Found = { points: Pt[]; width: number; height: number };

/** The body points on the photo at `url`, in pixels of the photo; null when no person is found. */
export async function findPose(url: string): Promise<Found | null> {
  const blob = await (await fetch(url)).blob();
  const img = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  try {
    const res = (await landmarker()).detect(img);
    const lm = res.landmarks[0];
    if (!lm?.length) return null;
    return { width: img.width, height: img.height, points: lm.map((p) => ({ x: p.x * img.width, y: p.y * img.height, v: p.visibility ?? 1 })) };
  } finally { img.close(); }
}
