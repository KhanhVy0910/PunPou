import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Verify 002_seed_question_keys.sql matches all questions and has >= 50 valid questions
const seedSql = fs.readFileSync(
  path.resolve('supabase/migrations/002_seed_question_keys.sql'),
  'utf8'
);
const keyMatches = [...seedSql.matchAll(/^\s+\('([^']+)',\s*'(multiple-choice|sentence-ordering)',\s*'([^']+)'::jsonb\)/gm)];

assert.ok(keyMatches.length >= 50, `Expected >= 50 keys, got ${keyMatches.length}`);
assert.equal(keyMatches.length, 924, `Expected 924 keys, got ${keyMatches.length}`);

const mcCount = keyMatches.filter((m) => m[2] === 'multiple-choice').length;
const soCount = keyMatches.filter((m) => m[2] === 'sentence-ordering').length;
assert.equal(mcCount, 716, `Expected 716 multiple-choice keys, got ${mcCount}`);
assert.equal(soCount, 208, `Expected 208 sentence-ordering keys, got ${soCount}`);

// Verify unique question IDs and valid JSON answer payloads
const seenIds = new Set();
for (const [, qid, qtype, rawJson] of keyMatches) {
  assert.ok(!seenIds.has(qid), `Duplicate question_id: ${qid}`);
  seenIds.add(qid);
  const parsed = JSON.parse(rawJson.replace(/''/g, "'"));
  if (qtype === 'multiple-choice') {
    assert.ok(['1', '2', '3', '4'].includes(parsed.selectedChoiceId), `Invalid MC key for ${qid}`);
  } else {
    assert.deepEqual([...parsed.slotOrder].sort(), ['1', '2', '3', '4'], `Invalid SO key for ${qid}`);
  }
}

console.log(`PASS: Verified ${keyMatches.length} unique PK answer keys (${mcCount} MC, ${soCount} SO).`);
