// Data safety: daily backup of the save file, keeping the newest 14.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { session, check, tempDir, writeData } from './helpers.mjs';

const d = tempDir();
writeData(d, { version: 5, workStatus: 'NOT_CLOCKED_IN', clockedInAt: null, clockedOutAt: null, timeline: [], history: [] });
const dir = join(d, 'backups');
mkdirSync(dir);
// 16 old backups from last year
for (let i = 1; i <= 16; i++) writeFileSync(join(dir, `lifeos-data-2000-01-${String(i).padStart(2, '0')}.json`), '{}');

await session(d, async () => {});
let files = readdirSync(dir).sort();
const t = new Date();
const today = `lifeos-data-${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}.json`;
check("today's backup is created on start", files.includes(today), files.slice(-2).join(', '));
check('only the newest 14 backups are kept (oldest removed)', files.length === 14 && !files.includes('lifeos-data-2000-01-01.json'), `${files.length} files, first ${files[0]}`);

await session(d, async () => {});
files = readdirSync(dir);
check('opening again the same day does not add another backup', files.length === 14);
