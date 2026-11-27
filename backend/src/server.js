import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

// Initialize MongoDB connection
connectDB();

const server = app.listen(env.port, () => {
  console.log(`API running on http://localhost:${env.port} (${env.nodeEnv})`);
});

// Close the server cleanly when the process is asked to stop.
function shutdown(signal) {
  console.log(`${signal} received, shutting down.`);
  server.close(() => process.exit(0));
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
