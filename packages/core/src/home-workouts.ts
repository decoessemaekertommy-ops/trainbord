// Ready-made workouts an athlete can start on their own at home, without a coach.
// Bodyweight only (a chair or wall at most), so anyone can do them in a living room.

import type { Target } from './workout.ts';

export type HomeExercise = { name: string; target: Target; notes?: string };
export type HomeWorkout = {
  id: string; title: string; kind: 'strength' | 'conditioning' | 'mobility';
  minutes: number; level: 'Beginner' | 'Intermediate' | 'All levels';
  focus: string; needs: string; about: string; exercises: HomeExercise[];
};

const warm = (min = 5): HomeExercise => ({ name: `Opwarming ${min} min`, target: { duration_s: min * 60 },
  notes: 'Ter plaatse marcheren, armcirkels, heupcirkels en 10 rustige squats.' });
const cool = (min = 5): HomeExercise => ({ name: `Cooldown ${min} min`, target: { duration_s: min * 60 },
  notes: 'Rustig ademen en de gewerkte spieren stretchen, 30 s per stretch.' });
const CIRCUIT = 'Circuit: werk de tijd, rust kort, dan de volgende oefening. Na de laatste oefening 1 min rust en een nieuwe ronde.';

/** The very first training: ten easy minutes, straight after signing up. Calm basic movements, two sets, far from the limit. */
export const INTRO: HomeWorkout = {
  id: 'intro', title: 'Your first 10 minutes', kind: 'strength', minutes: 10, level: 'Beginner',
  focus: 'Whole body', needs: 'No equipment', about: '',
  exercises: [
    { name: 'Opwarming 2 min', target: { duration_s: 120 }, notes: 'March on the spot and swing your arms. It should feel easy.' },
    { name: 'Squat met lichaamsgewicht', target: { sets: 2, reps_min: 8, reps_max: 8, rest_s: 30 }, notes: 'Sit back as if there is a chair behind you. Only as deep as feels good.' },
    { name: 'Incline push-ups', target: { sets: 2, reps_min: 6, reps_max: 6, rest_s: 30 }, notes: 'Hands on a wall or a sturdy table. The more upright you stand, the easier it is.' },
    { name: 'Glute bridge', target: { sets: 2, reps_min: 10, reps_max: 10, rest_s: 30 }, notes: 'On your back, feet flat. Lift your hips and squeeze your glutes at the top.' },
  ],
};

