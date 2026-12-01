import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(path.resolve('package.json'));
const esbuild = require('esbuild');

const SOURCE_MD_PATH = path.resolve(
  'doc/data punpou N3/bo_25_de_ngu_phap_jlpt_n3_dap_an_va_giai_thich.md'
);
const REPORT_CSV_PATH = path.resolve('doc/data punpou N3/exam25_mapping_report.csv');
const OUT_TS_QUESTIONS = path.resolve('src/data/questions/exam25Questions.ts');
const OUT_TS_MAPPING = path.resolve('src/data/questions/exam25Mapping.ts');
const OUT_SQL_CATALOG = path.resolve('supabase/migrations/005_seed_curriculum_catalog.sql');
const OUT_SQL_EXAM_CHUNKS = [
  { file: path.resolve('supabase/migrations/006_seed_25_exams_01_to_05.sql'), label: 'Exams 01-05 (Questions 1-125)' },
  { file: path.resolve('supabase/migrations/007_seed_25_exams_06_to_10.sql'), label: 'Exams 06-10 (Questions 126-250)' },
  { file: path.resolve('supabase/migrations/008_seed_25_exams_11_to_15.sql'), label: 'Exams 11-15 (Questions 251-375)' },
  { file: path.resolve('supabase/migrations/009_seed_25_exams_16_to_20.sql'), label: 'Exams 16-20 (Questions 376-500)' },
  { file: path.resolve('supabase/migrations/010_seed_25_exams_21_to_25_and_links.sql'), label: 'Exams 21-25 (Questions 501-625) & Concept Links' },
];

// Load existing curriculum data cleanly via esbuild (no manual regex scraping)
function loadExistingCurriculum() {
  const out = esbuild.buildSync({
    stdin: {
      contents: `
        export { LESSONS, ALL_GRAMMAR_POINTS, ALL_QUESTIONS } from './src/data/index.ts';
      `,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
  });

  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out.outputFiles[0].text)(require, mod, mod.exports);
  return mod.exports;
}

// ============================================================================
// Text & Furigana Helpers (preserve original Japanese text & furigana)
// ============================================================================

function stripInlineFurigana(text) {
  return text.replace(
    /([一-龯々〆ヶ０-９0-9a-zA-ZＡ-Ｚａ-ｚ％%]+)\(([ぁ-んァ-ヶー・]+)\)/g,
    '$1'
  );
}

function convertInlineToKana(text) {
  return text.replace(/([一-龯々〆ヶ０-９0-9％%]+)\(([ぁ-んァ-ヶー・]+)\)/g, '$2');
}

