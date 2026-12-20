# TechFest — University Technology Festival (P02)

CSC336 Web Technologies | Tasks 1–3 (final submission)

**Muhammad Umar Ali Khan** · FA24-BSE-015

**Live website:** https://techfest-p02.vercel.app  
**API base URL:** https://techfest-p02.vercel.app/api/

## Assessment accounts

[Sign in to TechFest](https://techfest-p02.vercel.app/sign-in) with any account below. Sign out before switching roles, or use separate browser profiles.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@techfest.example` | `bLu2T_aj5VJzj9-m` |
| Organizer 1 | `organizer1@techfest.example` | `Do0BOl02R4Lc74gv` |
| Organizer 2 | `organizer2@techfest.example` | `LMkYpmVZSLBj4O02` |
| Dedicated participant | `participant.p02@techfest.example` | `Hn3KOAHWii0LkaghIvWLx7ch` |
| Judge 1 | `judge1@techfest.example` | `ydTYRyV_BLer6VvUDYPpXcVo` |
| Judge 2 | `judge2@techfest.example` | `T8X_QZQm9SVSlJWf5uUyAnUM` |
| Judge 3 | `judge3@techfest.example` | `0heTUOIFWxW0I29v7I5C4zJF` |

These shared accounts access the same festival. Use sample data only. Changes to the festival clock and event cancellations are permanent.

Built with MongoDB, Express, React and Node.js.

## Task 1 — Festival management

- Public event catalog with search, filters, sorting, pagination and event details.
- Participant registration, sign-in and profile management.
- Organizer event creation, editing, publishing and unpublishing under the P02 rules.
- Administrator festival settings, clock, user management and event totals.

## Task 2 — Event participation

- Individual workshop entries and competition teams of 3–5 accepted members, including the captain.
- Team invitations, membership changes, captaincy transfer and roster locking.
- Event vacancies, waiting lists, registration history and up to four confirmed entries per participant.
- Waiting-list priority: division A, then C, then B; earlier requests first within each division.
- Eligible waiting claims are promoted automatically after withdrawal, with open events processed by ascending event code.
- Organizer-only inspection of owned event claims, rosters and blocking members.
- Withdrawal, closing-time expiry and persistent participant notifications.

## Run locally

Install Node.js 22.14+ (or 24) and npm. Use a local MongoDB instance or put your own connection string with a database name in a private `.env` file as `MONGODB_URI`. The local default is `mongodb://127.0.0.1:27017/festival_p02`.

From the project directory, run:

```sh
npm ci --include=dev
npm run seed
npm run build
npm start
```

Open http://localhost:3000. Use a separate test database. The seed command prints initial staff passwords only when creating the accounts; save them privately. Participants register through the website.

For an empty first-time setup, use a new database and run `npm run seed -- --blank`.

## Deployment

The existing Vercel project uses the `main` branch, Vite, `npm run build` and the `dist` output directory. The Express API entry is `api/index.js`.

Keep the existing production database and server-side `MONGODB_URI`. Do not reseed production or advance its festival clock for testing. Keep personal passwords, database credentials and environment files out of GitHub.

## Task 3 — Program, finance and results

Task 3 extends the existing P02 implementation without replacing its theme or Task 1/2 data. The site and repository URLs remain unchanged.

- Administrators maintain venues, decide simulated payments, issue refund installments, cancel events, inspect financial reports and audit history, and rule on appeals.
- Organizers allocate versioned sessions, select three judges for competitions, record and finalize attendance, and publish competition rankings once all eligible teams have been evaluated.
- Participants browse the public program, see their own schedule and statements, and (as recorded captain) submit a criterion appeal. Judges see only their assigned assessment work.
- Existing confirmed entries receive invoices using their recorded confirmation time. Scheduling, promotion, payment, refund, attendance, evaluation and ranking changes are atomic festival updates. Existing production data must not be reseeded.
- P02 rules: 15% early-confirmation discount strictly before the registration midpoint; 80% voluntary refund or full organizer/cancellation refund; three judges; captain plus at least 75% of the submitted roster present. Rank by unrounded Design 45%, Execution 20%, Impact 35%, then higher Execution average, then original entry order. Appeals close exactly 18 festival hours after first publication.

Run the built-in calculation and concurrency-rule unit checks with `npm test`. Test the full flow against a separate MongoDB database, not the live evaluation database.

## API operations

The API base is `/api` on the same origin as the website. Requests and responses use JSON; sign-in sets a server-side session cookie. Keep the cookie when sending subsequent requests. Successful mutations return HTTP 204; reads return HTTP 200. Validation errors use 400, unauthenticated requests 401, forbidden operations 403, missing records 404, stale/conflicting operations 409. Errors contain an `error` message. The server enforces role permissions and computes financial and ranking outcomes, using festival clock values in Pakistan local time.

| Method & route | Operation |
| --- | --- |
| GET /api/data | Current role-scoped festival, clock, events, registration state, and Task 3 data. |
| POST /api/register | Participant registration: name, email, password, university, division. |
| POST /api/login | Sign in using email and password. |
| POST /api/logout | End current session. |
| PATCH /api/profile | Participant update: name, university. |
| POST /api/users | Admin creates an Organizer or Judge using name, email, password, role. |
| PUT /api/festival | Admin configures festival title, first day and clock. |
| POST /api/clock | Admin advances clock (clock: YYYY-MM-DDTHH:mm). |
| POST /api/events | Organizer creates event: code, title, description, format, capacity, fee, opening, closing. |
| PATCH /api/events/:code | Owner edits permitted event fields. |
| POST /api/events/:code/publish or /unpublish | Owner changes publication before registration opens. |
| POST /api/participate | Task 2 actions below. |
| POST /api/task3 | Task 3 actions below. |

`POST /api/participate` takes an `action`, with `code` and applicable fields. The application uses `create` (name), `invite` (team, email), `accept`, `decline`, `revoke` (id, team), `leave` (team), `transfer` (team, member), `enter` (team for competition), `withdraw` (id; reason for organizer), and `read` (notice id). IDs are retrieved from GET /api/data.

### Task 3 actions

Send the following action and fields in the JSON body to POST /api/task3. A fresh unique `transactionId` is used for each mutation by the website; retry the same ID with the same request if its response is lost. Refunds require a transaction ID. Reusing an ID for a different request is rejected. Session version is zero for the initial allocation and the current version for a move or judge reassignment.

| Action | Role | Additional fields |
| --- | --- | --- |
| createVenue, editVenue | Admin | code, name, seats |
| allocate | Organizer | code, venue, day (YYYY-MM-DD), start, end (HH:mm PKT), judges (array of three Judge IDs for competitions, empty for workshops), version |
| submitPayment | Recorded participant payer | entry, reference, amount (entire balance) |
| verifyPayment | Admin | entry, reference |
| rejectPayment | Admin | entry, reference, reason |
| refund | Admin | entry, amount, transactionId |
| cancelEvent | Admin | code, optional reason |
| openAttendance | Organizer | code |
| markAttendance | Organizer | code, entry, member, decision (Present or Absent) |
| finalizeAttendance | Organizer | code |
| saveDraft | Assigned Judge | code, entry, scores (partial object with Design, Execution, Impact) |
| submitEvaluation | Assigned Judge | code, entry, scores (all three integer criteria, 0–100) |
| publishResults | Organizer | code |
| appeal | Ranked team's recorded captain | code, entry, criterion, grounds |
| acceptAppeal | Admin | code, appeal (ID), version (current ranking), reason, score (certified integer 0–100) |
| rejectAppeal | Admin | code, appeal (ID), version (current ranking), reason |

GET /api/data includes the public event session, remaining places, venue catalog and publication versions. Participant data includes their own entries, invoice history, attendance, eligibility and appeals. Organizer data includes owned allocations with their current version, judge choices, attendance and submission counts (not the scores). Judges receive assigned competitions and their own evaluation drafts and submission history. Administrators receive financial history and report totals, audit records, appeals and published criteria averages. Server-side role checks apply to every mutation.
