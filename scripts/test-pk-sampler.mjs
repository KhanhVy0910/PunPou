import { createRequire } from 'node:module';
import esbuild from 'esbuild';

const require = createRequire(import.meta.url);

const out = esbuild.buildSync({
  stdin: {
    contents: `
      import assert from 'node:assert/strict';
      import { ALL_QUESTIONS, CURRICULUM_QUESTIONS } from './src/data/questions/index.ts';
      import {
        evaluateBankSufficiency,
        PK_QUESTION_COUNT_OPTIONS,
        samplePkQuestions,
        toPublicPkQuestion,
      } from './src/lib/pkQuestionSampler.ts';

      const currCheck = evaluateBankSufficiency(CURRICULUM_QUESTIONS);
      assert.equal(currCheck.valid, true);
      assert.equal(currCheck.totalValid, 299);
      assert.equal(currCheck.multipleChoiceCount, 216);
      assert.equal(currCheck.sentenceOrderingCount, 83);

      const check = evaluateBankSufficiency(ALL_QUESTIONS);
      assert.equal(check.valid, true);
      assert.equal(check.totalValid, 924);
      assert.equal(check.multipleChoiceCount, 716);
      assert.equal(check.sentenceOrderingCount, 208);

      for (const count of PK_QUESTION_COUNT_OPTIONS) {
        const subCheck = evaluateBankSufficiency(ALL_QUESTIONS, count);
        assert.equal(subCheck.valid, true);
        const sampled = samplePkQuestions(ALL_QUESTIONS, count);
        assert.equal(sampled.length, count);
        assert.equal(new Set(sampled.map(q => q.id)).size, count);
      }

      const sampled50 = samplePkQuestions(ALL_QUESTIONS, 50);
      assert.equal(sampled50.filter(q => q.type === 'multiple-choice').length, 35);
      assert.equal(sampled50.filter(q => q.type === 'sentence-ordering').length, 15);

      const small = evaluateBankSufficiency(ALL_QUESTIONS.slice(0, 49));
      assert.equal(small.valid, false);
      assert.throws(() => samplePkQuestions(ALL_QUESTIONS.slice(0, 49), 50), /INSUFFICIENT_QUESTION_BANK/);

      for (const q of sampled50) {
        const pub = toPublicPkQuestion(q);
        assert.equal('correctChoiceId' in pub, false);
        assert.equal('correctOrder' in pub, false);
        assert.equal('explanation' in pub, false);
      }
      console.log('PASS: PK 20-50 question sampler, uniqueness, sufficiency guard, and answer-stripping verified.');
    `,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
});

const fn = new Function('require', 'module', 'exports', out.outputFiles[0].text);
const mod = { exports: {} };
fn(require, mod, mod.exports);
