import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname, sep } from 'node:path';

const root = process.cwd();
const fail = message => { throw new Error(message); };
const required = ['README.md', 'CONTRIBUTING.md', 'docs/FRONTEND-HANDOFF.md', 'docs/SSN-Hacks-Frontend-Handoff.docx', '.github/workflows/ci.yml'];
for (const path of required) if (!existsSync(path)) fail(`Missing required file: ${path}`);
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
for (const file of files) {
  if (/(^|\/)(node_modules|dist|coverage|playwright-report|test-results)(\/|$)/.test(file) || /(^|\/)\.env(?:\.|$)/.test(file) && !file.endsWith('.env.example')) fail(`Generated or private file must not be committed: ${file}`);
  if (file.endsWith('.json')) JSON.parse(readFileSync(file, 'utf8'));
  if (!file.endsWith('.md')) continue;
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    const target = match[1].split(/\s+"/)[0].replace(/^<|>$/g, '');
    if (/^(https?:|mailto:|#)/i.test(target)) continue;
    const path = resolve(dirname(resolve(file)), decodeURIComponent(target.split('#')[0]));
    if (!path.startsWith(root + sep) || !existsSync(path)) fail(`Broken or external local link in ${file}: ${target}`);
  }
}
const frontend = existsSync('package.json');
if (!frontend && files.some(file => /^(src\/|index\.html$|vite\.config\.)/.test(file))) fail('Frontend files require package.json and the full frontend checks.');
if (frontend) {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  if (!/^pnpm@10\.\d+\.\d+$/.test(pkg.packageManager ?? '')) fail('Pin an exact pnpm 10 packageManager.');
  if (!/24/.test(pkg.engines?.node ?? '')) fail('Declare Node 24 in engines.node.');
  if (!existsSync('pnpm-lock.yaml')) fail('Commit pnpm-lock.yaml.');
  for (const script of ['lint', 'format:check', 'typecheck', 'test:ci', 'build', 'test:e2e']) {
    if (!pkg.scripts?.[script]?.trim()) fail(`Missing frontend script: ${script}`);
    if (/passWithNoTests|pass-with-no-tests/.test(pkg.scripts[script])) fail(`Tests must run actual tests: ${script}`);
  }
}
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `frontend=${frontend}\n`);
console.log(frontend ? 'Repository valid; frontend detected. CI scope determines additional checks.' : 'Repository valid; documentation only. No frontend build exists yet.');
