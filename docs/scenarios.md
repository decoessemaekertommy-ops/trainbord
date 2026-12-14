# Multi-company: the 14 test scenarios

Every scenario runs against a real Postgres with the real policies and functions, as the real roles (`tests/sql/run.sh`).
Run: `PGHOST=/tmp PGPORT=5499 PGUSER=postgres tests/sql/run.sh`. Last run 2026-12-14: 486 checks, all pass; core 107 pass. `tests/sql/rollback_check.sh`: rolling everything back gives exactly the phase 1 database.

| # | Scenario | Where | What is checked |
|---|----------|-------|-----------------|
| 1 | New client signs up with the coach code of company A | 99n, 99o | account made, `redeem_code`, client profile at A |
| 2 | The client is in A correctly | 99n, 99o | referring coach kept, coach link in A |
| 3 | All coaches of A see the client | 99n, 99q | second coach reads profile, sessions planned by the first, intake |
| 4 | Coaches of B do not see the client | 99n, 99q | 0 rows for B, writes refused, B cannot link or invite into A |
| 5 | An existing client joins B with a code | 99o | same account, second client profile, no second athlete row |
| 6 | One account for both companies | 99o | client profile at A and at B |
| 7 | A sees nothing of B's intake | 99p, 99n | answers and coach forms of B: 0 rows for A |
| 8 | Several coaches per client in one company | 99n, 99q | two links for one client; assign and unassign keep the client |
| 9 | A coach adds extra intake questions | 99p | asked only to the clients that coach follows |
| 10 | No double base intake | 99p | only unanswered questions asked, one answer per question |
| 11 | Invalid or expired codes refused | 99o, 99q | unknown, used up, expired, withdrawn, team invite used twice, 10 tries per hour |
| 12 | A coach leaves: sessions and notes stay with the company | 99n, 99q | coach sees nothing anymore, clients go back to the company |
| 13 | Client changes coach, keeps data | 99n | the coach who takes over sees the whole history |
| 14 | Several environments without double accounts | 99o | one `auth.users` row, one athlete profile |

Also checked:

- every table with a `company_id` column, row by row: a coach of another company reads and writes nothing (99n, loop over all tables);
- platform admins see counts per company, never clients (99q);
- the team changes only through functions; a company always keeps an admin; there is always a platform admin (99q);
- deleting an account never leaves a company with a team without an admin (99q);
- a coach in two companies adds people and classes to the company picked, never to one they are not in (99q).
