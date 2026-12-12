/**
 * One-time script to make all existing skillswap-chat raw uploads public.
 * Run once: node scripts/makeFilesPublic.js
 * Delete this file after running.
 */
import dotenv from 'dotenv';
import cloudinary from '../utils/cloudinary.js';

dotenv.config();

const { resources } = await cloudinary.api.resources({
  type: 'upload',
  resource_type: 'raw',
  prefix: 'skillswap-chat/',
  max_results: 500,
});

console.log(`Found ${resources.length} files`);

let fixed = 0;
for (const r of resources) {
  try {
    await cloudinary.api.update(r.public_id, {
      resource_type: 'raw',
      access_mode: 'public',
    });
    console.log(`✅ ${r.public_id}`);
    fixed++;
  } catch (err) {
    console.error(`❌ ${r.public_id}: ${err.message}`);
  }
}

console.log(`\nDone. ${fixed}/${resources.length} files made public.`);
