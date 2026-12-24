import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORM } from './assessment.ts';
import { LM, type Pt, type View, VIEW_FIELD, analyze, angleAt } from './posture.ts';

// A person 1000 px tall seen from the front, standing well; the model's left is on the right of the photo.
function front(): Pt[] {
  const p: Pt[] = Array.from({ length: 33 }, () => ({ x: 500, y: 500, v: 0.9 }));
  const set = (i: number, x: number, y: number) => { p[i] = { x, y, v: 0.95 }; };
  set(LM.nose, 500, 100); set(LM.eyeL, 515, 90); set(LM.eyeR, 485, 90); set(LM.earL, 530, 100); set(LM.earR, 470, 100);
  set(LM.shoulderL, 580, 250); set(LM.shoulderR, 420, 250); set(LM.wristL, 600, 520); set(LM.wristR, 400, 520);
  set(LM.hipL, 550, 550); set(LM.hipR, 450, 550); set(LM.kneeL, 548, 775); set(LM.kneeR, 452, 775);
  set(LM.ankleL, 546, 1000); set(LM.ankleR, 454, 1000); set(LM.heelL, 546, 1010); set(LM.heelR, 454, 1010); set(LM.toeL, 556, 1015); set(LM.toeR, 444, 1015);
  return p;
}
const options = (a: ReturnType<typeof analyze>) => a.flags.map((f) => f.option);

test('a good posture from the front gives no findings', () => {
  const a = analyze('front', front());
  assert.deepEqual(a.flags, []);
  assert.equal(a.missing.length, 0);
  assert.equal(a.plumbX, 500);
});

test('a higher shoulder is found, on the right side of the client', () => {
  const p = front(); p[LM.shoulderR] = { ...p[LM.shoulderR], y: 235 };   // on the left of the photo = their right
  const a = analyze('front', p);
  assert.deepEqual(options(a), ['Shoulders at different heights']);
  assert.match(a.flags[0].text, /^Right shoulder/);
  // the same photo from behind: the left of the photo is their left
  assert.match(analyze('back', p).flags[0].text, /^Left shoulder/);
});

test('knees toward the middle are X-legs, outward O-legs', () => {
  const p = front(); p[LM.kneeL] = { ...p[LM.kneeL], x: 515 };
  assert.ok(options(analyze('front', p)).includes('Knees in (X-legs)'));
  const q = front(); q[LM.kneeL] = { ...q[LM.kneeL], x: 585 };
  assert.ok(options(analyze('front', q)).includes('Knees out (O-legs)'));
  assert.ok(options(analyze('ohs_front', p)).includes('Knees move in'));
});

test('weight over one foot and a tilted head', () => {
  const p = front();
  for (const i of [LM.shoulderL, LM.shoulderR]) p[i] = { ...p[i], x: p[i].x + 45 };
  p[LM.earL] = { ...p[LM.earL], y: 88 };
  const o = options(analyze('front', p));
  assert.ok(o.includes('Weight shifted to one side'));
  assert.ok(o.includes('Head tilted to one side'));
});

test('points the model does not see are left out, not guessed', () => {
  const p = front(); p[LM.kneeR] = { ...p[LM.kneeR], v: 0.1 };
  const a = analyze('front', p);
  assert.ok(a.missing.includes('Right knee'));
  assert.ok(!a.measures.some((m) => m.key === 'knee_right'));
});

// From the side, facing right on the photo: toes to the right of the heel.
function sideOn(): Pt[] {
  const p: Pt[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0.1 }));
  const set = (i: number, x: number, y: number) => { p[i] = { x, y, v: 0.95 }; };
  set(LM.nose, 525, 100); set(LM.earL, 500, 100); set(LM.shoulderL, 500, 250); set(LM.hipL, 505, 550);
  set(LM.kneeL, 506, 775); set(LM.ankleL, 500, 1000); set(LM.heelL, 485, 1010); set(LM.toeL, 545, 1010); set(LM.wristL, 505, 520);
  return farSide(p);
}
/** The model still places the points of the far side, close to the near ones and with a low visibility. */
function farSide(p: Pt[]): Pt[] {
  const pairs = [[LM.earL, LM.earR], [LM.shoulderL, LM.shoulderR], [LM.hipL, LM.hipR], [LM.kneeL, LM.kneeR], [LM.ankleL, LM.ankleR], [LM.heelL, LM.heelR], [LM.toeL, LM.toeR], [LM.wristL, LM.wristR]];
  for (const [l, r] of pairs) p[r] = { x: p[l].x + 8, y: p[l].y, v: 0.3 };
  return p;
}

