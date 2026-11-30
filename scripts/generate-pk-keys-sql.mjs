import fs from 'node:fs';
import path from 'node:path';

const questionsDir = path.resolve('src/data/questions');
const outFile = path.resolve('supabase/migrations/002_seed_question_keys.sql');

const files = fs
  .readdirSync(questionsDir)
  .filter((f) => f.endsWith('.ts') && f !== 'index.ts')
  .sort();

const rows = [];

for (const file of files) {
  const src = fs.readFileSync(path.join(questionsDir, file), 'utf8');
  // Split blocks starting at each question object `{ id: '...'`
  const blocks = src.split(/\n\s*\{\s*\n\s*id:\s*'/).slice(1);
  for (const rawBlock of blocks) {
    const idMatch = rawBlock.match(/^([^']+)'/);
    const typeMatch = rawBlock.match(/type:\s*'(multiple-choice|sentence-ordering)'/);
    if (!idMatch || !typeMatch) continue;

    const questionId = idMatch[1];
    const questionType = typeMatch[1];

    if (questionType === 'multiple-choice') {
      const choiceMatch = rawBlock.match(/correctChoiceId:\s*'([^']+)'/);
      if (!choiceMatch) {
        throw new Error(`Missing correctChoiceId for ${questionId} in ${file}`);
      }
      rows.push({
        questionId,
        questionType,
        correctAnswer: JSON.stringify({ selectedChoiceId: choiceMatch[1] }),
      });
    } else {
      const orderMatch = rawBlock.match(/correctOrder:\s*\[([^\]]+)\]/);
      if (!orderMatch) {
        throw new Error(`Missing correctOrder for ${questionId} in ${file}`);
      }
      const slotOrder = [...orderMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
      if (slotOrder.length !== 4) {
        throw new Error(`Invalid correctOrder length for ${questionId} in ${file}`);
      }
      rows.push({
        questionId,
        questionType,
        correctAnswer: JSON.stringify({ slotOrder }),
      });
    }
  }
}

const sqlLines = [
  '-- ============================================================================',
  `-- Auto-generated PK server answer keys from src/data/questions/ (${rows.length} questions)`,
  '-- Run via `npm run pk:sync-keys` whenever questions change.',
  '-- ============================================================================',
  '',
  'insert into public.pk_question_keys (question_id, question_type, correct_answer)',
  'values',
  rows
    .map((r, idx) => {
      const comma = idx === rows.length - 1 ? '' : ',';
      const escapedJson = r.correctAnswer.replace(/'/g, "''");
      return `  ('${r.questionId}', '${r.questionType}', '${escapedJson}'::jsonb)${comma}`;
    })
    .join('\n'),
  'on conflict (question_id) do update',
  '  set question_type = excluded.question_type,',
  '      correct_answer = excluded.correct_answer;',
  '',
];

fs.writeFileSync(outFile, sqlLines.join('\n'), 'utf8');
console.log(`Generated ${rows.length} PK question keys -> ${outFile}`);
