# Remote Service Control — setup

The Admin App is a separate Vite app in `admin-panel/`. It uses the same Firebase project as the main app.

## One-time Firebase setup

1. In Firebase Console, open project **realitytracker-3939393939**.
2. Open **Authentication → Sign-in method** and enable **Email/Password**.
3. Open **Authentication → Users** and create the owner/admin account. Do not share its password in chat or commit it to GitHub.
4. Open **Firestore Database → Rules**.
5. Add the `match /serviceControl/global` rule block from the root `firestore.rules` file inside your existing `match /databases/{database}/documents` block. Replace `REPLACE_WITH_ADMIN_EMAIL` with the exact admin email, then publish. **Do not replace your entire existing ruleset with this snippet** — preserve all existing rules for the main app's user data. These rules are important: the Admin App UI alone is not the security boundary.
6. Keep Anonymous Authentication enabled because the main app uses it for visitor sessions.

## Deploy the separate Admin App

Create a second Vercel project linked to this same GitHub repository and set its **Root Directory** to `admin-panel`. Vercel should detect Vite; build command is `npm run build`, output directory is `dist`.

The main app continues to deploy from the repository root. Once both apps are deployed and Firestore rules are published, sign in to the Admin App with the admin account and use the ON/OFF button. The main app listens to the Firestore document `serviceControl/global` and updates automatically.

## Default and safety behavior

If the service status document does not exist, or the main app cannot verify its status, the main app shows the maintenance notice (paused by default). The first successful ON/OFF action creates the document.

This is a frontend access/maintenance switch, not a replacement for server-side authorization on private APIs or protected data.