export const HOME_WORKOUTS: HomeWorkout[] = [
  {
    id: 'home-fullbody-start', title: 'Full body for beginners', kind: 'strength', minutes: 25, level: 'Beginner',
    focus: 'Whole body', needs: 'No equipment', about: 'Rustige start: de basisbewegingen leren zonder materiaal.',
    exercises: [
      warm(),
      { name: 'Squats', target: { sets: 3, reps_min: 10, reps_max: 12, rest_s: 60 }, notes: 'Zitten alsof je op een stoel gaat zitten, borst omhoog.' },
      { name: 'Push-ups op de knieën', target: { sets: 3, reps_min: 6, reps_max: 10, rest_s: 60 }, notes: 'Lichaam recht van knieën tot hoofd.' },
      { name: 'Glute bridge', target: { sets: 3, reps_min: 12, reps_max: 15, rest_s: 45 }, notes: 'Billen aanspannen bovenaan, 1 s vasthouden.' },
      { name: 'Superman', target: { sets: 3, reps_min: 10, reps_max: 10, rest_s: 45 }, notes: 'Armen en benen tegelijk los van de grond, 2 s vasthouden.' },
      { name: 'Plank 20 s', target: { sets: 3, duration_s: 20, rest_s: 40 }, notes: 'Op de onderarmen, buik en billen aanspannen.' },
      cool(),
    ],
  },
  {
    id: 'home-fullbody-circuit', title: 'Full body circuit', kind: 'conditioning', minutes: 30, level: 'Intermediate',
    focus: 'Whole body, conditioning', needs: 'No equipment', about: 'Vier rondes van vijf oefeningen: kracht en conditie in één.',
    exercises: [
      warm(),
      { name: 'Squat jumps 40 s', target: { sets: 4, duration_s: 40, rest_s: 20 }, notes: CIRCUIT + ' Zacht landen. Te zwaar of te luid? Gewone squats.' },
      { name: 'Push-ups 40 s', target: { sets: 4, duration_s: 40, rest_s: 20 }, notes: 'Zoveel mogelijk met goede techniek, op de knieën mag.' },
      { name: 'Reverse lunges 40 s', target: { sets: 4, duration_s: 40, rest_s: 20 }, notes: 'Afwisselend links en rechts naar achter stappen.' },
      { name: 'Mountain climbers 40 s', target: { sets: 4, duration_s: 40, rest_s: 20 }, notes: 'Heupen laag, knieën snel naar de borst.' },
      { name: 'Plank shoulder taps 40 s', target: { sets: 4, duration_s: 40, rest_s: 60 }, notes: 'Heupen stil houden, voeten wat breder.' },
      cool(),
    ],
  },
  {
    id: 'home-legs', title: 'Legs and glutes', kind: 'strength', minutes: 30, level: 'Intermediate',
    focus: 'Legs, glutes', needs: 'A chair', about: 'Sterke benen en billen met alleen een stoel.',
    exercises: [
      warm(),
      { name: 'Bulgarian split squat met stoel', target: { sets: 3, reps_min: 8, reps_max: 12, rest_s: 60 }, notes: '8 tot 12 per been, achterste voet op de stoel.' },
      { name: 'Glute bridge op één been', target: { sets: 3, reps_min: 8, reps_max: 12, rest_s: 45 }, notes: 'Per been. Bekken blijft recht.' },
      { name: 'Wall sit 40 s', target: { sets: 3, duration_s: 40, rest_s: 45 }, notes: 'Rug tegen de muur, knieën op 90 graden.' },
      { name: 'Reverse lunges', target: { sets: 3, reps_min: 10, reps_max: 10, rest_s: 45 }, notes: '10 per been.' },
      { name: 'Calf raises', target: { sets: 3, reps_min: 15, reps_max: 20, rest_s: 30 }, notes: 'Op de rand van een trede, traag zakken.' },
      { name: 'Side-lying leg raises', target: { sets: 2, reps_min: 15, reps_max: 15, rest_s: 30 }, notes: '15 per kant, tenen naar voren.' },
      cool(),
    ],
  },
  {
    id: 'home-upper', title: 'Upper body', kind: 'strength', minutes: 30, level: 'Intermediate',
    focus: 'Chest, shoulders, arms, back', needs: 'A chair', about: 'Duwen, steunen en de rug versterken zonder gewichten.',
    exercises: [
      warm(),
      { name: 'Push-ups', target: { sets: 4, reps_min: 8, reps_max: 12, rest_s: 60 }, notes: 'Handen onder de schouders, ellebogen op 45 graden.' },
      { name: 'Pike push-ups', target: { sets: 3, reps_min: 6, reps_max: 10, rest_s: 60 }, notes: 'Heupen hoog, hoofd zakt tussen de handen: werkt de schouders.' },
      { name: 'Triceps dips op een stoel', target: { sets: 3, reps_min: 8, reps_max: 12, rest_s: 45 }, notes: 'Stoel tegen de muur, schouders laag.' },
      { name: 'Superman pulls', target: { sets: 3, reps_min: 12, reps_max: 12, rest_s: 45 }, notes: 'Op de buik, armen trekken alsof je een stang naar je borst trekt.' },
      { name: 'Plank shoulder taps', target: { sets: 3, reps_min: 16, reps_max: 20, rest_s: 45 }, notes: 'Heupen stil houden.' },
      cool(),
    ],
  },
  {
    id: 'home-core', title: 'Core in 15 minutes', kind: 'strength', minutes: 15, level: 'All levels',
    focus: 'Core', needs: 'A mat', about: 'Een sterke romp in een kwartier.',
    exercises: [
      { name: 'Dead bug', target: { sets: 3, reps_min: 10, reps_max: 10, rest_s: 30 }, notes: '10 per kant, onderrug blijft op de grond.' },
      { name: 'Plank 30 s', target: { sets: 3, duration_s: 30, rest_s: 30 }, notes: 'Lichaam in één lijn.' },
      { name: 'Side plank 20 s', target: { sets: 3, duration_s: 20, rest_s: 30 }, notes: 'Per kant. Op de knieën mag.' },
      { name: 'Bird dog', target: { sets: 3, reps_min: 8, reps_max: 8, rest_s: 30 }, notes: '8 per kant, 3 s vasthouden.' },
      { name: 'Reverse crunch', target: { sets: 3, reps_min: 10, reps_max: 12, rest_s: 30 }, notes: 'Bekken omhoog krullen, rustig zakken.' },
      { name: 'Hollow hold 15 s', target: { sets: 3, duration_s: 15, rest_s: 30 }, notes: 'Te zwaar? Knieën gebogen.' },
    ],
  },
  {
    id: 'home-hiit', title: 'HIIT tabata', kind: 'conditioning', minutes: 25, level: 'Intermediate',
    focus: 'Conditioning', needs: 'No equipment', about: 'Vier tabata-blokken van 4 minuten: 20 s alles geven, 10 s rust.',
    exercises: [
      warm(),
      { name: 'Jumping jacks 20 s', target: { sets: 8, duration_s: 20, rest_s: 10 }, notes: 'Tabata: 8 keer 20 s werken, 10 s rust. Daarna 1 min rust.' },
      { name: 'Burpees 20 s', target: { sets: 8, duration_s: 20, rest_s: 10 }, notes: 'Zonder sprong mag: uitstappen in plank en terug.' },
      { name: 'High knees 20 s', target: { sets: 8, duration_s: 20, rest_s: 10 }, notes: 'Knieën tot heuphoogte, armen mee.' },
      { name: 'Squat jumps 20 s', target: { sets: 8, duration_s: 20, rest_s: 10 }, notes: 'Zacht landen. Of gewone squats in een hoog tempo.' },
      cool(3),
    ],
  },
  {
    id: 'home-quiet', title: 'Quiet workout (no jumps)', kind: 'strength', minutes: 30, level: 'All levels',
    focus: 'Whole body', needs: 'No equipment', about: 'Zonder springen of lawaai: ideaal in een appartement of laat op de avond.',
    exercises: [
      warm(),
      { name: 'Tempo squats', target: { sets: 3, reps_min: 12, reps_max: 15, rest_s: 45 }, notes: '3 s zakken, 1 s pauze, rustig omhoog.' },
      { name: 'Reverse lunges', target: { sets: 3, reps_min: 8, reps_max: 10, rest_s: 45 }, notes: 'Per been.' },
      { name: 'Push-ups', target: { sets: 3, reps_min: 6, reps_max: 12, rest_s: 45 }, notes: 'Op de knieën mag.' },
      { name: 'Glute bridge', target: { sets: 3, reps_min: 15, reps_max: 15, rest_s: 45 } },
      { name: 'Bird dog', target: { sets: 3, reps_min: 8, reps_max: 8, rest_s: 30 }, notes: '8 per kant.' },
      { name: 'Plank 30 s', target: { sets: 3, duration_s: 30, rest_s: 30 } },
      cool(),
    ],
  },
  {
    id: 'home-mobility', title: 'Mobility and stretching', kind: 'mobility', minutes: 12, level: 'All levels',
    focus: 'Hips, back, shoulders', needs: 'A mat', about: 'Rustig losmaken: goed na lang zitten of op een rustdag.',
    exercises: [
      { name: 'Cat-camel', target: { sets: 1, reps_min: 10, reps_max: 10 }, notes: 'Rustig, binnen een pijnvrij bereik.' },
      { name: "World's greatest stretch", target: { sets: 2, reps_min: 5, reps_max: 5 }, notes: '5 per kant.' },
      { name: '90/90 hip switches', target: { sets: 2, reps_min: 8, reps_max: 8 }, notes: '8 per kant, rug rechtop.' },
      { name: 'Kneeling hip flexor stretch 45 s', target: { sets: 2, duration_s: 45 }, notes: 'Per kant, bil aanspannen.' },
      { name: 'Thoracic rotations op handen en knieën', target: { sets: 2, reps_min: 8, reps_max: 8 }, notes: '8 per kant.' },
      { name: "Child's pose 60 s", target: { sets: 1, duration_s: 60 }, notes: 'Rustig ademen.' },
    ],
  },
];
