// Run manually with Node.js 18+. Only write to the ignored local comparison cache.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const workDir = join(root, '.cache', 'kelee');
const hub = 'https://hub.kelee.one';
export const digest = text => createHash('sha256').update(text).digest('hex');
const fileName = app => app.id + '_remove_ads';

export function checkURL(value) {
  const u = new URL(value);
  if (u.protocol !== 'https:' || !['hub.kelee.one', 'kelee.one'].includes(u.hostname) ||
      u.username || u.password || u.port) throw Error('链接不在可莉公开站点范围内，需核对来源');
  return u.href;
}

export function checkReply({ status, mime, text }) {
  if (status !== 200) throw Error('HTTP ' + status);
  if (/html/i.test(mime) || /<!doctype\s+html|<html\b/i.test(text.slice(0, 1024))) {
    throw Error('HTTP 200 返回网页');
  }
  if (!text.trim() || text.includes('\uFFFD')) throw Error('正文为空或编码异常');
  return text;
}

// The same anonymous GET is used by the optional ego-browser transport.
async function request(url, loon) {
  const headers = { 'Cache-Control': 'no-cache' };
  if (loon) headers['User-Agent'] = 'Loon/1017 CFNetwork/1568.300.101 Darwin/24.2.0';
  const res = await fetch(url, { headers, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(15000) });
  const mime = res.headers.get('content-type') || '';
  if (res.status !== 200 || /html/i.test(mime)) {
    await res.body?.cancel();
    return { status: res.status, mime, text: '' };
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > 2 * 1024 * 1024) throw Error('文件超过 2 MiB');
    chunks.push(chunk);
  }
  return { status: res.status, mime, text: Buffer.concat(chunks).toString('utf8') };
}

// Some ego-browser releases send console.log to stderr.
export function parseBrowserReply(stdout, stderr) {
  const line = [stdout, stderr].join('\n').split('\n').find(s => s.startsWith('KELEE-REPLY '));
  if (line) {
    try { return JSON.parse(line.slice('KELEE-REPLY '.length)); }
    catch { /* An incomplete response cannot be used for a comparison. */ }
  }
  throw Error('ego-browser 返回格式异常');
}

function loonRequest(url) {
  const local = join(homedir(), '.local', 'bin', 'ego-browser');
  const cli = existsSync(local) ? local : 'ego-browser';
  // Only the validated URL is passed to the helper. Downloaded code is always data.
  const input = request.toString() + '\nconst result = await request(' + JSON.stringify(url) +
    ', true); console.log("KELEE-REPLY " + JSON.stringify(result));';
  const child = spawnSync(cli, ['nodejs'], {
    input, encoding: 'utf8', timeout: 23000, maxBuffer: 5 * 1024 * 1024,
  });
  if (child.error?.code === 'ENOENT') throw Error('HTTP 403，未安装可选的 ego-browser');
  if (child.status !== 0) throw Error('HTTP 403，ego-browser 重试失败');
  return parseBrowserReply(child.stdout, child.stderr);
}

const limited = new Set();
async function download(value) {
  const url = checkURL(value);
  const host = new URL(url).hostname;
  if (limited.has(host)) throw Error('站点限流，已停止请求');
  let r;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      r = await request(url, false);
      if (r.status < 500) break;
    } catch (e) {
      if (attempt) throw Error('下载失败 ' + (e.cause?.code || e.name));
    }
  }
  if (r.status === 403) r = loonRequest(url);
  if (r.status === 429) limited.add(host);
  return checkReply(r);
}

export function discover(rows, app) {
  const links = rows.filter(r => typeof r?.url === 'string').map(({ name, url }) => {
    try { return { name, link: new URL(url).searchParams.get('plugin') || url }; }
    catch { return {}; }
  });
  const exact = links.filter(r => r.name === app.name);
  const matches = exact.length ? exact : links.filter(r => r.link?.split('?')[0].endsWith('/' + fileName(app) + '.lpx'));
  if (matches.length !== 1) throw Error('目录中未找到唯一的插件');
  return checkURL(matches[0].link);
}

