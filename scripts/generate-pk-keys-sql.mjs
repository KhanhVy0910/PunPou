import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(path.resolve('package.json'));
const esbuild = require('esbuild');

const outFile = path.resolve('supabase/migrations/002_seed_question_keys.sql');

const compiled = esbuild.buildSync({
  stdin: {
    contents: `export { ALL_QUESTIONS } from './src/data/questions/index.ts';`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
});

const mod = { exports: {} };
new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(require, mod, mod.exports);

const verifiedQuestions = mod.exports.ALL_QUESTIONS.filter(
  (q) => q.verificationStatus !== 'needs_review' && q.isActive !== false
);

const rows = verifiedQuestions.map((q) => {
  if (q.type === 'multiple-choice') {
    return {
      questionId: q.id,
      questionType: q.type,
      correctAnswer: JSON.stringify({ selectedChoiceId: q.correctChoiceId }),
    };
  }
  return {
    questionId: q.id,
    questionType: q.type,
    correctAnswer: JSON.stringify({ slotOrder: q.correctOrder }),
  };
});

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
