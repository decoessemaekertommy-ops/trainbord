# Trainbord data model (v2)

Migration: `supabase/migrations/20261130084115_v2_core_model.sql`
Tests: `tests/sql/run.sh` (plain Postgres 16 + a small Supabase stub, 33 scenario checks)

## Core idea

Every person who trains is an **athlete**. A coach is simply a user with `profiles.is_coach = true`
who has **coach_athletes** relationships. All training data belongs to the athlete, never to the coach.

- An athlete can train **without a coach** (workouts with `coach_id = null`).
- An athlete can have **several coaches** (e.g. a strength coach and a run coach).
- A coach can create a client **without an account** (a placeholder athlete). When the client
  accepts an invite, the placeholder is merged into the client's own account, including all history.

```mermaid
erDiagram
  auth_users ||--|| profiles : has
  auth_users ||--o| coach_profiles : "if coach"
  auth_users ||--o| athletes : "own athlete record"
  athletes ||--o{ coach_athletes : "coached by"
  coach_athletes ||--o{ coach_invites : ""
  coach_athletes ||--o{ check_ins : weekly
  coach_athletes ||--o{ messages : thread
  athletes ||--o{ coach_notes : "private to coach"
  plans ||--o{ plan_workouts : contains
  plan_workouts ||--o{ plan_items : exercises
  plans ||--o{ plan_assignments : "assigned to"
  athletes ||--o{ plan_assignments : follows
  athletes ||--o{ workouts : performs
  workouts ||--o{ workout_exercises : ""
  workout_exercises ||--o{ workout_sets : ""
  workouts ||--o| run_metrics : "if run"
  athletes ||--o{ personal_records : ""
  athletes ||--o{ body_metrics : ""
  exercises ||--o{ workout_exercises : ""
```

## Tables

| Table | Purpose |
|---|---|
| `profiles` | One per account: name, language, units, time zone, `is_coach`. Created automatically on sign-up. |
| `coach_profiles` | Business details of a coach (business, VAT, specialties, equipment). |
| `athletes` | The person who trains. `user_id` set = own account; `user_id` null = client created by a coach. |
| `coach_athletes` | Coach ↔ athlete relationship: status (invited/active/paused/ended), goals, tags, sharing setting. |
| `coach_notes` | Private notes; only the coach can read them. |
| `coach_invites` | Invite links. Only a SHA-256 hash of the token is stored. |
| `exercises` | Global library (`owner_id` null) + custom exercises of a user. Multilingual names in `names`. |
| `plans`, `plan_workouts`, `plan_items` | Programs → workout templates (week/day) → prescribed exercises (sets, reps, load, %1RM, RPE, rest, time, distance, pace). A `plan_workout` without a plan is a standalone template. |
| `plan_assignments` | A plan that an athlete follows (assigned by a coach or by the athlete themselves). |
| `workouts` | A planned or performed session: strength, run, hybrid, conditioning, mobility. `group_id` links duo/group sessions. `source` + `external_id` for Strava/Garmin/Apple Health imports. |
| `workout_exercises`, `workout_sets` | What was done. Sets support reps, load, RPE/RIR, time and distance (so Hyrox stations fit too). `e1rm_kg` is computed by the database. |
| `run_metrics` | Distance, moving time, pace (computed), heart rate, elevation, cadence, splits, route. |
| `personal_records` | Filled automatically when a workout is completed: best e1RM, max load, max reps (bodyweight) and fastest 1k/5k/10k/half/marathon. |
| `body_metrics` | Weight, body fat, resting HR, HRV, sleep + free fields. |
| `check_ins` | Weekly check-in: athlete scores (1–5), wins/struggles/questions; coach responds. |
| `messages` | Chat per coach–athlete relationship. |
| `exercise_history` (view) | One row per completed set, for progression charts. |

## Who sees what (row level security)

| | Athlete (self) | Coach (active link) | Other coach of same athlete | Stranger |
|---|---|---|---|---|
| Athlete's independent workouts | read/write | read, if athlete shares (default on) | read, if athlete shares | – |
| Workouts run by a coach | read/write | read/write | – | – |
| PRs, body metrics | read | read | read | – |
| Coach notes | – | read/write | – | – |
| Check-ins & messages | own thread | own thread | – | – |

Extra guarantees, enforced by triggers and covered by the tests:
- A coach can only link an existing account through an invite the athlete accepts.
- Only the athlete can change the sharing setting; the athlete can pause or end a coaching relationship,
  and a coach cannot re-activate an ended relationship with an athlete who has an account.
- Messages cannot be edited after sending (only "read" can be set by the recipient).
- In a check-in the athlete owns the answers and the coach owns the response.
- `personal_records` can only be written by the database itself.

## API functions (RPC)

| Function | Who | What |
|---|---|---|
| `create_coached_athlete(first, last, email, goals)` | coach | Create a client without an account + relationship. |
| `create_coach_invite(link_id, email)` | coach | Returns a one-time invite token (valid 14 days). |
| `accept_coach_invite(token)` | athlete | Activates the relationship and merges the placeholder's history. |
| `set_coach_sharing(link_id, share)` | athlete | Show/hide independent training for that coach. |

## Legacy

The current app keeps using `clients`, `sessions`, `programs`, `templates`, `set_logs`, … untouched.
At cut-over a separate migration converts that data into the v2 tables (`source = 'legacy'`) and the
old tables are removed.
