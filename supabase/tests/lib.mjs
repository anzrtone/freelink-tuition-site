// Shared helper for the database tests: a fresh in-memory Postgres (PGlite) with a
// stand-in for Supabase's auth schema and roles, then the migrations in order.
// PGlite is not a dependency of the site. Install it locally first (package.json stays unchanged):
//   npm install --no-save @electric-sql/pglite
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const MIGRATIONS = join(here, '..', 'migrations');
const STUB = join(here, 'supabase-stub.sql');

async function loadPGlite() {
  try { return (await import('@electric-sql/pglite')).PGlite; }
  catch {
    console.error('PGlite is not installed. Run:  npm install --no-save @electric-sql/pglite');
    process.exit(2);
  }
}

// upTo: last migration prefix to apply, e.g. '20261203000000' for the baseline only.
export async function freshDb({ upTo = '99999999999999', log = false } = {}) {
  const PGlite = await loadPGlite();
  const db = new PGlite();
  await db.exec(readFileSync(STUB, 'utf8'));
  for (const f of readdirSync(MIGRATIONS).filter(f => f.endsWith('.sql')).sort()) {
    if (f.slice(0, 14) > upTo) break;
    try { await db.exec(readFileSync(join(MIGRATIONS, f), 'utf8')); if (log) console.log('applied', f); }
    catch (e) { console.error('FAILED to apply', f, '\n  ', e.message); process.exit(1); }
  }
  return db;
}
