# University Technology Festival · CSC336 · P02

Tasks 1 and 2 use MongoDB, Express, React and Node.js. Run commands from the folder containing package.json with Node.js 22.14+ or 24 and npm.

## Run locally

1. Use a running local MongoDB server or create a private .env file containing MONGODB_URI with your MongoDB Atlas connection string, including a database name. Without this variable, the app uses mongodb://127.0.0.1:27017/festival_p02.
2. Run the following commands in order.

```sh
npm ci
npm run seed
npm run build
npm start
```

Open http://localhost:3000. Save the three passwords printed by the seed command in a private place. They appear only when the accounts are first created. Running the seed command again leaves the existing festival and clock unchanged.

| Role | Email |
| --- | --- |
| Admin | admin@techfest.example |
| Organizer | organizer1@techfest.example |
| Organizer | organizer2@techfest.example |

The sample festival runs 22–24 January 2027. The stored clock starts at 12 January 2027, 10:00 PKT. Eight events are published across both formats. Three are open, two are closed and three are upcoming. Dates are locked because publication has already occurred.

For a separate first-time setup test, point MONGODB_URI at a new, empty database and use `npm run seed -- --blank`. Sign in as admin, set the festival details and create organizers.

Participants use Register to create accounts. Open an event to request a workshop place or form a competition team. The captain can enter the team with 3–5 accepted members including the captain. My Entries shows the result and history. Organizers can open Entries for their own events to inspect occupancy, waiting order and any blocked members.

## GitHub and Vercel

1. Keep WebTask28 public and use the main branch. Keep .env, passwords and database credentials out of Git. The included .gitignore covers .env files, node_modules and dist.
2. Keep the existing Atlas database and the server-side MONGODB_URI in the Vercel project. Never give this variable a VITE_ prefix. Updates preserve the existing festival, accounts and passwords. No reseeding is needed.
3. Keep the existing Vercel project linked to main. Use Vite, `npm run build` and output directory `dist`. The Express entry is api/index.js. The local server.js is for npm start.
4. Use a fresh browser to check the HTTPS site. Leave a workshop and a competition open. The festival clock only moves forward, so test clock changes on a separate database.
5. Privately submit the live URL, public repository URL, deployed main commit ID and dedicated logins for the administrator, both organizers and one participant.
