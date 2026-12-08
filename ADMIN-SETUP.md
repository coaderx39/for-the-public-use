# Remote Service Control — setup

The Admin App is a separate Vite app in `admin-panel/`. It does not use Firebase for service availability or admin login. The main app continues using Firebase for its existing user data and features; those parts are unchanged.

## What it does

- Admin page: `https://service-control-admin.vercel.app`
- One password field and one ON/OFF switch.
- Status is stored in Vercel Global Config under the key `servicePaused`.
- The main app checks the status automatically every 30 seconds.
- No code edits or redeployment are needed when switching availability.

## One-time Vercel setup

In the Vercel project **service-control-admin** (Root Directory: `admin-panel`), open **Settings → Environment Variables** and add:

1. `ADMIN_PASSWORD` — choose a strong password yourself. Do not send it in chat or commit it to GitHub.
2. `VERCEL_ACCESS_TOKEN` — create a Vercel account/team access token from Vercel **Account Settings → Tokens**. Give it access to the team that owns this project and keep it secret. Do not use an Edge Config read token here; the API needs a Vercel access token to update the config.

The `EDGE_CONFIG_ID` variable has already been added to this project.

Set the variables for **Production** (and Preview if you want preview deployments to work), save them, then redeploy the Admin App so the serverless function receives the new values.

## Deployment configuration

The Admin Vercel project must use:
- Git repository: `coaderx39/for-the-public-use`
- Root Directory: `admin-panel`
- Build command: `npm run build`
- Output directory: `dist`

The main app continues to deploy from the repository root.

## Safety notes

The password is checked by the serverless API; it is not stored in browser local storage. The Vercel access token is only used server-side. Do not place either secret in frontend environment variables or source code.

This switch controls the app's frontend availability notice. It does not replace authorization checks on private APIs or protected data.
