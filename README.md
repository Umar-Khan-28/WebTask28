# University Technology Festival · CSC336 · P02

Task 1 uses MongoDB, Express, React and Node.js. Run commands from the folder containing package.json with Node.js 22.14+ or 24 and npm.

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

For a separate first-time setup test, point MONGODB_URI at a new, empty database and use `npm run seed -- --blank` instead of the normal seed command. Sign in as admin, set the festival details and create organizers. Use the normal seed command on a fresh database for evaluation.

## GitHub and Vercel

1. Keep WebTask28 public and use the main branch. Keep .env, passwords and database credentials out of Git. The included .gitignore covers .env files, node_modules and dist.
2. Use a fresh Atlas database for evaluation. Grant the application database user read/write access to that database and allow connections from the seed machine and deployment. Set MONGODB_URI in the local .env to this Atlas database and run `npm run seed` once, locally. Save the new credentials privately. Local MongoDB data does not transfer automatically.
3. Import the public repository into Vercel. Use Vite, `npm run build` and output directory `dist`. Set MONGODB_URI to the same Atlas connection string in the project environment before deploying. Never give this variable a VITE_ prefix. The Express entry is api/index.js. The local server.js is for npm start.
4. In a fresh browser open the HTTPS address, refresh /events and a detail page, and test all three accounts. Sign out between roles. Avoid advancing the evaluation clock during testing because it can only move forward.
5. Privately submit the live URL, public repository URL, deployed main commit ID and three test logins. Use the commit shown on the successful deployment.
