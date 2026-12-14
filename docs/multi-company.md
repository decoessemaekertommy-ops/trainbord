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

## Phase 2: joining with a link or code (migration 20261211130000_invite_codes.sql, applied 11 Dec 2026)

- `company_members.coach_code`: a coach's fixed code (e.g. `TOMMYDEC-W8ZV`), shared as the link `/join?c=CODE`.
  `renew_coach_code(company)` makes a new one; the old one stops at once.
- `invite_codes`: invite links for one person or a campaign: optional end date (`expires_at`) and number of uses
  (`max_uses`), withdraw with `revoked_at`. Only a SHA-256 hash and the last 4 characters are stored; the code is
  shown once by `create_invite_code(company, label, days, uses)`. Coaches can select every column but the hash.
- `redeem_code(code)`: checks the code, makes or reopens the person's client profile at that company, links the coach
  (referring and guiding), counts the use, logs the try in `code_redemptions` and notifies the coach.
  Ten wrong tries an hour per account, then it refuses. A coach cannot join their own company as a client.
- Screens: `/join` (link or typed code, sign-up or sign-in on the way), Athletes → Invite clients, Settings → Gyms &
  coaches. A link opened before sign-up is used right after the first sign-in (layout).

Tests: `tests/sql/99o_codes.sql` (brief scenarios 1, 2, 5, 6, 11).

## Phase 3: intake per company

Migration `20261211140000_company_intake.sql`, tests in `tests/sql/99p_intake.sql`.

- `intake_templates` (one per company, with an intro), `intake_questions`, `intake_responses` (one answer per company, client and question).
- Base questions (`coach_id` null) are managed by the admins of the company; every coach can add extra questions, which only go to the clients they follow. Questions are switched off, never deleted, so given answers stay readable.
- A new company gets 16 standard questions (goal, health check based on PAR-Q, life around training). Old health screenings were moved into answers.
- `intake_status(company, athlete)` gives total, answered and needed questions still open.
- Screens: after joining via a code the client lands on `/app/intake?company=…` (sport profile, then the questions of that company); a home card reminds them while needed questions are open; coaches see the answers on the client page (health "yes" in red) and manage the questions at `/app/intake-questions`.
- Answers of one company are never visible to another company (RLS, tested).

## Phase 4: teams, assigning clients, platform

Migration `20261212100000_teams.sql`, tests in `tests/sql/99q_teams.sql` (and 99n/99o updated: the team is no longer written directly).

- The team (`company_members`) changes only through functions; direct insert/update is revoked. A company admin may still rename the company.
- `create_team_invite(company, 'coach'|'admin')`: a one-time link (7 days). `redeem_code` sees the role and makes the person a team member (and a coach account) instead of a client.
- `set_member(company, user, admin, coach, active)`: admins (and platform admins) change roles or remove someone. A company always keeps an admin. Someone who stops coaching or leaves hands their clients back: the links end, the clients stay clients of the company, history stays.
- `assign_client(company, athlete, coach?)`: a coach takes a client of the company ("Link to me"), an admin assigns one to a colleague. A client can have several coaches. `unassign_client(link)` ends one link; the person stays a client.
- `company_team`, `company_client_list`: the team (e-mail only for admins) and the clients with their coaches.
- Platform admins: `admin_companies` (counts, admins, never client files), `admin_create_company` (empty company + first-admin link, 14 days), `admin_set_company_status`, `admin_platform_admins`, `admin_set_platform_admin(email)`. There is always one platform admin.
- `delete_my_account` refuses when you are the only admin of a company with a team (make someone else admin first); alone in a company, the company closes. Export already covers the new tables (they carry `user_id` / `athlete_id`).
- Screens: company and view switcher in the rail (and under Settings → Where you work on a phone), "My training" shows the app as athlete; `/app/team` (team, invites, all clients with their coaches); `/app/admin` (platform); the client page shows the client's coaches. The Athletes list, invites and intake questions follow the company you work in.

## Retention

Migration `20261212120000_retention.sql`, tests in `tests/sql/99r_retention.sql`. Every night at 03:41 (pg_cron, `trainbord-retention`):

- a company deactivated more than 12 months ago (`companies.deactivated_at`) is wiped. Completed sessions and test results stay with the person, without company (only they see them). Planned sessions, notes, assessments, intake, passes, classes, codes, team, client list and links go, and so do profiles a coach made for people without an account who are with no one else. Activating the company again before then keeps everything.
- `code_redemptions` older than 6 months are wiped.

## Minors

Migration `20261212130000_guardian_consent.sql`, tests in `tests/sql/99s_guardian.sql`.

- `profiles.birth_date`, asked once with the consent screen. Under 18 it cannot be changed to 18+ by the user.
- Under 13: the app waits (`GuardianGate`) and joining a company is refused until a parent agrees.
- 13 to 17: the app works; health data (body_metrics, check_ins, health_daily, health_screenings, health_workouts, readiness, health questions of the intake, coach_assessments) is refused by a trigger until a parent agrees to health data.
- The young person makes a one-time link (`request_guardian_consent`, 14 days, hash only); the parent opens `/parent?t=…` without an account and agrees (`give_guardian_consent`) or withdraws (`withdraw_guardian_consent`). Coaches see only "minor, parent agreed or not" (`client_guardian_status`), never the birth date.
- Profiles a coach makes for people without an account are not blocked: the company records that agreement on paper (verwerkersovereenkomst art. 11).

## Rolling back

Every migration from phase 1 on has a down script in `supabase/rollback/`, run newest first, each in one transaction.
`tests/sql/rollback_check.sh` builds everything, runs all tests, rolls back to phase 1 and checks that every function, column,
policy, trigger and grant is identical to a database built only up to phase 1. Last run 2026-12-14: identical.
Data that exists only in the rolled-back tables is lost (the scripts say which); `backup_20261211` stays.

## Sharing programs, reminders

`20261214090000_shared_programs.sql` (tests `99t`): a coach shares a program with a company they coach in (`plans.company_id`);
colleagues there read it and give it to that company's clients, only the owner edits it. A coach's own exercises are readable
by colleagues and by the company's clients, so shared programs and sessions planned by a colleague show their exercises.

`20261214100000_reminders_companies.sql` (tests `99u`): reminders only ever go to the person, about their own sessions. A client of
two companies gets one workout reminder naming the sessions of both and one check-in reminder; a deactivated company's sessions no longer remind.
