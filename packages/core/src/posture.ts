// Measurements on a screening photo from the 33 body points that MediaPipe Pose finds (the browser does the finding).
// Everything here is 2D, in the plane of the photo: an estimate that helps the coach look, never a diagnosis.
// Sides are worked out from where a point is on the photo and the view (front: the client's right is on the left of
// the photo), not from the model's left/right labels, which it can swap when it sees someone from behind.

export type Pt = { x: number; y: number; v: number };   // pixels, v = visibility 0..1
export type Measure = { key: string; label: string; value: number; unit: '°' | '%'; note?: string };
/** A finding that matches an option of the screening form, so the coach can tick it with one click. */
export type Flag = { field: string; option: string; text: string; v?: number };   // text: English, {v} = the number
export type Analysis = { measures: Measure[]; flags: Flag[]; plumbX: number | null; missing: string[]; wrong?: string };

/** MediaPipe Pose landmark numbers. */
export const LM = {
  nose: 0, eyeL: 2, eyeR: 5, earL: 7, earR: 8, shoulderL: 11, shoulderR: 12, elbowL: 13, elbowR: 14, wristL: 15, wristR: 16,
  hipL: 23, hipR: 24, kneeL: 25, kneeR: 26, ankleL: 27, ankleR: 28, heelL: 29, heelR: 30, toeL: 31, toeR: 32,
} as const;

/** Lines to draw the skeleton. */
export const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32], [7, 11], [8, 12],
];

/** Thresholds, as shares of body height or degrees. Chosen on the safe side: the coach confirms what they see. */
export const LIMITS = { tilt: 3, headTilt: 4, shift: 3, knee: 5, kneeSquat: 6, headForward: 3, sway: 2.5, shoulderForward: 4, hyper: 1.5, bent: 170, trunk: 15, arms: 20, thigh: 35, heel: 2, pelvisDrop: 5, lean: 8 };

const OK = 0.5;
const seen = (...p: Pt[]) => p.every((x) => x && x.v >= OK);
const r1 = (n: number) => Math.round(n * 10) / 10;
const deg = (rad: number) => (rad * 180) / Math.PI;
/** Angle of a line against the horizontal, 0..90°. */
const tilt = (a: Pt, b: Pt) => deg(Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x) || 1e-9));
/** Angle of the line from a to b against the vertical, 0..180°. */
const fromVertical = (a: Pt, b: Pt) => deg(Math.atan2(Math.abs(b.x - a.x), a.y - b.y));
/** Angle at b in the corner a-b-c, 0..180°. */
export function angleAt(a: Pt, b: Pt, c: Pt): number {
  const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y];
  const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1);
  return deg(Math.acos(Math.max(-1, Math.min(1, cos))));
}
const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });
/** How far x is beside the line from a to b, at the height of p (pixels, + to the right on the photo). */
function besideLine(p: Pt, a: Pt, b: Pt): number {
  const t = (p.y - a.y) / (b.y - a.y || 1e-9);
  return p.x - (a.x + (b.x - a.x) * t);
}

export type View = 'back' | 'front' | 'side' | 'ohs_front' | 'ohs_side' | 'ohs_back' | 'sls_r' | 'sls_l';
/** The screening field each view's findings go to. */
export const VIEW_FIELD: Record<View, string> = { back: 'post_back', front: 'post_front', side: 'post_side', ohs_front: 'ohs', ohs_side: 'ohs', ohs_back: 'ohs', sls_r: 'sls_r', sls_l: 'sls_l' };
const SEEN_FROM_FRONT = new Set<View>(['front', 'ohs_front', 'sls_r', 'sls_l']);

/** Left and right of the client for two points, from where they are on the photo. */
function sides(a: Pt, b: Pt, view: View): { right: Pt; left: Pt } {
  const [onLeft, onRight] = a.x <= b.x ? [a, b] : [b, a];
  return SEEN_FROM_FRONT.has(view) ? { right: onLeft, left: onRight } : { right: onRight, left: onLeft };
}

