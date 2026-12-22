import { createApp } from '../src/app/app.js';

/**
 * Vercel serverless entry point. Exports the Express app so the platform
 * (via @vercel/node) wraps it as a handler. All /api/* requests are rewritten
 * here by vercel.json. Static files are served by Vercel, not Express.
 */
const app = createApp({ serveStatic: false });

export default app;
