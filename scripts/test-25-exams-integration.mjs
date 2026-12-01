import { createRequire } from 'node:module';
import fs from 'node:fs';
import esbuild from 'esbuild';

const require = createRequire(import.meta.url);

const out = esbuild.buildSync({
  stdin: {
    contents: `
      import assert from 'node:assert/strict';
      import {
        ALL_GRAMMAR_POINTS,
        ALL_QUESTIONS,
        CURRICULUM_QUESTIONS,
        EXAM25_QUESTIONS,
        GRAMMAR_BY_ID,
        LESSONS,
        getQuestionsForLesson,
        selectComprehensiveQuestions,
      } from './src/data/index.ts';
      import { EXAM25_LESSON_QUESTION_IDS, EXAM25_MAPPING_STATS } from './src/data/questions/exam25Mapping.ts';
      import { evaluateBankSufficiency, samplePkQuestions, toPublicPkQuestion } from './src/lib/pkQuestionSampler.ts';

      // 1. Check total imported 25 exams
      assert.equal(CURRICULUM_QUESTIONS.length, 299);
      assert.equal(EXAM25_QUESTIONS.length, 625);
      assert.equal(ALL_QUESTIONS.length, 924);
      assert.equal(new Set(ALL_QUESTIONS.map(q => q.id)).size, 924);

      const examNumbers = new Set(EXAM25_QUESTIONS.map(q => q.examNumber));
      assert.equal(examNumbers.size, 25);
      for (let e = 1; e <= 25; e++) {
        const qs = EXAM25_QUESTIONS.filter(q => q.examNumber === e);
        assert.equal(qs.length, 25, 'Expected 25 questions in exam ' + e);
      }

      // 2. Check types & sorting invariants
      const mcExam25 = EXAM25_QUESTIONS.filter(q => q.type === 'multiple-choice');
      const soExam25 = EXAM25_QUESTIONS.filter(q => q.type === 'sentence-ordering');
      assert.equal(mcExam25.length, 500);
      assert.equal(soExam25.length, 125);
      for (const q of soExam25) {
        assert.equal(q.chunks.length, 4);
        assert.equal(q.correctOrder.length, 4);
        assert.ok(q.starIndex >= 0 && q.starIndex <= 3);
      }

      // 3. Check mapping integrity (no orphan lessonIds or grammarIds)
      const lessonById = Object.fromEntries(LESSONS.map(l => [l.id, l]));
      for (const q of EXAM25_QUESTIONS) {
        for (const gid of q.grammarIds) {
          assert.ok(GRAMMAR_BY_ID[gid], 'Unknown grammarId: ' + gid + ' on ' + q.id);
        }
        if (q.lessonId) {
          assert.ok(lessonById[q.lessonId], 'Unknown lessonId: ' + q.lessonId + ' on ' + q.id);
        }
      }
      for (const [lid, qids] of Object.entries(EXAM25_LESSON_QUESTION_IDS)) {
        assert.ok(lessonById[lid], 'Unknown mapped lessonId: ' + lid);
        assert.ok(qids.length > 0);
      }

      // 4. Lesson integration keeps original questions + appends mapped ones without duplicates
      for (const lesson of LESSONS) {
        const lqs = getQuestionsForLesson(lesson);
        const ids = lqs.map(q => q.id);
        assert.equal(new Set(ids).size, ids.length, 'Duplicate question in lesson ' + lesson.id);
        for (const origId of lesson.questionIds) {
          assert.ok(ids.includes(origId), 'Missing original question ' + origId + ' in ' + lesson.id);
        }
      }

      // 5. Comprehensive practice mixes both pools cleanly without duplicates
      const comp50 = selectComprehensiveQuestions(ALL_QUESTIONS, { questionLimit: 50, balanceByGrammar: true });
      assert.equal(comp50.length, 50);
      assert.equal(new Set(comp50.map(q => q.id)).size, 50);
      const compExam25Only = selectComprehensiveQuestions(ALL_QUESTIONS, { sources: ['exam25'], questionLimit: 60 });
      assert.equal(compExam25Only.length, 60);
      assert.ok(compExam25Only.every(q => q.id.startsWith('e25-')));

      // 6. PK sampler draws from full 924-question pool & strips answers
      const bankCheck = evaluateBankSufficiency(ALL_QUESTIONS, 50);
      assert.equal(bankCheck.valid, true);
      assert.equal(bankCheck.totalValid, 924);
      const pk50 = samplePkQuestions(ALL_QUESTIONS, 50);
      assert.equal(pk50.length, 50);
      assert.equal(new Set(pk50.map(q => q.id)).size, 50);
      for (const q of pk50) {
        const pub = toPublicPkQuestion(q);
        assert.equal('correctChoiceId' in pub, false);
        assert.equal('correctOrder' in pub, false);
        assert.equal('explanation' in pub, false);
      }

      console.log('PASS: Verified 25 exams (625 Qs), 924 total Qs, mapping integrity, lesson merge, comprehensive randomizer, and PK security.');
      console.log('Mapping stats:', EXAM25_MAPPING_STATS);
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