/** Why a photo does not fit its view, or null: then nothing is measured, rather than measuring nonsense. */
export function wrongPhoto(view: View, lm: Pt[]): string | null {
  const P = (i: number) => lm[i];
  const sideView = view === 'side' || view === 'ohs_side';
  // from the side one shoulder and hip are hidden: use the best seen of each
  const best = (a: number, b: number) => ((P(a)?.v ?? 0) >= (P(b)?.v ?? 0) ? P(a) : P(b));
  const sh = sideView ? best(LM.shoulderL, LM.shoulderR) : mid(P(LM.shoulderL), P(LM.shoulderR));
  const hp = sideView ? best(LM.hipL, LM.hipR) : mid(P(LM.hipL), P(LM.hipR));
  const an = !sideView && seen(P(LM.ankleL), P(LM.ankleR)) ? mid(P(LM.ankleL), P(LM.ankleR)) : best(LM.ankleL, LM.ankleR);
  // from the front or behind both shoulders show; only one clearly means the client stands sideways
  if (!sideView && seen(best(LM.shoulderL, LM.shoulderR)) && !seen(P(LM.shoulderL), P(LM.shoulderR))) return 'This looks like a photo from the side, not from the front or the back.';
  if (!seen(sh, hp)) return 'Shoulders and hips are not clear on the photo.';
  // standing (not for the squats): the line from the feet to the shoulders is about vertical
  if (!view.startsWith('ohs') && (!seen(an) || an.y <= hp.y || fromVertical(an, sh) > 25)) return 'The client does not seem to stand upright on this photo.';
  // shoulder width against the trunk: about half of it or more from the front, small from the side
  const trunk = Math.hypot(sh.x - hp.x, sh.y - hp.y) || 1;
  const width = Math.abs(P(LM.shoulderL).x - P(LM.shoulderR).x) / trunk;
  if (sideView) return width > 0.5 ? 'This looks like a photo from the front or the back, not from the side.' : null;
  return width < 0.25 ? 'This looks like a photo from the side, not from the front or the back.' : null;
}

export function analyze(view: View, lm: Pt[]): Analysis {
  const wrong = wrongPhoto(view, lm);
  if (wrong) return { measures: [], flags: [], plumbX: null, missing: [], wrong };
  if (view === 'side' || view === 'ohs_side') return side(view, lm);
  return frontBack(view, lm);
}