test('from the side: a well-aligned posture, then a head forward and hips pushed forward', () => {
  assert.deepEqual(analyze('side', sideOn()).flags, []);
  const p = sideOn(); p[LM.earL] = { ...p[LM.earL], x: 545 };
  assert.deepEqual(options(analyze('side', p)), ['Head forward']);
  const q = sideOn(); q[LM.hipL] = { ...q[LM.hipL], x: 540 };
  assert.ok(options(analyze('side', q)).includes('Hips pushed forward (sway back)'));
  // facing the other way: the same findings
  const mirror = p.map((x) => ({ ...x, x: 1000 - x.x }));
  assert.deepEqual(options(analyze('side', mirror)), ['Head forward']);
});

test('overhead squat from the side: trunk forward, arms forward, not deep enough', () => {
  const p: Pt[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0.1 }));
  const set = (i: number, x: number, y: number) => { p[i] = { x, y, v: 0.95 }; };
  // a squat with a steep trunk, arms reaching forward and the hip far above the knee
  set(LM.ankleL, 500, 1000); set(LM.kneeL, 600, 820); set(LM.hipL, 420, 650); set(LM.shoulderL, 720, 470);
  set(LM.wristL, 950, 470); set(LM.earL, 760, 400); set(LM.heelL, 480, 1010); set(LM.toeL, 560, 1010);
  const o = options(analyze('ohs_side', farSide(p)));
  assert.ok(o.includes('Trunk leans far forward'), o.join());
  assert.ok(o.includes('Arms fall forward'), o.join());
  assert.ok(o.includes('Not down to chair height'), o.join());
});

test('every finding matches an option of its field in the screening form', () => {
  const fields = new Map(FORM.screening.flatMap((s) => s.fields).map((f) => [f.key, 'options' in f ? f.options : []]));
  const all: [View, string][] = [
    ['front', 'Shoulders at different heights'], ['front', 'One side of the pelvis higher'], ['front', 'Weight shifted to one side'],
    ['front', 'Knees in (X-legs)'], ['front', 'Knees out (O-legs)'], ['front', 'Head tilted to one side'],
    ['back', 'Shoulders at different heights'], ['back', 'One side of the pelvis higher'], ['back', 'Weight shifted to one side'],
    ['back', 'Knees in (X-legs)'], ['back', 'Knees out (O-legs)'], ['back', 'Head tilted to one side'],
    ['side', 'Head forward'], ['side', 'Shoulders rounded forward'], ['side', 'Hips pushed forward (sway back)'], ['side', 'Knees bent or pushed back'],
    ['ohs_front', 'Knees move in'], ['ohs_front', 'Knees move out'], ['ohs_front', 'Weight shifts to one side'],
    ['ohs_side', 'Trunk leans far forward'], ['ohs_side', 'Arms fall forward'], ['ohs_side', 'Not down to chair height'], ['ohs_side', 'Heels come up'],
    ['sls_r', 'Knee moves in (valgus)'], ['sls_r', 'Hip drops or rises'], ['sls_r', 'Trunk leans to the side'],
  ];
  for (const [view, option] of all) assert.ok(fields.get(VIEW_FIELD[view])?.includes(option), `${view}: ${option}`);
});

test('the angle at a joint', () => {
  assert.equal(Math.round(angleAt({ x: 0, y: 0, v: 1 }, { x: 0, y: 10, v: 1 }, { x: 0, y: 20, v: 1 })), 180);
  assert.equal(Math.round(angleAt({ x: 0, y: 0, v: 1 }, { x: 0, y: 10, v: 1 }, { x: 10, y: 10, v: 1 })), 90);
});

test('a photo that does not fit its view is not measured', () => {
  assert.match(analyze('front', sideOn()).wrong ?? '', /from the side/);
  assert.match(analyze('side', front()).wrong ?? '', /from the front/);
  const lying = front().map((p) => ({ ...p, x: p.y, y: p.x }));   // the same body turned on its side
  assert.match(analyze('front', lying).wrong ?? '', /upright/);
  assert.equal(analyze('front', front()).wrong, undefined);
});
