# Multi-company platform

Plan and decisions: the "Trainbord multi-bedrijf: analyse en plan" doc. This file records what is built.

## Phase 1: companies and rights (migration 20261211120000_companies.sql, applied 11 Dec 2026)

| Table | What it is |
| --- | --- |
| `companies` | A fitness business, or a solo trainer (a company of one). `status` active/inactive; only a platform admin changes it. |
| `platform_admins` | Super admins. They see companies, members and counts, never client files. Filled by migration only. |
| `company_members` | Who works in a company: `is_admin`, `is_coach`, a personal `coach_code`, `status` (members are set inactive, never deleted). |
| `company_clients` | One row per person per company (unique): that company's client profile, `referred_by` coach, `status`. |
| `coach_athletes` | Existing. Now the coach-client assignment inside a company (`company_id`). Several coaches per client are allowed. |

`company_id` was added to `workouts`, `plan_assignments`, `coach_notes`, `coach_assessments`, `session_passes`,
`group_classes`, `test_results` and `workout_videos`. A trigger (`private.fill_company`) fills it from the coach and
the person when the app does not send it; a person's own rows keep it null.

Rights (all in Postgres RLS):

- `private.is_company_coach(c)`, `is_company_admin(c)`, `is_platform_admin()`, `is_client_of(c, person)`.
- `private.coaches_row(c, person)`: the user coaches in company `c` and the person is its client. Used by every
  company-scoped policy.
- `private.is_coach_of(person)` now means "coaches this person in some company", so every older policy built on it
  became company-aware without being rewritten.
- A person's own training is visible to a company only while the existing per-link sharing switch is on.

Every coach gets a company automatically (`private.ensure_coach_company`), so creating a client keeps working from
the existing screens. The first super admin is the platform owner.

Tests: `tests/sql/99n_companies.sql` (brief scenarios 2-8 and 12-14, plus a check that no company table leaks a row).
Rollback: `supabase/rollback/20261211120000_companies_down.sql`; tested by running all older tests after it.
A copy of every touched table taken right before the migration is in schema `backup_20261211`.

Known follow-ups: class bookings and passes work company-wide; group-class notifications still go to the class's coach.
