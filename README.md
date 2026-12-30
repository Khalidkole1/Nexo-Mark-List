# NEXORA To-Do List

A modern, responsive to-do list web application for organising tasks, managing deadlines and tracking personal productivity. Built with HTML, CSS, vanilla JavaScript and Firebase.

- **Live application:** https://nexoramarklist.netlify.app
- **GitHub repository:** https://github.com/Khalidkole1/Nexo-Mark-List

## Overview

NEXORA To-Do List allows users to create accounts, organise tasks into personalised lists, set due dates, reorder tasks, filter activities and monitor their progress through a dashboard.

User data is synchronised through Firebase Cloud Firestore. Authentication and Firestore security rules ensure that users can access only the data they are authorised to view or modify.

## Features

### Authentication and accounts
- Email/password registration, login and logout.
- Persistent authentication sessions.
- Password reset by email.
- Google and GitHub sign-in.
- Password visibility toggle.
- Remember Me option supporting local and session persistence.
- Clear authentication feedback, loading states and protection against duplicate submissions.

### List and task management
- Create, rename and delete lists.
- Add, edit and delete tasks.
- Mark tasks as completed or pending.
- Set due dates and identify overdue tasks.
- Completed tasks are excluded from overdue status.
- Overdue notifications when users log in.
- Drag-and-drop task ordering on desktop.
- Move up/down controls for keyboard and touch interaction.
- Automatic saving of task order.
- Filters for All, Open and Done, with live counts.
- Clear completed tasks with confirmation.
- Dashboard statistics and individual list progress.

### List sharing
- Share lists with other users by email address.
- Assign View-only or Edit permissions.
- Owners can view, modify and revoke sharing access.
- Invitees can accept or decline invitations.
- Shared lists synchronise live and display owner information.

### Advanced task management
- Priority levels: Low, Medium, High and Urgent.
- Priority badges, filtering and sorting.
- Subtasks with progress tracking.
- Recurring tasks: daily, weekly, monthly, yearly and custom.
- Automatic creation of the next recurring occurrence.
- Categories and tags.
- Instant search across task titles, notes, categories, tags, dates, priorities and statuses.

### User experience and accessibility
- Responsive desktop and mobile interface.
- Light and dark themes, following device preferences initially and remembering user selections.
- Interactive nine-step onboarding tutorial with Back, Next and Skip controls.
- Keyboard navigation and tutorial replay from the sidebar.
- Tutorial completion saved to the user's account.
- Confirmation dialogs, notifications, loading indicators and error states.
- Skip navigation link, labelled controls, visible keyboard focus and contrast adjustments.
- Reduced-motion support.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3 and vanilla JavaScript (ES modules) |
| Backend and database | Firebase Cloud Firestore |
| Authentication | Firebase Authentication |
| Hosting | Netlify |
| Testing | Node.js test runner and Firebase Emulator Suite |
| CI/CD | GitHub Actions |
| Version control | Git and GitHub |

The frontend is implemented in a single `public/index.html` file, with Firebase providing authentication and cloud database functionality.

## Environment Configuration and Security

The application does not require custom environment variables for its current frontend configuration.

The Firebase web configuration in `public/index.html` (`apiKey`, `projectId` and related fields) contains public project identifiers. These are not substitutes for server-side secrets.

Data protection is enforced through Firebase Authentication and `firestore.rules`.

**Security precautions:**
- Never store passwords in plain text.
- Never commit Firebase service-account keys or OAuth client secrets.
- Keep the GitHub OAuth client secret in the Firebase console.
- Restrict the Firebase API key to authorised domains where appropriate through Google Cloud Console.
- Maintain and publish the Firestore security rules.

To use a different Firebase project, update the `firebaseConfig` object in `public/index.html` and the project ID in `.firebaserc`.

## Local Development Setup

### Prerequisites
- Node.js 20 or later.
- npm.
- Git.
- A Firebase project.

### Installation and configuration

1. Clone the repository:

   ```bash
   git clone https://github.com/Khalidkole1/Nexo-Mark-List.git
   cd Nexo-Mark-List
   ```

2. Create a Firebase project and enable:
   - Firebase Authentication.
   - Email/Password authentication.
   - Google sign-in.
   - GitHub sign-in.
   - Cloud Firestore.

