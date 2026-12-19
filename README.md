# TechFest — University Technology Festival (P02)

CSC336 Web Technologies | Tasks 1 and 2

**Live website:** https://techfest-p02.vercel.app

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

## Test Login Credentials

Use the following test accounts on the [live website](https://techfest-p02.vercel.app/sign-in).

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@techfest.example` | `bLu2T_aj5VJzj9-m` |
| Organizer 1 | `organizer1@techfest.example` | `Do0BOl02R4Lc74gv` |
| Organizer 2 | `organizer2@techfest.example` | `LMkYpmVZSLBj4O02` |
| Participant | `umar@tech.example` | `123` |

These test accounts are provided for instructor evaluation.

## Run locally

Install Node.js 22.14+ (or 24) and npm. Use a local MongoDB instance or put your own connection string with a database name in a private `.env` file as `MONGODB_URI`. The local default is `mongodb://127.0.0.1:27017/festival_p02`.

From the project directory, run:

```sh
npm ci
npm run seed
npm run build
npm start
```

Open http://localhost:3000. Use a separate test database. The seed command prints initial staff passwords only when creating the accounts; save them privately. Participants register through the website.

For an empty first-time setup, use a new database and run `npm run seed -- --blank`.

## Deployment

The existing Vercel project uses the `main` branch, Vite, `npm run build` and the `dist` output directory. The Express API entry is `api/index.js`.

Keep the existing production database and server-side `MONGODB_URI`. Do not reseed production or advance its festival clock for testing. Keep database credentials and all non-test passwords out of GitHub.