function frontBack(view: View, lm: Pt[]): Analysis {
  const m: Measure[] = [], f: Flag[] = [], missing: string[] = [];
  const field = VIEW_FIELD[view];
  const P = (i: number) => lm[i];
  const squat = view.startsWith('ohs'), single = view.startsWith('sls');
  const ankles = [P(LM.ankleL), P(LM.ankleR)];
  const top = seen(P(LM.nose)) ? P(LM.nose) : mid(P(LM.earL), P(LM.earR));
  const footMid = mid(ankles[0], ankles[1]);
  const H = Math.abs(footMid.y - top.y) || 1;
  const pct = (px: number) => (px / H) * 100;
  let plumbX: number | null = seen(...ankles) ? footMid.x : null;

  // shoulders and pelvis level
  for (const [key, a, b, label, option] of [
    ['shoulders', P(LM.shoulderL), P(LM.shoulderR), 'Shoulder height difference', 'Shoulders at different heights'],
    ['pelvis', P(LM.hipL), P(LM.hipR), 'Pelvis height difference', 'One side of the pelvis higher'],
  ] as const) {
    if (!seen(a, b)) { missing.push(label); continue; }
    const t = tilt(a, b);
    const s = sides(a, b, view);
    const higher = s.right.y < s.left.y ? 'right' : 'left';
    m.push({ key, label, value: r1(t), unit: '°', note: t >= 1 ? `${higher === 'right' ? 'Right' : 'Left'} higher` : undefined });
    if (single && key === 'pelvis' && t >= LIMITS.pelvisDrop) f.push({ field, option: 'Hip drops or rises', text: 'Pelvis {v}° out of level', v: r1(t) });
    if (!squat && !single && t >= LIMITS.tilt) f.push({ field, option, text: `${higher === 'right' ? 'Right' : 'Left'} ${key === 'shoulders' ? 'shoulder' : 'side of the pelvis'} {v}° higher`, v: r1(t) });
  }

  // weight over one foot (not on one leg: there it belongs over the standing foot)
  const sh = [P(LM.shoulderL), P(LM.shoulderR)];
  if (!single && seen(...sh, ...ankles)) {
    const top2 = squat ? mid(P(LM.hipL), P(LM.hipR)) : mid(sh[0], sh[1]);
    const d = top2.x - footMid.x;
    const towardRight = SEEN_FROM_FRONT.has(view) ? d < 0 : d > 0;
    const v = Math.abs(pct(d));
    m.push({ key: 'shift', label: squat ? 'Hips beside the middle of the feet' : 'Shoulders beside the middle of the feet', value: r1(v), unit: '%', note: v >= 1 ? (towardRight ? 'Toward the right' : 'Toward the left') : undefined });
    if (v >= LIMITS.shift) f.push({ field, option: squat ? 'Weight shifts to one side' : 'Weight shifted to one side', text: `Weight {v}% of body height toward the ${towardRight ? 'right' : 'left'}`, v: r1(v) });
  } else if (!single) missing.push('Weight over the feet');

  // knees: beside the line from hip to ankle, toward the middle of the body (X) or outward (O)
  const legs: { name: 'right' | 'left'; hip: Pt; knee: Pt; ankle: Pt }[] = [];
  {
    const hips = sides(P(LM.hipL), P(LM.hipR), view), knees = sides(P(LM.kneeL), P(LM.kneeR), view), an = sides(ankles[0], ankles[1], view);
    legs.push({ name: 'right', hip: hips.right, knee: knees.right, ankle: an.right }, { name: 'left', hip: hips.left, knee: knees.left, ankle: an.left });
  }
  const midX = seen(P(LM.hipL), P(LM.hipR)) ? mid(P(LM.hipL), P(LM.hipR)).x : footMid.x;
  // on one leg only the standing leg: the foot that is lowest on the photo
  const standing = single ? (P(LM.ankleL).y > P(LM.ankleR).y ? P(LM.ankleL) : P(LM.ankleR)) : null;
  const limit = squat || single ? LIMITS.kneeSquat : LIMITS.knee;
  const kneeNotes: string[] = [];
  for (const leg of legs) {
    if (standing && leg.ankle !== standing) continue;
    if (!seen(leg.hip, leg.knee, leg.ankle)) { missing.push(leg.name === 'right' ? 'Right knee' : 'Left knee'); continue; }
    const L = Math.hypot(leg.ankle.x - leg.hip.x, leg.ankle.y - leg.hip.y) || 1;
    const d = besideLine(leg.knee, leg.hip, leg.ankle);
    const inward = Math.sign(midX - leg.hip.x) === Math.sign(d);
    const v = (Math.abs(d) / L) * 100;
    m.push({ key: `knee_${leg.name}`, label: leg.name === 'right' ? 'Right knee beside the hip–ankle line' : 'Left knee beside the hip–ankle line', value: r1(v), unit: '%', note: v >= 1 ? (inward ? 'Inward' : 'Outward') : undefined });
    if (v >= limit) kneeNotes.push(`${leg.name}:${inward ? 'in' : 'out'}:${r1(v)}`);
  }
  for (const dir of ['in', 'out'] as const) {
    const hits = kneeNotes.filter((k) => k.split(':')[1] === dir);
    if (!hits.length) continue;
    const who = hits.length === 2 ? 'Both knees' : `${hits[0].startsWith('right') ? 'Right' : 'Left'} knee`;
    const option = single ? (dir === 'in' ? 'Knee moves in (valgus)' : null)
      : squat ? (dir === 'in' ? 'Knees move in' : 'Knees move out')
      : dir === 'in' ? 'Knees in (X-legs)' : 'Knees out (O-legs)';
    if (option) f.push({ field, option, text: `${who} ${dir === 'in' ? 'toward the middle' : 'outward'}` });
  }

  // head to one side: ears from behind, eyes from the front
  const pair = seen(P(LM.earL), P(LM.earR)) ? [P(LM.earL), P(LM.earR)] : seen(P(LM.eyeL), P(LM.eyeR)) ? [P(LM.eyeL), P(LM.eyeR)] : null;
  if (pair && !squat && !single) {
    const t = tilt(pair[0], pair[1]);
    m.push({ key: 'head', label: 'Head tilted to the side', value: r1(t), unit: '°' });
    if (t >= LIMITS.headTilt) f.push({ field, option: 'Head tilted to one side', text: 'Head {v}° to the side', v: r1(t) });
  }

  // on one leg: the trunk leaning to the side
  if (single && seen(P(LM.hipL), P(LM.hipR), ...sh)) {
    const t = fromVertical(mid(P(LM.hipL), P(LM.hipR)), mid(sh[0], sh[1]));
    m.push({ key: 'lean', label: 'Trunk leaning to the side', value: r1(t), unit: '°' });
    if (t >= LIMITS.lean) f.push({ field, option: 'Trunk leans to the side', text: 'Trunk {v}° to the side', v: r1(t) });
    plumbX = standing?.x ?? plumbX;
  }
  return { measures: m, flags: f, plumbX, missing };
}

