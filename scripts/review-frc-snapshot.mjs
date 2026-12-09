import { readFile } from 'node:fs/promises';
import { reviewSnapshot } from './frc-calendar.mjs';

try {
  const [snapshotPath, competitionsPath, ...extra] = process.argv.slice(2);
  if (!snapshotPath || !competitionsPath || extra.length) {
    throw new Error('Usage: node scripts/review-frc-snapshot.mjs FRC.json competitions.json');
  }
  const [snapshot, competitions] = await Promise.all(
    [snapshotPath, competitionsPath].map(async path => {
      const buffer = await readFile(path);
      const encoding = buffer[0] === 0xff && buffer[1] === 0xfe ? 'utf16le' : 'utf8';
      return JSON.parse(buffer.toString(encoding).replace(/^\uFEFF/, ''));
    })
  );
  console.log(JSON.stringify({ scope: snapshot.scope, proposals: reviewSnapshot(snapshot, competitions) }, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
