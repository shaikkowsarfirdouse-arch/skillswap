/**
 * Usage:  node scripts/makeAdmin.js your@email.com
 * Deletes itself after first successful run is unnecessary — just run once then delete.
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import dns from "node:dns/promises";
dns.setServers(["1.1.1.1", "8.8.8.8"]);

dotenv.config();

const email = process.argv[2];
if (!email) {
  console.error('Usage: node scripts/makeAdmin.js <email>');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);

const user = await User.findOneAndUpdate(
  { email: email.toLowerCase() },
  { $set: { role: 'admin' } },
  { new: true }
);

if (!user) {
  console.error(`No user found with email: ${email}`);
} else {
  console.log(`✅ ${user.username} (${user.email}) is now an admin.`);
}

await mongoose.disconnect();