function sqlLiteral(val) {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  return "'" + String(val).replace(/'/g, "''") + "'";
}

function sqlJsonb(obj) {
  return sqlLiteral(JSON.stringify(obj)) + '::jsonb';
}

function csvCell(val) {
  const s = String(val ?? '');
  return '"' + s.replace(/"/g, '""') + '"';
}

// ============================================================================
// Grammar Concept Mapping Rules (Strict: based on tested grammar structure + answer)
// ============================================================================

const GRAMMAR_RULES = [
  // ---- 時間・場面・推移 ----
  {
    name: '～うちに / ～ないうちに / ～うちは',
    ids: ['skm-g01', 'sm-w6-d3-d'],
    test: (g, ans) =>
      (/うちに|ないうちに|うちは/.test(g) || /うちに|うちは/.test(ans)) &&
      !/そのうちに/.test(g),
  },
  {
    name: '～てからでないと / ～てからでなければ',
    ids: ['skm-g02'],
    test: (g, ans) => /てからでないと|てからでなければ/.test(g) || /からでないと|からでなければ/.test(ans),
  },
  {
    name: '～ところに / ところへ / ところを',
    ids: ['skm-g03'],
    test: (g) => /ところに|ところへ|ところを/.test(g) && !/ところだった/.test(g),
  },
  {
    name: 'Vる + ところだった',
    ids: ['sm-w6-d3-b'],
    test: (g, ans) => /ところだった/.test(g) || /ところだった/.test(ans),
  },
  {
    name: 'Vた + ところ',
    ids: ['sm-w6-d3-a'],
    test: (g, ans) =>
      /(?:Vた|た)\s*\+?\s*ところ(?:[：:。\s]|$)/.test(g) ||
      (/ところ/.test(ans) && /sau khi|kết quả|phát hiện/i.test(g) && !/ところだった|今のところ|細かいところ/.test(g)),
  },
  {
    name: 'Vて + はじめて',
    ids: ['sm-w6-d3-c'],
    test: (g, ans) => /て\s*\+?\s*はじめて|てはじめて|いただいてはじめて/.test(g) || /はじめて/.test(ans),
  },
  {
    name: '～とおり(に) / ～どおり(に)',
    ids: ['skm-g04'],
    test: (g) => /とおり|どおり/.test(g) && !/どこにだって/.test(g),
  },
  {
    name: '～たびに',
    ids: ['skm-g06'],
    test: (g, ans) => /たび\(に\)|たびに/.test(g) || /たびに/.test(ans),
  },
  {
    name: '～ば～ほど',
    ids: ['skm-g07', 'sm-w4-d3-c'],
    test: (g) => /ば.*ほど/.test(g),
  },
  {
    name: '～ほど (càng..càng)',
    ids: ['skm-g08', 'sm-w4-d3-b'],
    test: (g) => /ほど/.test(g) && /càng.*càng|tỷ lệ/.test(g) && !/ば.*ほど/.test(g),
  },
  {
    name: '～ついでに',
    ids: ['skm-g09'],
    test: (g, ans) => /ついでに/.test(g) || /ついでに/.test(ans),
  },

  // ---- 程度・限定・比較 ----
  {
    name: '～くらい…はない / ほど…はない',
    ids: ['skm-g11', 'sm-w4-d3-d'],
    test: (g) => /(くらい|ぐらい|ほど).*(はない|いない|少ない)/.test(g),
  },
  {
    name: '～くらいなら / ～ぐらいなら',
    ids: ['skm-g12'],
    test: (g, ans) => /くらいなら|ぐらいなら/.test(g) || /くらいなら|ぐらいなら/.test(ans),
  },
  {
    name: '～くらい / ぐらい / ほど (mức độ)',
    ids: ['skm-g10', 'sm-w4-d3-a'],
    test: (g, ans) =>
      (/(くらい|ぐらい|ほど)/.test(g) &&
        /(mức độ|đến mức|ước lượng|cỡ|khoảng|cực lớn|không tưởng|không xứng|không đáng)/.test(g) &&
        !/(はない|いない|少ない|なら|càng)/.test(g)) ||
      /^(?:1|2|3|4)\.\s*(?:くらい|ぐらい|できないほど|比べものにならないぐらい)/.test(ans),
  },
  {
    name: '～に限る',
    ids: ['skm-g13'],
    test: (g) => /に限る|にかぎる/.test(g) && !/とは限らない|とはかぎらない/.test(g),
  },
  {
    name: '～に対して',
    ids: ['skm-g14', 'sm-w5-d1-d'],
    test: (g, ans) => /に対して|に対し|に対する/.test(g) || /に対して/.test(ans),
  },
  {
    name: '～反面',
    ids: ['skm-g15'],
    test: (g, ans) => /反面|半面/.test(g) || /反面|半面/.test(ans),
  },
  {
    name: '～一方 (đối chiếu)',
    ids: ['skm-g16'],
    test: (g) =>
      /一方/.test(g) && /(mặt khác|song song|trái lại|đồng thời)/.test(g) && !/一方だ/.test(g),
  },
  {
    name: '～というより',
    ids: ['skm-g17', 'sm-w2-d5-a'],
    test: (g, ans) => /というより/.test(g) || /というより/.test(ans),
  },
  {
    name: '～かわりに',
    ids: ['skm-g18', 'sm-w4-d2-c'],
    test: (g, ans) =>
      (/かわりに|代わりに/.test(g) || /かわりに|代わりに/.test(ans)) &&
      !/にかわって|に代わって/.test(g),
  },
  {
    name: '～にかわって',
    ids: ['sm-w4-d2-d'],
    test: (g, ans) => /にかわって|に代わって|にかわり/.test(g) || /にかわって|に代わって/.test(ans),
  },
  {
    name: '～に比べて / に比べ / と比べると',
    ids: ['sm-w5-d1-c'],
    test: (g, ans) =>
      /に比べて|に比べ|にくらべて|にくらべ|と比べると/.test(g) || /に比べ|と比べると/.test(ans),
  },
  {
    name: '～はもちろん',
    ids: ['sm-w5-d1-a'],
    test: (g, ans) => /はもちろん|はもとより/.test(g) || /はもちろん/.test(ans),
  },
  {
    name: '～ばかりか',
    ids: ['sm-w5-d1-b'],
    test: (g, ans) => /ばかりか|ばかりでなく/.test(g) || /ばかりか|ばかりでなく/.test(ans),
  },

  // ---- 理由・原因 ----
  {
    name: '～によって (chủ thể bị động)',
    ids: ['skm-g20', 'sm-w2-d2-d'],
    test: (g) => /によって|により|による/.test(g) && /bị động/.test(g),
  },
  {
    name: '～によって / による / によっては',
    ids: ['skm-g05', 'sm-w2-d2-d'],
    test: (g) => /(によって|により|による|によっては)/.test(g) && !/bị động/.test(g),
  },
  {
    name: '～ため(に)',
    ids: ['skm-g19'],
    test: (g) => /ため\(に\)|ために/.test(g) && !/そのため/.test(g),
  },
  {
    name: 'そのため(に)',
    ids: ['sm-w4-d6-b'],
    test: (g, ans) => /そのため/.test(g) || /そのため/.test(ans),
  },
  {
    name: '～ことから',
    ids: ['skm-g21'],
    test: (g, ans) => /ことから/.test(g) || /ことから/.test(ans),
  },
  {
    name: '～おかげで',
    ids: ['skm-g22', 'sm-w4-d2-a'],
    test: (g, ans) => /おかげで|おかげだ/.test(g) || /おかげで/.test(ans),
  },
  {
    name: '～せいで / せいか / せいだ',
    ids: ['skm-g23', 'sm-w4-d2-b'],
    test: (g, ans) => /せいで|せいか|せいだ/.test(g) || /せいで|せいか/.test(ans),
  },
  {
    name: '～ものだから',
    ids: ['skm-g24'],
    test: (g, ans) => /ものだから|もんだから/.test(g) || /ものだから|もんだから/.test(ans),
  },
  {
    name: 'だって～んだもん / もん',
    ids: ['sm-w4-d5-d'],
    test: (g, ans) => /だもん|んだもの|だって.*もの|\+ もん/.test(g) || /だもん|んだもん|安いもん/.test(ans),
  },

  // ---- 条件・仮定 ----
  {
    name: 'もし～ていたなら',
    ids: ['sm-w6-d1-a'],
    test: (g) => /もし.*なら|ていたなら|なかったなら/.test(g) && /trái thực tế|quá khứ/.test(g),
  },
  {
    name: '～としても / としたって',
    ids: ['sm-w6-d1-b'],
    test: (g, ans) => /としても|としたって/.test(g) || /としても|としたって/.test(ans),
  },
  {
    name: 'もしも～なら / もし～なら',
    ids: ['skm-g25', 'sm-w6-d1-c'],
    test: (g) => /(もしも|もし.*なら|もし \+ A)/.test(g) && !/trái thực tế/.test(g) && !/としても/.test(g),
  },
  {
    name: '～ては / では / のでは (hậu quả xấu)',
    ids: ['skm-g26'],
    test: (g) =>
      /(Vては|Vていては|ていては|ては\s*\/\s*では|Nでは|Aくては|のでは).*(xấu|không được|hậu quả|không chịu|tốt|không thể)/.test(g),
  },
  {
    name: '～さえ～ば',
    ids: ['skm-g27'],
    test: (g) => /さえ.*ば/.test(g),
  },
  {
    name: 'Nさえ / Nでさえ',
    ids: ['sm-w2-d1-c'],
    test: (g) => /(N|で)さえ|さえ/.test(g) && !/さえ.*ば/.test(g) && /ngay cả|thậm chí/.test(g),
  },
  {
    name: 'たとえ～ても / でも',
    ids: ['skm-g28', 'sm-w5-d5-a'],
    test: (g, ans) => /たとえ.*(ても|でも)/.test(g) || /たとえ/.test(ans),
  },
  {
    name: 'Vたら',
    ids: ['skm-g29'],
    test: (g) =>
      /(V1?たら|～たら)/.test(g) &&
      !/たらいい|たらどう|たらよかった|たら.*のに|としたら|もしかしたら|といったら|と思ったら/.test(g),
  },

  // ---- 伝聞・推測・否定・わけ・こと ----
  {
    name: '～ということだ',
    ids: ['skm-g30', 'sm-w4-d4-b'],
    test: (g) =>
      /ということだ|ということ/.test(g) &&
      /(nghe nói|có nghĩa là|truyền đạt)/.test(g) &&
      !/っていうのは/.test(g),
  },
  {
    name: '～といわれている',
    ids: ['skm-g31'],
    test: (g, ans) => /といわれている|と言われている/.test(g) || /といわれている|と言われている/.test(ans),
  },
  {
    name: '～とか',
    ids: ['skm-g32'],
    test: (g, ans) =>
      (/～とか|(\+ とか)|とか[：:]|るとか|とかなんとか/.test(g) &&
        /nghe nói|ví dụ|chẳng hạn|mơ hồ|chắc chắn/.test(g)) ||
      /とかなんとか/.test(ans),
  },
  {
    name: '～って / んだって (truyền đạt)',
    ids: ['skm-g33', 'sm-w4-d5-c'],
    test: (g) =>
      /(んだって|んですって|～って|だってこと|だということ)/.test(g) &&
      /(nghe nói|truyền đạt|khẩu ngữ)/.test(g) &&
      !/って \(/.test(g),
  },
  {
    name: '～はずだ / はずがない',
    ids: ['skm-g35'],
    test: (g, ans) => /はずだ|はずがない|はずが/.test(g) || /はず/.test(ans),
  },
  {
    name: '～わけだ',
    ids: ['sm-w6-d4-a'],
    test: (g) => /わけだ/.test(g) && !/わけでは|わけじゃ|わけが|わけには|というわけ/.test(g),
  },
  {
    name: '～わけがない / わけはない',
    ids: ['skm-g36', 'sm-w6-d4-c'],
    test: (g, ans) => /わけがない|わけはない/.test(g) || /わけがない|わけはない/.test(ans),
  },
  {
    name: '必ずしも～とは限らない',
    ids: ['skm-g37', 'sm-w5-d5-c'],
    test: (g, ans) => /必ずしも|とは限らない|とはかぎらない/.test(g) || /限らない|かぎらない/.test(ans),
  },
  {
    name: '～わけではない / わけじゃない / わけでもない',
    ids: ['skm-g38', 'sm-w6-d4-b'],
    test: (g, ans) =>
      /わけではない|わけじゃない|わけでもない|わけでは/.test(g) ||
      /わけではない|わけじゃない/.test(ans),
  },
  {
    name: '～わけにはいかない',
    ids: ['sm-w6-d4-d'],
    test: (g, ans) => /わけにはいかない|わけにもいかない/.test(g) || /わけにはいかない|わけにもいかない/.test(ans),
  },
  {
    name: '～ないことはない / ないこともない',
    ids: ['skm-g39', 'sm-w6-d2-d'],
    test: (g) => /ないことはない|ないこともない/.test(g),
  },
  {
    name: '～ないではいられない / ずにはいられない',
    ids: ['skm-g40'],
    test: (g, ans) =>
      /ないではいられない|ずにはいられない/.test(g) || /ずにはいられない|ないではいられない/.test(ans),
  },
  {
    name: '～ことは～が',
    ids: ['skm-g41', 'sm-w6-d2-c'],
    test: (g) => /ことは.*が/.test(g),
  },

  // ---- 希望・許可・命令・助言・習慣 ----
  {
    name: '～てほしい / てほしくない / てもらいたい',
    ids: ['skm-g42'],
    test: (g, ans) =>
      /てほしい|てほしくない|てもらいたい|ないでほしい/.test(g) ||
      /てほしい|てほしくない|てもらいたい/.test(ans),
  },
  {
    name: '～(さ)せてください / いただきたい / もらいたい',
    ids: ['skm-g43', 'sm-w1-d1-c'],
    test: (g) => /(させてもら|させていただ|させてほし|させてくださ|させてもらえ)/.test(g),
  },
  {
    name: '～たらいいなあ / といいなあ / ばいいなあ',
    ids: ['skm-g44', 'sm-w5-d3-a'],
    test: (g) => /たらいい|といいな|ばいいなあ/.test(g),
  },
  {
    name: '～ばよかった / たらよかった',
    ids: ['skm-g45', 'sm-w5-d3-b'],
    test: (g) => /ばよかった|たらよかった/.test(g),
  },
  {
    name: '～ば / たら…のに',
    ids: ['sm-w5-d3-c'],
    test: (g) => /(ば|たら).*のに/.test(g) && /tiếc/.test(g),
  },
  {
    name: '命令形・禁止形',
    ids: ['skm-g46'],
    test: (g) =>
      /thể mệnh lệnh|thể cấm đoán|命令形|禁止形/.test(g) && !/と言われる|注意される/.test(g),
  },
  {
    name: '～こと (mệnh lệnh/quy định)',
    ids: ['skm-g47'],
    test: (g) =>
      /(Vる|Vない|～)\s*\+?\s*こと\s*[:：]/.test(g) &&
      /(quy định|mệnh lệnh|thông báo)/.test(g) &&
      !/ことになっている/.test(g),
  },
  {
    name: '～べき / べきだ / べきではない',
    ids: ['skm-g48'],
    test: (g, ans) => /べき/.test(g) || /べき/.test(ans),
  },
  {
    name: '～たらどうか',
    ids: ['skm-g49'],
    test: (g, ans) => /たらどう/.test(g) || /たらどう/.test(ans),
  },
  {
    name: '～ことにしている',
    ids: ['skm-g50', 'sm-w6-d2-b'],
    test: (g, ans) => /ことにしている/.test(g) || /ことにしている/.test(ans),
  },
  {
    name: '～ことになっている / ことになります',
    ids: ['sm-w6-d2-a'],
    test: (g, ans) => /ことになっている|ことになっています/.test(g) || /ことになっている/.test(ans),
  },
  {
    name: '～ようにする / ようにしている',
    ids: ['skm-g51', 'sm-w1-d4-a'],
    test: (g, ans) => /ようにする|ようにしている/.test(g) || /ようにする|ようにしている/.test(ans),
  },
  {
    name: '～ようとする',
    ids: ['skm-g52', 'sm-w1-d6-b'],
    test: (g, ans) => /ようとする|ようとした/.test(g) || /ようとする|ようとした/.test(ans),
  },

  // ---- Sou Matome specific points ----
  {
    name: 'V受身 (bị động)',
    ids: ['sm-w1-d1-a'],
    test: (g) => /bị động/.test(g) && !/gây phiền|phiền/.test(g) && !/によって/.test(g),
  },
  {
    name: '(Nに) V受身 (bị động gây phiền)',
    ids: ['sm-w1-d1-b'],
    test: (g) => /bị động.*phiền/.test(g),
  },
  {
    name: 'Vないと / なくちゃ',
    ids: ['sm-w1-d2-a'],
    test: (g) => /ないと|なくちゃ|なきゃ/.test(g) && /phải/.test(g),
  },
  {
    name: 'Vちゃう / じゃう (てしまう)',
    ids: ['sm-w1-d2-b'],
    test: (g) => /ちゃう|じゃう|てしまう|ちゃいけない/.test(g) && /(rút gọn|lỡ|hoàn toàn|văn nói)/.test(g),
  },
  {
    name: 'Vとく / どく (ておく)',
    ids: ['sm-w1-d2-c'],
    test: (g) => /とく|どく|ておく/.test(g) && /(rút gọn|trước|sẵn|nguyên)/.test(g),
  },
  {
    name: '～みたいだ / みたいに / みたいな',
    ids: ['sm-w1-d3-a'],
    test: (g) => /みたい/.test(g) && !/まるで/.test(g),
  },
  {
    name: 'Nらしい',
    ids: ['sm-w1-d3-b'],
    test: (g) => /らしい/.test(g) && !/っぽい|みたい/.test(g),
  },
  {
    name: '～っぽい',
    ids: ['sm-w1-d3-c'],
    test: (g, ans) => /っぽい/.test(g) || /っぽい/.test(ans),
  },
  {
    name: '～ように (mục tiêu)',
    ids: ['sm-w1-d4-b'],
    test: (g) =>
      /(Vる|Vない).*ように/.test(g) &&
      /mục tiêu|để mà|để cho|để không|để đạt/.test(g) &&
      !/ようにする|ようになる|ように言う/.test(g),
  },
  {
    name: '～ようになる / ようになった / ようになっている',
    ids: ['sm-w1-d4-c'],
    test: (g, ans) =>
      /ようになる|ようになった|ようになっている/.test(g) ||
      /ようになる|ようになっている/.test(ans),
  },
  {
    name: '～ように (theo như...)',
    ids: ['sm-w1-d5-a'],
    test: (g) => /ように/.test(g) && /(theo như|như dưới đây|giống như)/.test(g) && !/とおり/.test(g),
  },
  {
    name: 'Vる/Vないように (nhắc nhở / nhờ vả)',
    ids: ['sm-w1-d5-b'],
    test: (g) => /ないように/.test(g) && /nhắc|khuyên|đừng/.test(g),
  },
  {
    name: '～ますように (cầu nguyện)',
    ids: ['sm-w1-d5-c'],
    test: (g) => /ますように|ませんように/.test(g) || (/ように/.test(g) && /cầu nguyện|ước/.test(g)),
  },
  {
    name: 'V(ý hướng) + と思う',
    ids: ['sm-w1-d6-a'],
    test: (g) => /ようと思|おうと思|なろうと思/.test(g),
  },
  {
    name: 'V(ý hướng) + としない / とはしない',
    ids: ['sm-w1-d6-c'],
    test: (g, ans) => /ようとしない|おうとしない|とはしない/.test(g) || /ようとしない|とはしない/.test(ans),
  },
  {
    name: '～ばかり / てばかりいる',
    ids: ['sm-w2-d1-a'],
    test: (g) => /ばかり/.test(g) && !/ばかりか|ばかりでなく|ばかりに/.test(g),
  },
  {
    name: '～だけしか～ない / しか～ない',
    ids: ['sm-w2-d1-b'],
    test: (g) => /だけしか|しか.*ない/.test(g),
  },
  {
    name: '～こそ / からこそ',
    ids: ['sm-w2-d1-d'],
    test: (g, ans) => /こそ|からこそ/.test(g) || /こそ/.test(ans),
  },
  {
    name: '～に関して / に関する',
    ids: ['sm-w2-d2-a'],
    test: (g, ans) => /に関して|に関する|に関し/.test(g) || /に関して|に関する/.test(ans),
  },
  {
    name: '～について / についての',
    ids: ['sm-w2-d2-b'],
    test: (g) => /について|についての/.test(g) && !/に関して/.test(g),
  },
  {
    name: '～によれば / によると',
    ids: ['sm-w2-d2-c'],
    test: (g, ans) => /によれば|によると/.test(g) || /によれば|によると/.test(ans),
  },
  {
    name: 'Aい/な + さ',
    ids: ['sm-w2-d3-a'],
    test: (g) => /(\+ さ|～さ)/.test(g) && /danh từ hóa/.test(g),
  },
  {
    name: 'Aい/な + み',
    ids: ['sm-w2-d3-b'],
    test: (g) => /(\+ み|～み)/.test(g) && /(danh từ hóa|biến tính từ thành danh từ)/.test(g),
  },
  {
    name: 'N1 という N2 / ということ',
    ids: ['sm-w2-d4-a'],
    test: (g) =>
      /(という\s*N|っていう|\+ という \+|って \+ N)/.test(g) &&
      /(gọi là|tên là|giải thích cụ thể|mang tên|rút gọn)/.test(g),
  },
  {
    name: '～というのは / っていうのは / って (định nghĩa/chủ đề)',
    ids: ['sm-w2-d4-b'],
    test: (g) =>
      /というのは|っていうのは|っていう|って \(/.test(g) && /(định nghĩa|chủ đề|thân mật của という)/.test(g),
  },
  {
    name: '～といっても',
    ids: ['sm-w2-d5-b'],
    test: (g, ans) =>
      (/といっても|と言っても/.test(g) || /といっても|と言っても/.test(ans)) &&
      !/何と言っても|なんといっても/.test(g + ' ' + ans),
  },
  {
    name: '～というと / といえば / といったら',
    ids: ['sm-w2-d5-c'],
    test: (g, ans) => /というと|といえば|といったら/.test(g) || /というと|といえば|といったら/.test(ans),
  },
  {
    name: 'Vてごらん',
    ids: ['sm-w2-d6-a'],
    test: (g, ans) => /てごらん|ごらんなさい/.test(g) || /ごらん/.test(ans),
  },
  {
    name: '～ように言う / 頼む / 注意する',
    ids: ['sm-w2-d6-b'],
    test: (g) => /ように.*(言う|頼む|注意)/.test(g),
  },
  {
    name: '～と言われる / 注意される',
    ids: ['sm-w2-d6-c'],
    test: (g) => /と言われる|注意される/.test(g),
  },
  {
    name: '～てくれ / ないでくれ + と頼まれる',
    ids: ['sm-w2-d6-d'],
    test: (g) => /てくれ|ないでくれ/.test(g),
  },
  {
    name: 'Nにとって',
    ids: ['sm-w4-d1-a'],
    test: (g, ans) => /にとって/.test(g) || /にとって/.test(ans),
  },
  {
    name: '～わりに / わりには',
    ids: ['sm-w4-d1-b'],
    test: (g, ans) => /わりに|わりには/.test(g) || /わりに/.test(ans),
  },
  {
    name: '～くせに',
    ids: ['sm-w4-d1-c'],
    test: (g, ans) => /くせに/.test(g) || /くせに/.test(ans),
  },
  {
    name: '～など / なんか / なんて',
    ids: ['sm-w4-d1-d'],
    test: (g) =>
      /(か \+ なんか|N \+ なんか|N \+ など|N \+ なんて|かなんか)/.test(g) &&
      /(đại loại|coi nhẹ|coi thường|đánh giá thấp|liệt kê|ví dụ)/.test(g),
  },
  {
    name: 'Vることはない',
    ids: ['sm-w4-d4-a'],
    test: (g) => /ことはない/.test(g) && /không cần|không có chuyện|không có khả năng/.test(g),
  },
  {
    name: 'Vる / Vない + ことだ',
    ids: ['sm-w4-d4-c'],
    test: (g) => /(Vる|Vない|～)\s*\+?\s*ことだ/.test(g) && /khuyên|nên/.test(g),
  },
  {
    name: 'どんなに / なんと…ことか',
    ids: ['sm-w4-d4-d'],
    test: (g) => /ことか/.test(g) && /(cảm thán|biết bao)/.test(g),
  },
  {
    name: '～だっけ / たっけ',
    ids: ['sm-w4-d5-a'],
    test: (g, ans) => /だっけ|たっけ/.test(g) || /だっけ|たっけ/.test(ans),
  },
  {
    name: '～しかない',
    ids: ['sm-w4-d5-b'],
    test: (g, ans) => /しかない/.test(g) || /しかない/.test(ans),
  },
  {
    name: 'つまり',
    ids: ['sm-w4-d6-a'],
    test: (g, ans) => /つまり/.test(g) || /つまり/.test(ans),
  },
  {
    name: 'その結果',
    ids: ['sm-w4-d6-c'],
    test: (g, ans) => /その結果/.test(g) || /その結果/.test(ans),
  },
  {
    name: 'なぜなら(ば) / なぜかというと',
    ids: ['sm-w4-d6-d'],
    test: (g, ans) => /なぜなら|なぜかというと/.test(g) || /なぜなら|なぜかというと/.test(ans),
  },
  {
    name: 'Vます + 上げる / 上がる',
    ids: ['sm-w5-d2-a'],
    test: (g) => /上げる|上がる|あがる|あげる/.test(g) && /hoàn thành|động từ ghép/.test(g),
  },
  {
    name: 'Vます + 切る / 切れる / 切れない',
    ids: ['sm-w5-d2-b'],
    test: (g) => /(切る|切れる|切れない|分かり切る)/.test(g) && /(hết|tột cùng|hiển nhiên|rõ ràng|động từ ghép)/.test(g),
  },
  {
    name: 'Vます + かける / かけ',
    ids: ['sm-w5-d2-c'],
    test: (g) => /(Vます \+ かける|かけのN|かけだ)/.test(g),
  },
  {
    name: 'Vます + たて',
    ids: ['sm-w5-d2-d'],
    test: (g) => /たて/.test(g) && /vừa mới/.test(g),
  },
  {
    name: '～かな(あ)',
    ids: ['sm-w5-d3-d'],
    test: (g) => /かなあ|かな\(あ\)|かな[：:]/.test(g),
  },
  {
    name: 'Nまで / Vまで (giới hạn)',
    ids: ['sm-w5-d4-a'],
    test: (g) => /(\+ まで|V.*まで)/.test(g) && /(cho đến khi|đến tận|hạn mức|liên tục)/.test(g),
  },
  {
    name: 'Nまで (ngay cả)',
    ids: ['sm-w5-d4-b'],
    test: (g) => /まで/.test(g) && /(cả N cũng|ngay cả)/.test(g),
  },
  {
    name: 'N1からN2にかけて',
    ids: ['sm-w5-d4-c'],
    test: (g, ans) => /にかけて/.test(g) || /にかけて/.test(ans),
  },
  {
    name: 'Nにおいて / における',
    ids: ['sm-w5-d4-d'],
    test: (g, ans) => /において|における|においては/.test(g) || /において|における/.test(ans),
  },
  {
    name: 'もしかすると / もしかしたら',
    ids: ['sm-w5-d5-b'],
    test: (g, ans) => /もしかすると|もしかしたら/.test(g) || /もしかすると|もしかしたら/.test(ans),
  },
  {
    name: 'まるで～ようだ / みたいだ',
    ids: ['sm-w5-d5-d'],
    test: (g, ans) => /まるで/.test(g) || /まるで/.test(ans),
  },
  {
    name: 'だけど',
    ids: ['sm-w5-d6-a'],
    test: (g, ans) => /^だけど|liên từ.*だけど/.test(g) || /^[1-4]\.\s*だけど$/.test(ans),
  },
  {
    name: 'ですから',
    ids: ['sm-w5-d6-b'],
    test: (g, ans) => /^ですから|liên từ.*ですから/.test(g) || /^[1-4]\.\s*ですから$/.test(ans),
  },
  {
    name: 'ところが',
    ids: ['sm-w5-d6-c'],
    test: (g, ans) => /ところが/.test(g) || /ところが/.test(ans),
  },
  {
    name: 'ところで',
    ids: ['sm-w5-d6-d'],
    test: (g, ans) => /ところで/.test(g) || /ところで/.test(ans),
  },
  {
    name: '決して～ない',
    ids: ['sm-w6-d5-a'],
    test: (g, ans) => /決して|けっして/.test(g) || /決して/.test(ans),
  },
  {
    name: 'まったく～ない',
    ids: ['sm-w6-d5-b'],
    test: (g) => /まったく.*(ない|なし)/.test(g),
  },
  {
    name: 'めったに～ない',
    ids: ['sm-w6-d5-c'],
    test: (g, ans) => /めったに/.test(g) || /めったに/.test(ans),
  },
  {
    name: '少しも～ない',
    ids: ['sm-w6-d5-d'],
    test: (g, ans) => /少しも|ちっとも/.test(g) || /少しも|ちっとも/.test(ans),
  },
  {
    name: 'それと / あと',
    ids: ['sm-w6-d6-a'],
    test: (g) => /(それと|あと).*(thêm|ngoài ra)/.test(g),
  },
  {
    name: 'それとも',
    ids: ['sm-w6-d6-b'],
    test: (g, ans) => /それとも/.test(g) || /それとも/.test(ans),
  },
  {
    name: 'その上',
    ids: ['sm-w6-d6-c'],
    test: (g, ans) => /その上|そのうえ/.test(g) || /その上|そのうえ/.test(ans),
  },
];

// ============================================================================
// Parse bo_25_de_ngu_phap_jlpt_n3_dap_an_va_giai_thich.md
// ============================================================================

function parseMarkdownExams(mdText) {
  const lines = mdText.split(/\r?\n/);
  let currentExam = 0;
  let currentSection = '';
  let currentPassageRaw = [];
  const quickAnswersByExam = {};
  const blocks = [];
  let cur = null;
  let mode = null;

  const flush = () => {
    if (cur) {
      blocks.push(cur);
      cur = null;
    }
  };

  for (const line of lines) {
    let m;
    if ((m = line.match(/^##\s+第(\d+)回/))) {
      flush();
      currentExam = Number(m[1]);
      currentSection = '';
      currentPassageRaw = [];
      mode = null;
      continue;
    }
    if (/^###\s+Bảng đáp án nhanh/.test(line)) {
      flush();
      currentSection = 'quick';
      mode = 'quick';
      continue;
    }
    if (currentSection === 'quick' && line.startsWith('| **Đáp án**')) {
      const cells = line
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      // cells[0] is '**Đáp án**', cells[1..25] are '1'..'4'
      quickAnswersByExam[currentExam] = cells.slice(1);
      continue;
    }
    if ((m = line.match(/^###\s+(問題[123])/))) {
      flush();
      currentSection = m[1];
      currentPassageRaw = [];
      mode = 'sec';
      continue;
    }
    if (currentSection === '問題3' && !cur && line.startsWith('>')) {
      const clean = line.replace(/^>\s?/, '').trim();
      if (clean && !clean.startsWith('**Đoạn văn')) {
        currentPassageRaw.push(clean);
      }
      continue;
    }
    if ((m = line.match(/^####\s+Câu\s+(\d+)/))) {
      flush();
      cur = {
        examNumber: currentExam,
        section: currentSection,
        questionNumber: Number(m[1]),
        passageRaw: currentSection === '問題3' ? currentPassageRaw.join('\n') : null,
        promptLines: [],
        optionsLine: '',
        answerLine: '',
        completeLines: [],
        grammarLines: [],
        whyLines: [],
        distractorLines: [],
        tipLines: [],
      };
      mode = 'head';
      continue;
    }
    if (!cur) continue;

    if (line.startsWith('**Đề bài:**')) {
      mode = 'prompt';
      cur.promptLines.push(line.replace(/^\*\*Đề bài:\*\*\s*/, ''));
    } else if (line.startsWith('- 1.') && mode === 'prompt') {
      cur.optionsLine = line;
      mode = 'after_options';
    } else if (line.startsWith('**Đáp án đúng:**')) {
      cur.answerLine = line;
      mode = 'answer';
    } else if (line.startsWith('**Câu hoàn chỉnh & Nghĩa tiếng Việt**')) {
      mode = 'complete';
    } else if (line.startsWith('**Phân tích cấu trúc ngữ pháp**')) {
      mode = 'grammar';
    } else if (line.startsWith('**Tại sao đáp án này đúng**')) {
      mode = 'why';
    } else if (line.startsWith('**Phân tích các phương án sai')) {
      mode = 'distractor';
    } else if (line.startsWith('**Mẹo nhận biết')) {
      mode = 'tip';
    } else if (line.trim() === '---') {
      continue;
    } else if (line.trim()) {
      if (mode === 'prompt') cur.promptLines.push(line);
      else if (mode === 'complete') cur.completeLines.push(line);
      else if (mode === 'grammar') cur.grammarLines.push(line);
      else if (mode === 'why') cur.whyLines.push(line);
      else if (mode === 'distractor') cur.distractorLines.push(line);
      else if (mode === 'tip') cur.tipLines.push(line);
    }
  }
  flush();

  return { blocks, quickAnswersByExam };
}

function buildQuestionRecord(raw, quickAnswer, conceptMap, lessonMap) {
  const id = `e25-e${String(raw.examNumber).padStart(2, '0')}-q${String(raw.questionNumber).padStart(2, '0')}`;
  const sourceId = `exam25-e${String(raw.examNumber).padStart(2, '0')}-q${String(raw.questionNumber).padStart(2, '0')}`;

  // Parse 4 options
  const rawOptions = raw.optionsLine.replace(/^- /, '').split(/[　\s]+(?=[1-4]\.\s)/);
  if (rawOptions.length !== 4) {
    throw new Error(`Invalid option count for ${id}: ${raw.optionsLine}`);
  }
  const choices = rawOptions.map((opt) => {
    const om = opt.trim().match(/^([1-4])\.\s+(.+)$/);
    if (!om) throw new Error(`Cannot parse option "${opt}" in ${id}`);
    return {
      id: om[1],
      text: stripInlineFurigana(om[2].trim()),
      rawText: om[2].trim(),
    };
  });

  // Parse explanation parts (handle both 3-line single sentences and 6-line A/B dialogues)
  const blockSize = raw.completeLines.length / 3;
  if (blockSize !== 1 && blockSize !== 2) {
    throw new Error(`Unexpected completeLines count (${raw.completeLines.length}) in ${id}`);
  }
  const fullSentenceJp = raw.completeLines.slice(0, blockSize).join('\n');
  const fullSentenceFurigana = raw.completeLines.slice(blockSize, blockSize * 2).join('\n');
  const translationVi = raw.completeLines.slice(blockSize * 2).join('\n');

  const grammarAnalysis = raw.grammarLines.join('\n');
  const whyCorrect = raw.whyLines.join('\n');
  const jlptTip = raw.tipLines.join('\n');
  const distractorAnalysis = raw.distractorLines
    .filter((l) => l.trim().startsWith('- '))
    .map((l) => {
      const dm = l.trim().match(/^-\s*([^:：]+)[:：]\s*(.+)$/);
      if (dm) return { label: dm[1].trim(), reason: dm[2].trim() };
      return { label: 'Lưu ý', reason: l.trim().replace(/^-\s*/, '') };
    });

  // Grammar mapping
  const ansClean = raw.answerLine.replace(/\*\*/g, '').replace('Đáp án đúng:', '').trim();
  const matchedConceptIds = new Set();
  const matchedRuleNames = [];
  for (const rule of GRAMMAR_RULES) {
    if (rule.test(grammarAnalysis, ansClean, jlptTip)) {
      matchedRuleNames.push(rule.name);
      for (const cid of rule.ids) {
        if (!conceptMap[cid]) {
          throw new Error(`Rule "${rule.name}" references missing concept ID "${cid}"`);
        }
        matchedConceptIds.add(cid);
      }
    }
  }
  const grammarIds = [...matchedConceptIds];
  const primaryLessonId = grammarIds.length > 0 ? conceptMap[grammarIds[0]].lessonId : '';

  const passageJp = raw.passageRaw ? stripInlineFurigana(raw.passageRaw) : undefined;
  const passageFurigana = raw.passageRaw ? convertInlineToKana(raw.passageRaw) : undefined;

  const rawPrompt = raw.promptLines.join('\n');

  if (raw.section === '問題2') {
    const am = raw.answerLine.match(
      /\*\*([1-4])\.\s+([^*]+)\*\*.*?(\d)\s*→\s*(\d)\s*→\s*(\d)\s*→\s*(\d)/
    );
    if (!am) throw new Error(`Cannot parse sentence-ordering answer for ${id}: ${raw.answerLine}`);
    const starChoiceId = am[1];
    const correctOrder = [am[3], am[4], am[5], am[6]];

    if (quickAnswer && quickAnswer !== starChoiceId) {
      throw new Error(`Quick table mismatch at ${id}: quick=${quickAnswer}, detail=${starChoiceId}`);
    }

    const cleanRawPrompt = stripInlineFurigana(rawPrompt);
    const kanaPrompt = convertInlineToKana(rawPrompt);

    const slotMatches = [...cleanRawPrompt.matchAll(/(★|＿+)/g)];
    const starIndex = slotMatches.findIndex((m) => m[1] === '★');
    if (slotMatches.length !== 4 || starIndex === -1) {
      throw new Error(`Invalid 4 slots/star in ${id}: ${cleanRawPrompt}`);
    }
    if (correctOrder[starIndex] !== starChoiceId) {
      throw new Error(
        `Star index mismatch in ${id}: starIndex=${starIndex}, order=${correctOrder.join('->')}, starChoice=${starChoiceId}`
      );
    }

    const firstSlotIdx = slotMatches[0].index;
    const lastSlot = slotMatches[3];
    const lastSlotEnd = lastSlot.index + lastSlot[0].length;

    const promptBefore = cleanRawPrompt.slice(0, firstSlotIdx).trim();
    const promptAfter = cleanRawPrompt.slice(lastSlotEnd).trim();
    const furiganaPrompt = kanaPrompt.replace(/＿+/g, '____');

    const starChunk = choices.find((c) => c.id === starChoiceId);

    const question = {
      id,
      lessonId: primaryLessonId,
      sourceType: 'exam25',
      sourceId,
      examNumber: raw.examNumber,
      questionNumber: raw.questionNumber,
      examSection: '問題2',
      type: 'sentence-ordering',
      grammarIds,
      mappingStatus: grammarIds.length > 0 ? 'mapped' : 'unmapped',
      verificationStatus: 'verified',
      isActive: true,
      promptParts: {
        before: promptBefore,
        after: promptAfter,
        furiganaPrompt,
      },
      starIndex,
      chunks: choices.map(({ id: cid, text }) => ({ id: cid, text })),
      correctOrder,
      explanation: {
        correctAnswerSummary: `${starChoiceId}. ${starChunk?.text ?? am[2].trim()} (Thứ tự: ${correctOrder.join(' → ')})`,
        fullSentenceJp,
        fullSentenceFurigana,
        translationVi,
        grammarAnalysis,
        whyCorrect,
        distractorAnalysis,
        jlptTip,
      },
    };

    return {
      question,
      matchedRuleNames,
      rawSource: {
        promptRaw: rawPrompt,
        optionsRaw: choices.map((c) => `${c.id}. ${c.rawText}`),
        answerRaw: ansClean,
        passageRaw: raw.passageRaw,
      },
    };
  }

  // Multiple choice (問題1 or 問題3)
  const mcMatch = raw.answerLine.match(/\*\*([1-4])\.\s+([^*]+)\*\*/);
  if (!mcMatch) throw new Error(`Cannot parse MC answer for ${id}: ${raw.answerLine}`);
  const correctChoiceId = mcMatch[1];
  if (quickAnswer && quickAnswer !== correctChoiceId) {
    throw new Error(`Quick table mismatch at ${id}: quick=${quickAnswer}, detail=${correctChoiceId}`);
  }

  // Normalize fullwidth blanks in 問題1 to match MultipleChoiceQuestionCard ('（　　　）')
  const normalizedCleanPrompt =
    raw.section === '問題1'
      ? stripInlineFurigana(rawPrompt).replace(/（[　\s]+）/g, '（　　　）')
      : stripInlineFurigana(rawPrompt);
  const normalizedKanaPrompt =
    raw.section === '問題1'
      ? convertInlineToKana(rawPrompt).replace(/（[　\s]+）/g, '（　　　）')
      : convertInlineToKana(rawPrompt);

  const chosenObj = choices.find((c) => c.id === correctChoiceId);

  const question = {
    id,
    lessonId: primaryLessonId,
    sourceType: 'exam25',
    sourceId,
    examNumber: raw.examNumber,
    questionNumber: raw.questionNumber,
    examSection: raw.section,
    type: 'multiple-choice',
    grammarIds,
    mappingStatus: grammarIds.length > 0 ? 'mapped' : 'unmapped',
    verificationStatus: 'verified',
    isActive: true,
    promptParts: {
      before: normalizedCleanPrompt,
      after: '',
      furiganaPrompt: normalizedKanaPrompt,
    },
    ...(passageJp ? { passageJp, passageFurigana } : {}),
    choices: choices.map(({ id: cid, text }) => ({ id: cid, text })),
    correctChoiceId,
    explanation: {
      correctAnswerSummary: `${correctChoiceId}. ${chosenObj?.text ?? mcMatch[2].trim()}`,
      fullSentenceJp,
      fullSentenceFurigana,
      translationVi,
      grammarAnalysis,
      whyCorrect,
      distractorAnalysis,
      jlptTip,
    },
  };

  return {
    question,
    matchedRuleNames,
    rawSource: {
      promptRaw: rawPrompt,
      optionsRaw: choices.map((c) => `${c.id}. ${c.rawText}`),
      answerRaw: ansClean,
      passageRaw: raw.passageRaw,
    },
  };
}

// ============================================================================
// Main Execution
// ============================================================================

const { LESSONS, ALL_GRAMMAR_POINTS, ALL_QUESTIONS } = loadExistingCurriculum();
const lessonMap = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
const conceptMap = Object.fromEntries(ALL_GRAMMAR_POINTS.map((g) => [g.id, g]));

// Filter ONLY the 299 original curriculum questions if ALL_QUESTIONS already includes exam25
const CURRICULUM_QUESTIONS = ALL_QUESTIONS.filter((q) => !q.id.startsWith('e25-'));

const mdContent = fs.readFileSync(SOURCE_MD_PATH, 'utf8');
const { blocks, quickAnswersByExam } = parseMarkdownExams(mdContent);

const results = [];
const seenIds = new Set();
const examCounts = new Map();

for (const block of blocks) {
  const quickAnsList = quickAnswersByExam[block.examNumber];
  const quickAns = quickAnsList ? quickAnsList[block.questionNumber - 1] : undefined;
  const rec = buildQuestionRecord(block, quickAns, conceptMap, lessonMap);
  if (seenIds.has(rec.question.id)) {
    throw new Error(`Duplicate generated ID: ${rec.question.id}`);
  }
  seenIds.add(rec.question.id);
  examCounts.set(block.examNumber, (examCounts.get(block.examNumber) ?? 0) + 1);
  results.push(rec);
}

// Strict pre-write validation checks
const totalExams = examCounts.size;
const totalQuestions = results.length;
const mcTotal = results.filter((r) => r.question.type === 'multiple-choice').length;
const m1Total = results.filter((r) => r.question.examSection === '問題1').length;
const m3Total = results.filter((r) => r.question.examSection === '問題3').length;
const soTotal = results.filter((r) => r.question.type === 'sentence-ordering').length;
const missingCount = [...examCounts.values()].reduce((acc, c) => acc + Math.max(0, 25 - c), 0);

let skmCount = 0;
let smCount = 0;
let bothCount = 0;
let unmappedCount = 0;

const mappingRows = [];
const lessonToExamQuestionIds = {};

for (const r of results) {
  const q = r.question;
  const skmConcepts = q.grammarIds.filter((cid) => lessonMap[conceptMap[cid].lessonId].curriculum === 'shin-kanzen');
  const smConcepts = q.grammarIds.filter((cid) => lessonMap[conceptMap[cid].lessonId].curriculum === 'sou-matome');
  const skmLessons = [...new Set(skmConcepts.map((cid) => conceptMap[cid].lessonId))];
  const smLessons = [...new Set(smConcepts.map((cid) => conceptMap[cid].lessonId))];

  if (skmConcepts.length > 0) skmCount += 1;
  if (smConcepts.length > 0) smCount += 1;
  if (skmConcepts.length > 0 && smConcepts.length > 0) bothCount += 1;
  if (q.grammarIds.length === 0) unmappedCount += 1;

  for (const lid of [...skmLessons, ...smLessons]) {
    if (!lessonToExamQuestionIds[lid]) lessonToExamQuestionIds[lid] = [];
    if (!lessonToExamQuestionIds[lid].includes(q.id)) {
      lessonToExamQuestionIds[lid].push(q.id);
    }
  }

  mappingRows.push({
    questionId: q.id,
    examNumber: q.examNumber,
    questionNumber: q.questionNumber,
    section: q.examSection,
    questionType: q.type,
    grammarConcept:
      r.matchedRuleNames.length > 0
        ? r.matchedRuleNames.join(' ; ')
        : q.explanation.grammarAnalysis.split('\n')[0].slice(0, 120),
    shinkanzenLessonIds: skmLessons,
    shinkanzenConceptIds: skmConcepts,
    soumatomeLessonIds: smLessons,
    soumatomeConceptIds: smConcepts,
    mappingStatus: q.mappingStatus,
    verificationStatus: q.verificationStatus,
  });
}

console.log('=== PRE-IMPORT VALIDATION REPORT ===');
console.log({
  totalExams,
  totalQuestions,
  multipleChoiceTotal: mcTotal,
  mondai1: m1Total,
  mondai3: m3Total,
  sentenceOrderingTotal: soTotal,
  missingCount,
  duplicateCount: 0,
  verifiedAnswers: results.filter((r) => r.question.verificationStatus === 'verified').length,
  fullExplanations: results.filter((r) => Boolean(r.question.explanation.whyCorrect)).length,
  mappedAny: totalQuestions - unmappedCount,
  mappedShinkanzen: skmCount,
  mappedSoumatome: smCount,
  mappedBothCurriculums: bothCount,
  unmappedCount,
});

if (totalExams !== 25 || totalQuestions !== 625 || missingCount !== 0) {
  throw new Error('Validation failed: expected 25 exams and 625 questions with 0 missing.');
}

// 1. Write CSV Mapping Table (requested in Section 3)
const csvHeader = [
  'Question ID',
  'Đề số',
  'Câu số',
  'Mục đề',
  'Dạng câu hỏi',
  'Grammar concept được kiểm tra',
  'Shinkanzen lesson ID',
  'Shinkanzen concept ID',
  'Soumatome lesson ID',
  'Soumatome concept ID',
  'Trạng thái mapping',
  'Trạng thái xác minh',
].map(csvCell).join(',');

const csvBody = mappingRows.map((m) =>
  [
    m.questionId,
    m.examNumber,
    m.questionNumber,
    m.section,
    m.questionType,
    m.grammarConcept,
    m.shinkanzenLessonIds.join(';') || 'unmapped',
    m.shinkanzenConceptIds.join(';') || 'unmapped',
    m.soumatomeLessonIds.join(';') || 'unmapped',
    m.soumatomeConceptIds.join(';') || 'unmapped',
    m.mappingStatus,
    m.verificationStatus,
  ]
    .map(csvCell)
    .join(',')
);
fs.writeFileSync(REPORT_CSV_PATH, '\uFEFF' + [csvHeader, ...csvBody].join('\n'), 'utf8');

// 2. Write TypeScript fallback/offline data modules
const tsQuestionsContent = [
  '// Auto-generated from doc/data punpou N3/bo_25_de_ngu_phap_jlpt_n3_dap_an_va_giai_thich.md',
  '// Run `npm run exam25:import` to regenerate idempotently.',
  "import type { GrammarQuestion } from '../../types/grammar';",
  '',
  `export const EXAM25_QUESTIONS: GrammarQuestion[] = ${JSON.stringify(
    results.map((r) => r.question),
    null,
    2
  )};`,
  '',
].join('\n');
fs.writeFileSync(OUT_TS_QUESTIONS, tsQuestionsContent, 'utf8');

const tsMappingContent = [
  '// Auto-generated grammar mapping table for 25 JLPT N3 exams (625 questions).',
  '// Run `npm run exam25:import` to regenerate idempotently.',
  '',
  `export const EXAM25_LESSON_QUESTION_IDS: Record<string, string[]> = ${JSON.stringify(
    lessonToExamQuestionIds,
    null,
    2
  )};`,
  '',
  'export const EXAM25_MAPPING_STATS = ' +
    JSON.stringify(
      {
        totalExams,
        totalQuestions,
        multipleChoiceTotal: mcTotal,
        mondai1: m1Total,
        mondai3: m3Total,
        sentenceOrderingTotal: soTotal,
        mappedAny: totalQuestions - unmappedCount,
        mappedShinkanzen: skmCount,
        mappedSoumatome: smCount,
        mappedBothCurriculums: bothCount,
        unmappedCount,
      },
      null,
      2
    ) +
    ';',
  '',
].join('\n');
fs.writeFileSync(OUT_TS_MAPPING, tsMappingContent, 'utf8');

// 3. Write Supabase Migration 005 (38 lessons + 162 grammar points + 299 curriculum questions + links)
const lessonSqlValues = LESSONS.map((l) =>
  `(${[
    sqlLiteral(l.id),
    sqlLiteral(l.order),
    sqlLiteral(l.curriculum),
    sqlLiteral(l.curriculumLabel),
    sqlLiteral(l.sectionGroup),
    sqlLiteral(l.title),
    sqlLiteral(l.japaneseTitle ?? null),
    sqlLiteral(l.description),
    sqlLiteral(Boolean(l.isReviewLesson)),
  ].join(', ')})`
);

const conceptSqlValues = ALL_GRAMMAR_POINTS.map((g) => {
  const cur = lessonMap[g.lessonId].curriculum;
  return `(${[
    sqlLiteral(g.id),
    sqlLiteral(g.lessonId),
    sqlLiteral(cur),
    sqlLiteral(g.pattern),
    sqlLiteral(g.reading ?? null),
    sqlLiteral(g.meaning),
    sqlJsonb(g.connections),
    sqlLiteral(g.usage),
    sqlJsonb(g.examples),
    sqlJsonb(g.notes),
  ].join(', ')})`;
});

const currQSqlValues = CURRICULUM_QUESTIONS.map((q) =>
  `(${[
    sqlLiteral(q.id),
    sqlLiteral('curriculum'),
    sqlLiteral(q.id),
    'null',
    'null',
    'null',
    sqlLiteral(q.lessonId),
    sqlLiteral(q.type),
    sqlLiteral(q.promptParts.before),
    sqlLiteral(q.promptParts.after),
    sqlLiteral(q.promptParts.furiganaPrompt ?? null),
    'null',
    'null',
    sqlJsonb(q.type === 'multiple-choice' ? q.choices : q.chunks),
    sqlLiteral(q.type === 'multiple-choice' ? q.correctChoiceId : null),
    sqlLiteral(q.type === 'sentence-ordering' ? q.starIndex : null),
    q.type === 'sentence-ordering' ? sqlJsonb(q.correctOrder) : 'null',
    sqlJsonb(q.explanation),
    sqlLiteral('mapped'),
    sqlLiteral('verified'),
    'true',
    'null',
  ].join(', ')})`
);

const currLinkSet = new Map();
for (const q of CURRICULUM_QUESTIONS) {
  for (const cid of q.grammarIds) {
    const c = conceptMap[cid];
    if (!c) continue;
    const targetLessonId = lessonMap[q.lessonId]?.isReviewLesson ? q.lessonId : c.lessonId;
    const key = `${q.id}::${cid}`;
    currLinkSet.set(key, {
      questionId: q.id,
      conceptId: cid,
      lessonId: targetLessonId,
      curriculum: lessonMap[targetLessonId].curriculum,
    });
  }
}
const currLinkSqlValues = [...currLinkSet.values()].map(
  (l) =>
    `(${[
      sqlLiteral(l.questionId),
      sqlLiteral(l.conceptId),
      sqlLiteral(l.lessonId),
      sqlLiteral(l.curriculum),
      sqlLiteral('curriculum_author'),
      sqlLiteral('verified'),
      'null',
    ].join(', ')})`
);

const sql005 = [
  '-- ============================================================================',
  `-- Migration 005: Seed ${LESSONS.length} Lessons, ${ALL_GRAMMAR_POINTS.length} Grammar Concepts, and ${CURRICULUM_QUESTIONS.length} Curriculum Questions`,
  '-- Idempotent: safe to re-run without creating duplicates.',
  '-- ============================================================================',
  '',
  'insert into public.grammar_lessons (id, lesson_order, curriculum, curriculum_label, section_group, title, japanese_title, description, is_review_lesson)',
  'values',
  lessonSqlValues.join(',\n'),
  'on conflict (id) do update set',
  '  lesson_order = excluded.lesson_order,',
  '  curriculum = excluded.curriculum,',
  '  curriculum_label = excluded.curriculum_label,',
  '  section_group = excluded.section_group,',
  '  title = excluded.title,',
  '  japanese_title = excluded.japanese_title,',
  '  description = excluded.description,',
  '  is_review_lesson = excluded.is_review_lesson,',
  '  updated_at = now();',
  '',
  'insert into public.grammar_concepts (id, lesson_id, curriculum, pattern, reading, meaning, connections, usage, examples, notes)',
  'values',
  conceptSqlValues.join(',\n'),
  'on conflict (id) do update set',
  '  lesson_id = excluded.lesson_id,',
  '  curriculum = excluded.curriculum,',
  '  pattern = excluded.pattern,',
  '  reading = excluded.reading,',
  '  meaning = excluded.meaning,',
  '  connections = excluded.connections,',
  '  usage = excluded.usage,',
  '  examples = excluded.examples,',
  '  notes = excluded.notes,',
  '  updated_at = now();',
  '',
  'insert into public.question_bank (',
  '  id, source_type, source_id, exam_number, question_number, exam_section, primary_lesson_id,',
  '  question_type, prompt_before, prompt_after, prompt_furigana, passage_jp, passage_furigana,',
  '  choices, correct_choice_id, star_index, correct_order, explanation,',
  '  mapping_status, verification_status, is_active, raw_source',
  ') values',
  currQSqlValues.join(',\n'),
  'on conflict (id) do update set',
  '  primary_lesson_id = excluded.primary_lesson_id,',
  '  question_type = excluded.question_type,',
  '  prompt_before = excluded.prompt_before,',
  '  prompt_after = excluded.prompt_after,',
  '  prompt_furigana = excluded.prompt_furigana,',
  '  choices = excluded.choices,',
  '  correct_choice_id = excluded.correct_choice_id,',
  '  star_index = excluded.star_index,',
  '  correct_order = excluded.correct_order,',
  '  explanation = excluded.explanation,',
  '  mapping_status = excluded.mapping_status,',
  '  verification_status = excluded.verification_status,',
  '  is_active = excluded.is_active,',
  '  updated_at = now();',
  '',
  'insert into public.question_concept_links (question_id, concept_id, lesson_id, curriculum, mapping_source, verification_status, notes)',
  'values',
  currLinkSqlValues.join(',\n'),
  'on conflict (question_id, concept_id) do update set',
  '  lesson_id = excluded.lesson_id,',
  '  curriculum = excluded.curriculum,',
  '  mapping_source = excluded.mapping_source,',
  '  verification_status = excluded.verification_status;',
  '',
  'select public.sync_pk_question_keys();',
  '',
].join('\n');
fs.writeFileSync(OUT_SQL_CATALOG, sql005, 'utf8');

// 4. Write Supabase Migration 006 (625 Exam questions + N-N concept links + sync pk_question_keys)
function chunkArray(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

const examQBatches = chunkArray(results, 125).map((batch) => {
  const vals = batch.map((r) => {
    const q = r.question;
    return `(${[
      sqlLiteral(q.id),
      sqlLiteral('exam25'),
      sqlLiteral(q.sourceId),
      sqlLiteral(q.examNumber),
      sqlLiteral(q.questionNumber),
      sqlLiteral(q.examSection),
      sqlLiteral(q.lessonId || null),
      sqlLiteral(q.type),
      sqlLiteral(q.promptParts.before),
      sqlLiteral(q.promptParts.after),
      sqlLiteral(q.promptParts.furiganaPrompt ?? null),
      sqlLiteral(q.passageJp ?? null),
      sqlLiteral(q.passageFurigana ?? null),
      sqlJsonb(q.type === 'multiple-choice' ? q.choices : q.chunks),
      sqlLiteral(q.type === 'multiple-choice' ? q.correctChoiceId : null),
      sqlLiteral(q.type === 'sentence-ordering' ? q.starIndex : null),
      q.type === 'sentence-ordering' ? sqlJsonb(q.correctOrder) : 'null',
      sqlJsonb(q.explanation),
      sqlLiteral(q.mappingStatus),
      sqlLiteral(q.verificationStatus),
      sqlLiteral(Boolean(q.isActive)),
      sqlJsonb(r.rawSource),
    ].join(', ')})`;
  });

  return [
    'insert into public.question_bank (',
    '  id, source_type, source_id, exam_number, question_number, exam_section, primary_lesson_id,',
    '  question_type, prompt_before, prompt_after, prompt_furigana, passage_jp, passage_furigana,',
    '  choices, correct_choice_id, star_index, correct_order, explanation,',
    '  mapping_status, verification_status, is_active, raw_source',
    ') values',
    vals.join(',\n'),
    'on conflict (id) do update set',
    '  exam_number = excluded.exam_number,',
    '  question_number = excluded.question_number,',
    '  exam_section = excluded.exam_section,',
    '  primary_lesson_id = excluded.primary_lesson_id,',
    '  question_type = excluded.question_type,',
    '  prompt_before = excluded.prompt_before,',
    '  prompt_after = excluded.prompt_after,',
    '  prompt_furigana = excluded.prompt_furigana,',
    '  passage_jp = excluded.passage_jp,',
    '  passage_furigana = excluded.passage_furigana,',
    '  choices = excluded.choices,',
    '  correct_choice_id = excluded.correct_choice_id,',
    '  star_index = excluded.star_index,',
    '  correct_order = excluded.correct_order,',
    '  explanation = excluded.explanation,',
    '  mapping_status = excluded.mapping_status,',
    '  verification_status = excluded.verification_status,',
    '  is_active = excluded.is_active,',
    '  raw_source = excluded.raw_source,',
    '  updated_at = now();',
    '',
  ].join('\n');
});

const examLinks = [];
for (const r of results) {
  const q = r.question;
  for (const cid of q.grammarIds) {
    const c = conceptMap[cid];
    examLinks.push(
      `(${[
        sqlLiteral(q.id),
        sqlLiteral(cid),
        sqlLiteral(c.lessonId),
        sqlLiteral(lessonMap[c.lessonId].curriculum),
        sqlLiteral('rule_verified'),
        sqlLiteral('verified'),
        sqlLiteral(r.matchedRuleNames.join(' ; ')),
      ].join(', ')})`
    );
  }
}

const examLinkStmt =
  examLinks.length > 0
    ? [
        '-- Remove stale exam25 links on re-import so updated rules replace cleanly',
        "delete from public.question_concept_links where question_id like 'e25-%';",
        '',
        'insert into public.question_concept_links (question_id, concept_id, lesson_id, curriculum, mapping_source, verification_status, notes)',
        'values',
        examLinks.join(',\n'),
        'on conflict (question_id, concept_id) do update set',
        '  lesson_id = excluded.lesson_id,',
        '  curriculum = excluded.curriculum,',
        '  mapping_source = excluded.mapping_source,',
        '  verification_status = excluded.verification_status,',
        '  notes = excluded.notes;',
        '',
      ].join('\n')
    : '';

console.log('Generated files:');
console.log('-', REPORT_CSV_PATH);
console.log('-', OUT_TS_QUESTIONS);
console.log('-', OUT_TS_MAPPING);
console.log('-', OUT_SQL_CATALOG, `(${(fs.statSync(OUT_SQL_CATALOG).size / 1024).toFixed(1)} KB)`);

OUT_SQL_EXAM_CHUNKS.forEach((chunkInfo, idx) => {
  const isLast = idx === OUT_SQL_EXAM_CHUNKS.length - 1;
  const sqlParts = [
    '-- ============================================================================',
    `-- Migration 00${6 + idx}: Seed 25 JLPT N3 Exams — ${chunkInfo.label}`,
    '-- Idempotent: safe to re-run without creating duplicates.',
    '-- ============================================================================',
    '',
    examQBatches[idx],
    ...(isLast ? [examLinkStmt, 'select public.sync_pk_question_keys();', ''] : []),
  ];
  fs.writeFileSync(chunkInfo.file, sqlParts.join('\n'), 'utf8');
  console.log('-', chunkInfo.file, `(${(fs.statSync(chunkInfo.file).size / 1024).toFixed(1)} KB)`);
});
