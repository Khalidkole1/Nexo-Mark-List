NEXORA to-do list

A to-do list web app with lists, tasks, due dates, drag-and-drop ordering, social sign-in and dark mode. The whole front end is a single file, `public/index.html`, backed by Firebase.

- **Live application:** `<ADD LIVE HTTPS URL AFTER DEPLOYING>`
- **Repository:** `<ADD GITHUB REPOSITORY URL>`
- **Hosting:** Firebase Hosting (HTTPS)

## What it does
Users create an account, organise tasks into lists, set due dates, reorder tasks, filter them and track progress on a dashboard. Data syncs live through Cloud Firestore and each user can only access their own data.

## Features
- Email/password registration, login, logout, persistent sessions
- Password reset by email; Google sign-in; GitHub sign-in
- Create, rename and delete lists
- Add, edit and delete tasks; mark complete or pending
- Due dates with a red "Overdue" label (completed tasks are never overdue) and an overdue toast on login
- Reordering by drag and drop (desktop) and Move up/down buttons (keyboard and touch); order is saved
- Filters: All, Open, Done, with live counts; Clear completed with confirmation
- Dashboard statistics and per-list progress
- **List sharing** by email with View-only or Edit permission; owners can see, change and revoke access; invitees accept or decline; shared lists sync live and show the owner's details
- **Advanced tasks (Phase 1, partial):** priority levels (Low/Medium/High/Urgent) with badges, filter and sort; subtasks with progress; recurring tasks (daily, weekly, monthly, yearly, custom) that create the next occurrence once; categories and tags; instant search by title, notes, category, tags, date, priority and status
- **Sign-in screen:** official-style Google and GitHub logos on their buttons, password show/hide, Remember me (local vs session persistence), animated slide between Log in and Create account (respects reduced motion), loading states and protection against double submission
- **Onboarding tutorial:** 9-step interactive tutorial shown automatically after a first sign-up, with Back/Next/Skip, progress, keyboard arrows and Escape, saved to the user's account (`tutorialDone`) and replayable from the sidebar
- Light and dark theme (follows device setting first, then remembers the choice)
- Responsive layout, confirmation dialogs, toasts, loading and error states
- Accessibility work: skip link, labelled controls, keyboard operation, visible focus, contrast adjustments

## Technology stack
| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript (ES modules), single file |
| Backend / database | Firebase Cloud Firestore |
| Authentication | Firebase Authentication (email/password, Google, GitHub) |
| Hosting | Firebase Hosting |
| Tests / CI | Node.js test runner, Firebase Emulator Suite, GitHub Actions |

## Environment variables
None are required. The Firebase web config in `public/index.html` (`apiKey`, `projectId`, ...) is a public identifier, not a secret. Access is enforced by Authentication and `firestore.rules`. Never commit service-account keys or OAuth client secrets; the GitHub client secret lives only in the Firebase console. Optionally restrict the API key to your domains in Google Cloud Console > APIs & Services > Credentials.

To use your own project, replace the `firebaseConfig` object in `public/index.html` and the project id in `.firebaserc`.

## Local setup
1. Create a Firebase project; enable **Authentication** (Email/Password, Google, GitHub) and create a **Firestore** database.
2. Add `localhost` and `127.0.0.1` under Authentication > Settings > Authorized domains.
3. Publish `firestore.rules` (Firestore > Rules, or `firebase deploy --only firestore:rules`).
4. Open `public/index.html` with VS Code Live Server (or run `npx serve public`).

GitHub sign-in: create an OAuth app on GitHub, set its callback URL to `https://<project-id>.firebaseapp.com/__/auth/handler`, then paste the client ID and secret into Firebase.

## Deploy
```
npm install -g firebase-tools
firebase login
firebase deploy --only hosting,firestore:rules
```

## Automated tests
Requires Node 20+ and Java 11+ (for the Firestore emulator).
```
npm install
npm run test:static   # syntax, config, secrets and smoke checks
npm run test:rules    # Firestore security rules against the emulator
npm test              # both
```
The rules tests cover list sharing (inviting, accepting, view-only and edit permissions, changing and revoking access, unauthorised users) and owner access to lists and tasks (create, edit, complete, delete), denial for other users and signed-out users, and input validation. The static tests are smoke checks of the HTML file; they do not exercise UI behaviour.

## CI pipeline
`.github/workflows/ci.yml` runs on every push and pull request with two jobs: **Static checks** and **Firestore security rules** (sets up Node and Java, installs dependencies, runs the tests). A failing test fails the job and shows in the Actions tab and on the pull request.

## Known issues and limitations
- List sharing is implemented and covered by security-rules tests, but invitations work by email address: the invitee sees the list after signing in with that exact, verified email (email/password users must verify their email first). There is no check that an address is registered when inviting.
- Phase 11 progress: calendar view and file attachments are not done (attachments need Firebase Storage, which requires the Blaze plan). Phases 2 to 9 (dashboard charts, planner, reminders, focus timer, achievements, offline mode, export, activity log, notifications, workspaces, command palette, AI assistant) are not started.
- Not yet implemented: Playwright browser tests, a Lighthouse audit, touch-screen dragging and the onboarding tutorial.
- No automated browser (UI) tests; task logic, filters, due dates, drag-and-drop and authentication flows were not covered by automated tests.
- Touch-screen dragging is not supported; phones use the Move up/down buttons.
- Accessibility has not been audited with a screen reader or automated tool.
- Password strength (8 characters) is enforced in the browser; enable a password policy in Firebase for server-side enforcement.
