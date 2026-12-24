import { connectDatabase, getDbMode } from '../config/db.js';
import { initializeRepository } from '../store/repository.js';

async function run() {
  const mode = await connectDatabase();
  await initializeRepository();
  console.log(`[Seed Script] Complete using mode: ${getDbMode() || mode}`);
  process.exit(0);
}

run().catch((err) => {
  console.error('[Seed Script] Failed:', err.message);
  process.exit(1);
});
