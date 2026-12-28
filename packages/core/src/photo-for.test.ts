import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type PhotoInput, photoFor } from './photo-for.ts';

test('every workout gets the photo of its sport', () => {
  const is = (w: PhotoInput, want: string) => assert.equal(photoFor(w), want, `${w.title} ${w.goal ?? ''}`);
  is({ title: 'Lange duurloop (LSD): 16 km', kind: 'run' }, 'running'); is({ title: 'Herstelloop: 30 min', kind: 'run' }, 'running'); is({ title: 'Heuvels: 8× 60 s', kind: 'run' }, 'running');
  is({ title: 'Zwemmen: uithouding 1800 m', kind: 'other', goal: 'triathlon' }, 'swimming'); is({ title: '2000 m duur', kind: 'other', goal: 'swimming' }, 'swimming'); is({ title: 'Droogtraining', kind: 'strength', goal: 'swimming' }, 'all-programs');
  is({ title: 'Intervallen 4× 4 min', kind: 'conditioning', goal: 'triathlon' }, 'cycling'); is({ title: 'Fiets 60 min + meteen lopen 15 min', kind: 'hybrid', goal: 'triathlon' }, 'cycling'); is({ title: 'Tempoloop 20 min', kind: 'run', goal: 'triathlon' }, 'running');
  is({ title: 'Kracht + stabiliteit', kind: 'strength', goal: 'running' }, 'all-programs'); is({ title: 'Boksen A: bokszak', kind: 'conditioning' }, 'boxing'); is({ title: 'Kracht A', kind: 'strength', goal: 'boxing' }, 'all-programs');
  is({ title: 'Compromised running', kind: 'hybrid', goal: 'hyrox' }, 'hyrox'); is({ title: 'Engine', kind: 'hybrid', goal: 'hyrox' }, 'hyrox'); is({ title: 'Kracht bovenlichaam + carries', kind: 'strength', goal: 'hyrox' }, 'muscle');
  is({ title: 'Bovenlichaam A', kind: 'strength' }, 'muscle'); is({ title: 'Onderlichaam B', kind: 'strength' }, 'strength'); is({ title: 'Full body B', kind: 'strength' }, 'team-floor');
  is({ title: 'Stretching benen en heupen', kind: 'mobility' }, 'flexibility'); is({ title: 'Core A', kind: 'strength' }, 'core'); is({ title: 'Versnelling', kind: 'conditioning' }, 'speed'); is({ title: 'Houding A', kind: 'strength', goal: 'posture' }, 'coach-talk');
  is({ title: 'Personal training', kind: 'strength', format: 'pt' }, 'personal'); is({ title: 'Duotraining', kind: 'strength', format: 'duo' }, 'duo-box'); is({ title: 'Les', format: 'spinning' }, 'spinning'); is({ title: 'Intake', purpose: 'intake' }, 'coach-talk');
});