3. Add `localhost` and `127.0.0.1` to the authorised domains under Firebase Authentication settings.

4. Configure the Firebase project details in `public/index.html`.

5. Publish the Firestore security rules:

   ```bash
   firebase deploy --only firestore:rules
   ```

6. Install project dependencies:

   ```bash
   npm install
   ```

7. Start a local web server using either VS Code Live Server or:

   ```bash
   npx serve public
   ```

8. Open the local URL provided by the server.

### GitHub sign-in configuration

Create a GitHub OAuth application and set its callback URL to:

```text
https://<project-id>.firebaseapp.com/__/auth/handler
```

Add the GitHub OAuth client ID and client secret to the appropriate Firebase Authentication configuration.

## Deployment

### Frontend deployment — Netlify

The live frontend is hosted on Netlify.

To deploy:

1. Sign in to Netlify.
2. Import the GitHub repository.
3. Configure the publishing directory as `public`.
4. Leave the build command empty for the current static application.
5. Deploy the site.
6. Verify the live HTTPS URL.

Netlify can also be configured to redeploy the application automatically when changes are pushed to the connected GitHub repository.

### Firebase deployment

Firebase manages authentication and Firestore. Publish database security rules separately using:

```bash
firebase login
firebase deploy --only firestore:rules
```

The frontend hosting deployment is handled by Netlify, not Firebase Hosting.

## Automated Testing

The project uses the Node.js test runner and Firebase Emulator Suite.

**Requirements:**
- Node.js 20 or later.
- Java 11 or later for the Firestore emulator.

Run the following commands:

```bash
npm install
npm run test:static
npm run test:rules
npm test
```

- `npm run test:static` runs static checks covering syntax, configuration, secrets and basic smoke checks.
- `npm run test:rules` tests Firestore security rules against the emulator.
- `npm test` runs both test suites.

The Firestore rules tests cover:
- List ownership and access restrictions.
- List and task creation, editing, completion and deletion.
- List invitations and acceptance.
- View-only and Edit permissions.
- Changing and revoking sharing access.
- Denial of unauthorised access.
- Protection against access by signed-out users.
- Input validation.

**Testing limitation:** Static tests inspect the HTML file and do not simulate complete user-interface behaviour. Automated browser-based testing has not yet been implemented.

## Continuous Integration (CI)

GitHub Actions runs the CI workflow on every push and pull request.

Workflow file:

```text
.github/workflows/ci.yml
```

The pipeline contains two jobs:

1. **Static checks:** Installs dependencies and runs the static test suite.
2. **Firestore security rules:** Sets up Node.js and Java, installs dependencies and runs the security-rules tests.

A failed test causes the relevant workflow job to fail. Results can be monitored through the repository's GitHub Actions tab.

## Known Issues and Limitations

- List invitations are based on email addresses. Invitees must sign in using the exact invited, verified email address. Email/password users must verify their email first.
- The application does not currently check whether an invited email address already belongs to a registered user.
- Advanced task management features are partially implemented.
- Calendar view and file attachments are not implemented. File attachments would require Firebase Storage, which may require upgrading the Firebase project to the Blaze plan.
- Additional planned features, including dashboard charts, planner, reminders, focus timer, achievements, offline mode, export, activity log, notifications, workspaces, command palette and AI assistant, have not yet been implemented.
- Automated Playwright browser tests have not been implemented.
- Touch-screen drag-and-drop is not supported; mobile users can reorder tasks using Move up/down controls.
- Accessibility has not yet been independently audited using screen-reader or automated accessibility testing tools.
- Password strength is currently enforced in the browser with an eight-character minimum. A Firebase password policy should also be enabled for server-side enforcement.
- Task logic, filtering, due dates, drag-and-drop and authentication flows have not yet been comprehensively covered by automated browser tests.

## Project Information

**Project:** NEXORA To-Do List

**Repository:** https://github.com/Khalidkole1/Nexo-Mark-List

**Live application:** https://nexoramarklist.netlify.app

**Development team:** CyberOptics AI and Innovation Team

**Organisation:** CyberOptics and IT Services Ltd
