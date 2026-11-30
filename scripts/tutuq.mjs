/** O'zbekcha tutuq belgisi — yagona qoida (25-qadam):
 *   o‘, g‘ → ‘ (U+2018);  bo'g'in ajratuvchi tutuq ("san’at", "ma’lum", "Bio’dagi") → ’ (U+2019).
 * Faqat ko'rinadigan matn: TS/TSX fayllardagi satrlar va JSX matni (izoh, kalit, id, SQL emas; kirill satrlarga tegilmaydi).
 *   node scripts/tutuq.mjs          — nima o'zgarishini ko'rsatadi
 *   node scripts/tutuq.mjs --write  — almashtiradi
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Tekshiriladigan fayllar (o'zbekcha matn bor joylar). */
export const TARGETS = ['apps/web/src', 'apps/admin/src', 'server/src/botText.ts', 'server/src/support.ts', 'server/src/telegram.ts', 'server/src/shots.ts', 'server/src/cron.ts', 'server/src/pages.ts', 'server/src/webapp.ts', 'packages/shared/src/city.ts', 'packages/shared/src/anchors.ts', 'packages/shared/src/exterior.ts', 'insta/shablon.mjs', 'insta/build.mjs', 'insta/coins.mjs'];
/** Oxiri o/g bo'lgan, lekin o'zbekcha o‘/g‘ emas — tutuq (qo'shimcha ajratuvchi): "Bio’dagi", "Video’ni". */
const FOREIGN = new Set(['bio', 'video', 'promo', 'demo', 'logo', 'radio', 'info', 'audio', 'studio', 'blog', 'telegram', 'instagram', 'stereo', 'turbo', 'retro', 'euro', 'metro', 'avto', 'foto', 'kino', 'disco', 'lego', 'tiktok', 'ok', 'png', 'jpg', 'svg']);
const APOS = "'’‘ʻʼ`";
const LETTER = 'A-Za-z‘’';
// harf + (ixtiyoriy \) + tutuq + harf
const RE = new RegExp(`([${LETTER}]+)\\\\?[${APOS}](?=[A-Za-z])`, 'g');
// so'z oxiridagi o'/g' ("bog'", "tog'.") — faqat oddiy ' va ʻ ʼ (’ yopuvchi qo'shtirnoq bo'lishi mumkin)
const RE_END = /([A-Za-z‘’]*[A-Za-z][oOgG])\\?['ʻʼ](?![A-Za-z])/g;
const CYR = /[Ѐ-ӿ]/;
const lastPart = (word) => word.toLowerCase().split(/[‘’]/).pop() ?? '';
const isUzOg = (word) => /[og]$/i.test(word) && !FOREIGN.has(lastPart(word));

/** Bitta satr (qo'shtirnoqsiz ichki matn) uchun to'g'rilangan matn. */
export const fixUz = (raw) => {
  // Kirill (ruscha) va shader (GLSL) matnlariga tegilmaydi.
  if (CYR.test(raw) || /\b(uniform|gl_FragColor|void main)\b|#include/.test(raw)) return raw;
  return raw
    .replace(RE, (_m, word) => word + (isUzOg(word) ? '‘' : '’'))
    .replace(RE_END, (m, word) => (isUzOg(word) ? word + '‘' : m));
};

const KINDS = new Set(['StringLiteral', 'TemplateElement', 'JSXText']);
/** Ko'rinmaydigan satrlar: import yo'llari, obyekt kalitlari, atributlar (className, key, id…), t('kalit'), rpc('nom'). */
const HIDDEN_ATTR = /^(className|key|id|name|type|role|href|src|rel|target|data-|style|model|icon)/;
const HIDDEN_CALL = /^(rpc|t|useApp|setting|read|write|querySelector|getElementById|addEventListener|matchMedia|translate|hasKey|import|require)$/;
const calleeName = (c) => (c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && c.property.type === 'Identifier' ? c.property.name : '');
const isHidden = (node, parent, key) => {
  if (!parent) return false;
  if (['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration', 'TSImportType', 'TSLiteralType'].includes(parent.type)) return true;
  if ((parent.type === 'ObjectProperty' || parent.type === 'ObjectMethod' || parent.type === 'TSPropertySignature') && key === 'key') return true;
  if (parent.type === 'MemberExpression' && key === 'property') return true;
  if (parent.type === 'JSXAttribute' && HIDDEN_ATTR.test(parent.name.name?.name ?? parent.name.name ?? '')) return true;
  if ((parent.type === 'CallExpression' || parent.type === 'ImportExpression') && key === 'arguments' && parent.arguments?.[0] === node && HIDDEN_CALL.test(calleeName(parent.callee ?? {}))) return true;
  return false;
};

/** Fayldagi o'zgarishlar: [{ from, to, before, after }]. */
export const scanSource = (file, text) => {
  const ast = parse(text, { sourceType: 'module', plugins: [file.endsWith('.tsx') ? 'jsx' : null, file.endsWith('.mjs') ? null : 'typescript'].filter(Boolean), errorRecovery: true });
  const out = [];
  const visit = (node, parent, key) => {
    if (!node || typeof node.type !== 'string') return;
    if (KINDS.has(node.type) && !isHidden(node, parent, key)) {
      const raw = text.slice(node.start, node.end);
      // StringLiteral — qo'shtirnoqlarsiz ichki qism tekshiriladi.
      const after = node.type === 'StringLiteral' ? raw[0] + fixUz(raw.slice(1, -1)) + raw.at(-1) : fixUz(raw);
      if (after !== raw) out.push({ from: node.start, to: node.end, before: raw, after });
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'loc' || k === 'leadingComments' || k === 'trailingComments' || k === 'innerComments' || k === 'extra') continue;
      if (Array.isArray(v)) for (const c of v) visit(c, node, k);
      else if (v && typeof v === 'object') visit(v, node, k);
    }
  };
  visit(ast.program, null, null);
  return out;
};

/** Tekshiriladigan barcha .ts/.tsx fayllar. */
export const listFiles = () => TARGETS.flatMap((t) => {
  const abs = path.join(ROOT, t);
  if (!fs.existsSync(abs)) return [];
  if (fs.statSync(abs).isFile()) return [abs];
  return fs.readdirSync(abs, { recursive: true }).map((f) => path.join(abs, String(f))).filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.d.ts'));
});

/** Fayllar bo'yicha kerakli o'zgarishlar (test shu bilan tekshiradi: bo'sh bo'lishi kerak). */
export const findAll = () => listFiles().flatMap((file) => scanSource(file, fs.readFileSync(file, 'utf8')).map((c) => ({ file: path.relative(ROOT, file), ...c })));

/** Markdown (Instagram matnlari): butun matnga, kod bloklari va {o'rin} belgilaridan tashqari. */
export const fixMarkdown = (text) => text.split(/(```[\s\S]*?```|`[^`]*`|\{[^}]*\})/).map((part, i) => (i % 2 === 1 ? part : fixUz(part))).join('');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const isWrite = process.argv.includes('--write');
  const changes = findAll();
  const byFile = Map.groupBy(changes, (c) => c.file);
  for (const [file, list] of byFile) {
    console.log(`\n${file}: ${list.length}`);
    for (const c of list.slice(0, isWrite ? 0 : 400)) console.log(`  ${c.before.slice(0, 90)}\n→ ${c.after.slice(0, 90)}`);
    if (isWrite) {
      const abs = path.join(ROOT, file);
      let text = fs.readFileSync(abs, 'utf8');
      for (const c of [...list].sort((a, b) => b.from - a.from)) {
        let next = c.after;
        // '...' satrda endi \' kerak emas (‘/’ oddiy belgi): \‘ → ‘
        next = next.replace(/\\([‘’])/g, '$1');
        text = text.slice(0, c.from) + next + text.slice(c.to);
      }
      fs.writeFileSync(abs, text);
    }
  }
  const md = path.join(ROOT, 'docs/insta/matnlar.md');
  const mdText = fs.readFileSync(md, 'utf8');
  const mdFixed = fixMarkdown(mdText);
  console.log(`\ndocs/insta/matnlar.md: ${mdText === mdFixed ? 'toza' : 'o‘zgaradi'}`);
  if (isWrite && mdText !== mdFixed) fs.writeFileSync(md, mdFixed);
  console.log(`\nJami: ${changes.length} satr`);
}