function side(view: View, lm: Pt[]): Analysis {
  const m: Measure[] = [], f: Flag[] = [], missing: string[] = [];
  const field = VIEW_FIELD[view];
  const P = (i: number) => lm[i];
  // the side turned to the camera is the one the model sees best
  const score = (ids: number[]) => ids.reduce((a, i) => a + (P(i)?.v ?? 0), 0);
  const left = score([LM.earL, LM.shoulderL, LM.hipL, LM.kneeL, LM.ankleL]) >= score([LM.earR, LM.shoulderR, LM.hipR, LM.kneeR, LM.ankleR]);
  const ear = P(left ? LM.earL : LM.earR), shoulder = P(left ? LM.shoulderL : LM.shoulderR), hip = P(left ? LM.hipL : LM.hipR),
    knee = P(left ? LM.kneeL : LM.kneeR), ankle = P(left ? LM.ankleL : LM.ankleR), heel = P(left ? LM.heelL : LM.heelR),
    toe = P(left ? LM.toeL : LM.toeR), wrist = P(left ? LM.wristL : LM.wristR);
  if (!seen(shoulder, hip, knee, ankle)) return { measures: [], flags: [], plumbX: null, missing: ['The body from the side'] };
  // which way the client faces: the toes point forward; else the nose is in front of the ear
  let face = seen(heel, toe) && Math.abs(toe.x - heel.x) > 4 ? Math.sign(toe.x - heel.x) : seen(P(LM.nose), ear) ? Math.sign(P(LM.nose).x - ear.x) : 0;
  if (!face) face = 1;
  const H = Math.abs(ankle.y - (seen(ear) ? ear.y : shoulder.y)) || 1;
  const fwd = (p: Pt, ref: Pt) => (((p.x - ref.x) * face) / H) * 100;   // + = in front of ref, in % of body height

  if (view === 'side') {
    // the plumb line through the ankle: where each checkpoint is against it
    for (const [key, p, label] of [['ear', ear, 'Ear'], ['shoulder', shoulder, 'Shoulder'], ['hip', hip, 'Hip'], ['knee', knee, 'Knee']] as const) {
      if (!seen(p)) { missing.push(label); continue; }
      const v = fwd(p, ankle);
      m.push({ key: `plumb_${key}`, label: `${label} against the plumb line`, value: r1(v), unit: '%', note: Math.abs(v) >= 1 ? (v > 0 ? 'In front of the line' : 'Behind the line') : 'On the line' });
    }
    if (seen(ear)) {
      const v = fwd(ear, shoulder);
      m.push({ key: 'head_forward', label: 'Ear in front of the shoulder', value: r1(v), unit: '%' });
      if (v >= LIMITS.headForward) f.push({ field, option: 'Head forward', text: 'Ear {v}% of body height in front of the shoulder', v: r1(v) });
    }
    const s = fwd(shoulder, hip);
    if (s >= LIMITS.shoulderForward) f.push({ field, option: 'Shoulders rounded forward', text: 'Shoulder {v}% of body height in front of the hip', v: r1(s) });
    const sway = (besideLine(hip, ankle, shoulder) * face / H) * 100;
    m.push({ key: 'sway', label: 'Hip in front of the ankle–shoulder line', value: r1(sway), unit: '%' });
    if (sway >= LIMITS.sway) f.push({ field, option: 'Hips pushed forward (sway back)', text: 'Hip {v}% of body height in front of the line from ankle to shoulder', v: r1(sway) });
    const k = angleAt(hip, knee, ankle);
    const behind = (besideLine(knee, hip, ankle) * face / H) * 100;
    m.push({ key: 'knee_angle', label: 'Knee angle', value: r1(k), unit: '°', note: behind <= -LIMITS.hyper ? 'Pushed back' : k < LIMITS.bent ? 'Bent' : undefined });
    if (behind <= -LIMITS.hyper || (k < LIMITS.bent && behind > 0)) f.push({ field, option: 'Knees bent or pushed back', text: behind <= -LIMITS.hyper ? 'Knee pushed back (hyperextension)' : 'Knee bent ({v}°)', v: r1(k) });
    return { measures: m, flags: f, plumbX: ankle.x, missing };
  }

  // overhead squat from the side, at the lowest point
  const trunk = fromVertical(hip, shoulder), tibia = fromVertical(ankle, knee);
  m.push({ key: 'trunk', label: 'Trunk forward lean', value: r1(trunk), unit: '°' }, { key: 'tibia', label: 'Shin forward lean', value: r1(tibia), unit: '°' });
  if (trunk - tibia >= LIMITS.trunk) f.push({ field, option: 'Trunk leans far forward', text: 'Trunk {v}° more forward than the shin', v: r1(trunk - tibia) });
  if (seen(wrist)) {
    // arms in line with the trunk: the angle between hip→shoulder and shoulder→wrist, forward counted
    const t = Math.atan2(shoulder.x - hip.x, hip.y - shoulder.y), a = Math.atan2(wrist.x - shoulder.x, shoulder.y - wrist.y);
    const v = deg(a - t) * face;
    m.push({ key: 'arms', label: 'Arms in front of the trunk line', value: r1(v), unit: '°' });
    if (v >= LIMITS.arms) f.push({ field, option: 'Arms fall forward', text: 'Arms {v}° in front of the trunk line', v: r1(v) });
  } else missing.push('Arms');
  const thigh = tilt(hip, knee) * (hip.y < knee.y ? 1 : -1);
  m.push({ key: 'thigh', label: 'Thigh above horizontal', value: r1(Math.max(0, thigh)), unit: '°' });
  if (thigh >= LIMITS.thigh) f.push({ field, option: 'Not down to chair height', text: 'Thigh still {v}° above horizontal', v: r1(thigh) });
  if (seen(heel, toe)) {
    const v = ((toe.y - heel.y) / H) * 100;
    if (v >= LIMITS.heel) f.push({ field, option: 'Heels come up', text: 'Heel higher than the toes' });
  }
  return { measures: m, flags: f, plumbX: ankle.x, missing };
}
