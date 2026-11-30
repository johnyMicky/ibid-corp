# IBID-CORP

The application uses React 19 and TanStack Start file routing with the Nitro Vercel preset. Use JavaScript and JSX. Let the router plugin generate the route tree.

Application data is accessed via TanStack server functions and Firebase Admin. The browser sends a Firebase ID token, and each restricted server function must authenticate the caller and check role and record ownership. The Admin SDK bypasses Firestore Security Rules. Do not expose an unrestricted entity interface to the browser.

Keep sensitive configuration in server variables. Only publish Firebase Web SDK settings and public contact information under VITE_ variables. Follow the setup and migration guidance in DEPLOYMENT.md and MIGRATION.md.

Before finishing, run npm run lint, npm run build and relevant Firebase emulator checks.
