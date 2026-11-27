import mongoose from 'mongoose';
import { env } from './env.js';

let isConnecting = false;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (isConnecting) return;

  isConnecting = true;
  try {
    mongoose.set('strictQuery', true);

    const conn = await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });

    console.log(`[Database] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);

    mongoose.connection.on('error', (err) => {
      console.error('[Database] MongoDB connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[Database] MongoDB disconnected.');
    });
  } catch (error) {
    console.error('------------------------------------------------------------');
    console.error('[Database WARNING] Could not connect to MongoDB at:');
    console.error(`  ${env.mongodbUri.replace(/:([^@]+)@/, ':****@')}`);
    console.error(`  Reason: ${error.message}`);
    console.error('------------------------------------------------------------');
  } finally {
    isConnecting = false;
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export default connectDB;