export function parsePlugin(text, app) {
  const title = text.match(/^#!name\s*=\s*([^\r\n]+)/mi)?.[1].trim();
  if (title !== app.name) throw Error('插件名称不符');
  let section = '';
  const urls = new Set();
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(s => s && !/^(#|;|\/\/)/.test(s));
  const rules = lines.map(line => {
    if (line.startsWith('[')) section = line.toLowerCase();
    if (section !== '[script]') return line;
    return line.replace(/\bscript\(\s*["']([^"']+)["']/gi, (_, url) => {
      urls.add(checkURL(url));
      return 'script("<source>"';
    });
  });
  if (urls.size !== 1) throw Error('脚本来源数量为 ' + urls.size + '，请复核插件结构');
  return { url: [...urls][0], rules: digest(rules.join('\n')) };
}

export function validateJS(text) {
  if (/^\s*</.test(text) || !/\$done\s*\(/.test(text) || !/\$(?:request|response)\b/.test(text)) {
    throw Error('缺少预期的响应脚本标记');
  }
  try { new Script(text); } catch { throw Error('JS 语法错误'); }
  // Do not request nested links, especially the private HTTP chunk in the pickup filter.
  const unsafe = /http:\/\/|https:\/\/(?:localhost|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|\[::1\])/i.test(text);
  return { sha: digest(text), unsafe };
}

function save(file, text) {
  const tmp = file + '.' + process.pid + '.tmp';
  writeFileSync(tmp, text, { mode: 0o600 });
  renameSync(tmp, file);
}

// Immutable input snapshots. The published Surge adapter is never a comparison baseline.
function retain(dir, kind, text, reference) {
  const sha = digest(text);
  const leaf = hash => join(dir, hash + '.' + kind + '.txt');
  const pointer = join(dir, 'last-' + kind);
  const previous = existsSync(pointer) ? readFileSync(pointer, 'utf8').trim() : '';
  const valid = hash => /^[a-f0-9]{64}$/.test(hash || '') && existsSync(leaf(hash)) &&
    digest(readFileSync(leaf(hash))) === hash;
  const from = valid(previous) && previous !== sha ? previous : reference;
  const file = leaf(sha);
  if (!valid(sha)) save(file, text);
  let diff;
  if (sha !== from && valid(from)) {
    const cmp = spawnSync('git', ['diff', '--no-index', '--no-color', '--no-ext-diff', '--no-textconv',
      '--', basename(leaf(from)), basename(file)], { cwd: dir, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    if (cmp.status !== 1) throw Error('源码差异生成失败');
    diff = join(dir, from.slice(0, 12) + '-' + sha.slice(0, 12) + '.' + kind + '.diff');
    save(diff, cmp.stdout);
  }
  save(pointer, sha);
  return { file, sha, diff, changed: Boolean(previous && previous !== sha) };
}

export function readExport(app, folder, work) {
  const path = join(folder, fileName(app) + '.js');
  if (!existsSync(path)) return;
  try {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.size > 2 * 1024 * 1024) throw Error('需要不超过 2 MiB 的普通 JS 文件');
    const code = readFileSync(path, 'utf8');
    const { unsafe } = validateJS(code);
    const dir = join(work, app.id, 'import');
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    return { ...retain(dir, 'js', code, app.sha), unsafe };
  } catch (e) {
    return { error: e.message };
  }
}

async function checkSource(app, plugin, get, work, channel) {
  const dir = join(work, app.id, channel);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const result = { plugin };
  try {
    const lpx = await get(checkURL(plugin));
    const info = parsePlugin(lpx, app);
    result.lpx = retain(dir, 'lpx', lpx);
    result.url = info.url;
    result.rulesChanged = info.rules !== app.rules;
    const code = await get(info.url);
    const { unsafe } = validateJS(code);
    Object.assign(result, retain(dir, 'js', code, app.sha), { unsafe });
  } catch (e) {
    result.error = e.message;
  }
  return result;
}

export async function inspect(app, url, get, work) {
  const current = await checkSource(app, url, get, work, 'current');
  if (current.sha) return { current };
  const old = 'https://kelee.one/Tool/Loon/Lpx/' + fileName(app) + '.lpx';
  return { current, legacy: await checkSource(app, old, get, work, 'legacy') };
}

function describe(app, r, label) {
  const changes = [];
  if (r.lpx) changes.push(r.rulesChanged ? '插件规则有变化' : '插件规则一致');
  if (r.lpx?.changed) changes.push('插件文件有变化');
  if (r.url && r.url !== hub + '/plugins/js/' + app.id + '/' + fileName(app) + '.js' &&
      label === '新站') changes.push('脚本地址有变化');
  if (r.changed) changes.push('JS 与上次下载不同');
  if (r.unsafe) changes.push('包含 HTTP 或内网地址，需人工核对');
  const status = r.error ? (r.lpx ? 'JS 无法核实' : '无法核实') + '（' + r.error + '）' :
    (r.sha === app.sha ? 'JS 与基准一致' : 'JS 与基准不同') + ' ' + r.sha.slice(0, 12);
  console.log('  ' + label + '  ' + [status, ...changes].join('，'));
  for (const diff of [r.lpx?.diff, r.diff]) {
    if (diff) console.log('    差异 ' + relative(root, diff));
  }
}

async function main() {
  const baseline = JSON.parse(readFileSync(new URL('kelee-baseline.json', import.meta.url), 'utf8'));
  const args = process.argv.slice(2);
  if (args.length) {
    if (args.length !== 2 || args[0] !== '--from') {
      console.log('node Modules/Surge/Tools/kelee.mjs [--from 本地脚本目录]');
      if (args[0] !== '--help') process.exitCode = 1;
      return;
    }
    const files = {};
    for (const app of baseline.apps) {
      const result = readExport(app, resolve(args[1]), workDir);
      if (!result) continue;
      files[app.id] = result;
      describe(app, result, app.name);
    }
    if (!Object.keys(files).length) throw Error('目录中没有找到与仓库同名的 JS 文件');
    mkdirSync(workDir, { recursive: true, mode: 0o700 });
    save(join(workDir, 'import.json'), JSON.stringify({ checked: new Date().toISOString(), files }, null, 2) + '\n');
    if (Object.values(files).some(f => f.error)) process.exitCode = 2;
    return;
  }
  let rows;
  try {
    const catalog = JSON.parse(await download(hub + '/list.json'));
    if (!Array.isArray(catalog.lists) || !catalog.lists.length) throw Error('目录为空');
    rows = catalog.lists;
  } catch (e) {
    console.log('目录不可用，尝试上次已知的插件入口。' + (e instanceof SyntaxError ? '' : e.message));
  }
  console.log('可莉上游检查 · 基准 ' + baseline.date);
  const results = {};
  const queue = [...baseline.apps];
  async function worker() {
    while (queue.length) {
      const app = queue.shift();
      const known = hub + '/plugins/' + fileName(app) + '.lpx';
      let url = known, notice = '';
      if (rows) {
        try { url = discover(rows, app); }
        catch (e) { notice = e.message + '，使用已知入口'; }
      } else notice = '目录未核实';
      const record = await inspect(app, url, download, workDir);
      results[app.id] = { ...record, notice };
      console.log(app.name + (notice ? ' · ' + notice : ''));
      if (url !== known) console.log('  插件地址有变化 ' + url.split('?')[0]);
      describe(app, record.current, '新站');
      if (record.legacy) describe(app, record.legacy, '旧站参考');
    }
  }
  await Promise.all([worker(), worker()]);
  const all = Object.values(results);
  const verified = all.filter(r => r.current.sha && !r.notice).length;
  const report = join(workDir, 'latest.json');
  save(report, JSON.stringify({ checked: new Date().toISOString(), baseline: baseline.date, results }, null, 2) + '\n');
  console.log('新站已核实 ' + verified + '/' + all.length + '。旧站结果不代表新站版本。');
  console.log('本地报告 ' + report);
  if (verified !== all.length) process.exitCode = 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error(e.message); process.exitCode = 1; });
}
