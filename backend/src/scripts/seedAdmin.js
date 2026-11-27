import mongoose from 'mongoose';
import { env } from '../config/env.js';
import User from '../models/User.js';

async function seedAdmin() {
  console.log('[Seed] Initializing Admin setup...');

  // Allow CLI overrides: node src/scripts/seedAdmin.js [email] [password] [name]
  const email = (process.argv[2] || env.adminSeed.email).trim().toLowerCase();
  const password = process.argv[3] || env.adminSeed.password;
  const name = process.argv[4] || env.adminSeed.name;

  if (!email || !password) {
    console.error('[Seed Error] Admin email and password are required.');
    process.exit(1);
  }

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    console.log('[Seed] Connected to database.');

    let admin = await User.findOne({ email }).select('+password');

    if (admin) {
      console.log(`[Seed] Administrator account with email "${email}" already exists. Updating credentials...`);
      admin.name = name;
      admin.password = password; // Will be hashed by pre-save hook
      admin.role = 'admin';
      admin.accountStatus = 'approved';
      admin.isVerified = true;
      await admin.save();
      console.log(`[Seed SUCCESS] Administrator account updated successfully: ${email}`);
    } else {
      admin = new User({
        name,
        email,
        password,
        role: 'admin',
        accountStatus: 'approved',
        isVerified: true,
      });
      await admin.save();
      console.log(`[Seed SUCCESS] Administrator account created successfully: ${email}`);
    }

    await mongoose.disconnect();
    console.log('[Seed] Done.');
    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]', error.message);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    process.exit(1);
  }
}

seedAdmin();
