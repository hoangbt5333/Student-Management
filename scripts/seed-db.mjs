import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ALLOWED_COLLECTIONS = [
  'students',
  'classes',
  'teachers',
  'subjects',
  'grades',
  'courses',
  'users',
];

async function main() {
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    console.error('Error: DATABASE_URL environment variable is not set.');
    process.exit(1);
  }

  const force = process.argv.includes('--force');
  const dbPath = resolve(process.cwd(), 'db.json');
  const db = JSON.parse(readFileSync(dbPath, 'utf-8'));

  const sql = neon(databaseUrl);

  await sql`
    CREATE TABLE IF NOT EXISTS records (
      collection TEXT NOT NULL,
      id TEXT NOT NULL,
      data JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (collection, id)
    )
  `;

  let totalInserted = 0;

  for (const collection of ALLOWED_COLLECTIONS) {
    const items = Array.isArray(db[collection]) ? db[collection] : [];
    if (items.length === 0) continue;

    const collections = items.map(() => collection);
    const ids = items.map((item, idx) => String(item.id ?? `${collection}-${idx + 1}`));
    const payloads = items.map((item, idx) => JSON.stringify({ ...item, id: ids[idx] }));

    if (force) {
      await sql`
        INSERT INTO records (collection, id, data)
        SELECT * FROM unnest(${collections}::text[], ${ids}::text[], ${payloads}::jsonb[])
        ON CONFLICT (collection, id) DO UPDATE SET data = EXCLUDED.data
      `;
    } else {
      await sql`
        INSERT INTO records (collection, id, data)
        SELECT * FROM unnest(${collections}::text[], ${ids}::text[], ${payloads}::jsonb[])
        ON CONFLICT (collection, id) DO NOTHING
      `;
    }

    totalInserted += items.length;
    console.log(`Seeded ${items.length} items into "${collection}"`);
  }

  console.log(
    `Done! Processed ${totalInserted} records (${force ? 'overwrite' : 'skip existing'}).`,
  );
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
