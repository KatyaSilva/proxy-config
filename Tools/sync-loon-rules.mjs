#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const REPO_ROOT = path.resolve(__dirname, '..');
export const DEFAULT_OUTPUT_DIR = path.join(REPO_ROOT, 'Rules', 'Loon');

export const UPSTREAM_BASES = [
  'https://ruleset.skk.moe',
  'https://raw.githubusercontent.com/SukkaLab/ruleset.skk.moe/master',
  'https://ruleset-mirror.skk.moe',
];

// 与 Surge 配置（surge-sukka.conf）保持一致的规则清单
export const RULE_TARGETS = [
  {
    name: 'direct',
    title: 'Direct & LAN Domains',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/direct.conf' }],
  },
  {
    name: 'apple_intelligence',
    title: 'Apple Intelligence',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/apple_intelligence.conf' }],
  },
  {
    name: 'stream',
    title: 'Streaming Media',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/stream.conf' }],
  },
  {
    name: 'telegram',
    title: 'Telegram',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/telegram.conf' }],
  },
  {
    name: 'us_brokers',
    title: 'US Brokers & International Brokerages',
    sources: [{ kind: 'ruleset', localPath: 'Rules/Surge/us_brokers.list' }],
  },
  {
    name: 'apple_cdn',
    title: 'Apple China CDN',
    sources: [{ kind: 'domainset', path: 'List/domainset/apple_cdn.conf' }],
  },
  {
    name: 'apple_cn',
    title: 'Apple China Services',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/apple_cn.conf' }],
  },
  {
    name: 'apple_services',
    title: 'Apple Services',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/apple_services.conf' }],
  },
  {
    name: 'microsoft_cdn',
    title: 'Microsoft China CDN',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/microsoft_cdn.conf' }],
  },
  {
    name: 'microsoft',
    title: 'Microsoft Services',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/microsoft.conf' }],
  },
  {
    name: 'domestic',
    title: 'China Mainland Services',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/domestic.conf' }],
  },
  {
    name: 'cdn',
    title: 'Global Static CDN',
    sources: [
      { kind: 'domainset', path: 'List/domainset/cdn.conf' },
      { kind: 'ruleset', path: 'List/non_ip/cdn.conf' },
    ],
  },
  {
    name: 'global',
    title: 'Global Services',
    sources: [{ kind: 'ruleset', path: 'List/non_ip/global.conf' }],
  },
];

// Loon .lsr 原生支持的规则类型（过滤掉仅桌面端生效的 PROCESS-NAME 及 Surge 独有语法）
const SUPPORTED_LOON_RULE_TYPES = new Set([
  'DOMAIN',
  'DOMAIN-SUFFIX',
  'DOMAIN-KEYWORD',
  'DOMAIN-WILDCARD',
  'USER-AGENT',
  'URL-REGEX',
  'IP-CIDR',
  'IP-CIDR6',
  'IP-ASN',
  'GEOIP',
]);

/**
 * 将单份 Surge domainset 或 ruleset 文本转换为 Loon .lsr 规则行数组
 */
export function convertSourceToLoonRules(rawText, kind) {
  const rules = [];
  const skipped = [];

  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith(';') || line.startsWith('//')) {
      continue;
    }

    if (kind === 'domainset') {
      if (line.startsWith('.')) {
        const domain = line.slice(1).trim();
        if (domain) {
          rules.push(`DOMAIN-SUFFIX,${domain}`);
        }
      } else {
        rules.push(`DOMAIN,${line}`);
      }
      continue;
    }

    const commaIndex = line.indexOf(',');
    if (commaIndex <= 0) {
      skipped.push(line);
      continue;
    }

    const ruleType = line.slice(0, commaIndex).trim().toUpperCase();
    if (!SUPPORTED_LOON_RULE_TYPES.has(ruleType)) {
      skipped.push(line);
      continue;
    }

    const rest = line.slice(commaIndex + 1).trim();
    if (!rest) {
      skipped.push(line);
      continue;
    }

    rules.push(`${ruleType},${rest}`);
  }

  return { rules, skipped };
}

/**
 * 合并多份来源，去重（保留首次出现顺序）并生成完整的 .lsr 文件内容
 */
export function buildLoonRuleFile(target, sourcePayloads) {
  const seen = new Set();
  const mergedRules = [];
  let skippedCount = 0;

  for (const { source, text } of sourcePayloads) {
    const { rules, skipped } = convertSourceToLoonRules(text, source.kind);
    skippedCount += skipped.length;
    for (const rule of rules) {
      if (!seen.has(rule)) {
        seen.add(rule);
        mergedRules.push(rule);
      }
    }
  }

  if (mergedRules.length === 0) {
    throw new Error(`Target "${target.name}" produced 0 rules; aborting to avoid writing empty file.`);
  }

  const hasRemoteSource = target.sources.some((s) => !s.localPath);
  const headerLines = [
    `# Loon Rule Set - ${target.title}`,
    ...(hasRemoteSource
      ? ['# Converted from SukkaW/Surge (https://github.com/SukkaW/Surge)']
      : ['# Converted from local Surge ruleset']),
    ...target.sources.map((s) =>
      s.localPath ? `# Source: ${s.localPath}` : `# Source: https://ruleset.skk.moe/${s.path}`,
    ),
    `# Rules: ${mergedRules.length}`,
  ];

  return {
    content: `${headerLines.join('\n')}\n\n${mergedRules.join('\n')}\n`,
    ruleCount: mergedRules.length,
    skippedCount,
  };
}

/**
 * 从主源与备用镜像依次拉取规则文本，校验返回内容非 HTML 错误页
 */
export async function fetchUpstreamText(relativePath, fetchImpl = fetch, bases = UPSTREAM_BASES) {
  const errors = [];

  for (const base of bases) {
    const url = `${base.replace(/\/$/, '')}/${relativePath}`;
    try {
      const resp = await fetchImpl(url, {
        headers: { 'User-Agent': 'proxy-config-loon-sync/1.0' },
        signal: AbortSignal.timeout(20000),
      });
      if (!resp.ok) {
        errors.push(`${url} -> HTTP ${resp.status}`);
        continue;
      }
      const text = await resp.text();
      if (!text.trim() || /^\s*<!doctype\s+html/i.test(text) || /^\s*<html/i.test(text)) {
        errors.push(`${url} -> unexpected HTML/empty response`);
        continue;
      }
      return { url, text };
    } catch (err) {
      errors.push(`${url} -> ${err.message}`);
    }
  }

  throw new Error(`Failed to fetch ${relativePath} from all sources:\n  ${errors.join('\n  ')}`);
}

/**
 * 同步全部目标规则到指定目录，并清理不在清单中的陈旧 .lsr 文件
 */
export async function syncLoonRules({
  outputDir = DEFAULT_OUTPUT_DIR,
  repoRoot = REPO_ROOT,
  targets = RULE_TARGETS,
  fetchImpl = fetch,
  bases = UPSTREAM_BASES,
} = {}) {
  await fs.mkdir(outputDir, { recursive: true });

  const expectedFiles = new Set();
  const summary = [];

  for (const target of targets) {
    const payloads = [];
    for (const source of target.sources) {
      if (source.localPath) {
        const text = await fs.readFile(path.resolve(repoRoot, source.localPath), 'utf8');
        payloads.push({ source, text });
      } else {
        const { text } = await fetchUpstreamText(source.path, fetchImpl, bases);
        payloads.push({ source, text });
      }
    }

    const { content, ruleCount, skippedCount } = buildLoonRuleFile(target, payloads);
    const filename = `${target.name}.lsr`;
    expectedFiles.add(filename);

    const outPath = path.join(outputDir, filename);
    let existing = null;
    try {
      existing = await fs.readFile(outPath, 'utf8');
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    const changed = existing !== content;
    if (changed) {
      await fs.writeFile(outPath, content, 'utf8');
    }

    summary.push({ filename, ruleCount, skippedCount, changed });
  }

  // 删除已从清单中移除的旧 .lsr 文件
  const removed = [];
  const entries = await fs.readdir(outputDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.lsr') && !expectedFiles.has(entry.name)) {
      await fs.unlink(path.join(outputDir, entry.name));
      removed.push(entry.name);
    }
  }

  return { summary, removed };
}

async function main() {
  const { summary, removed } = await syncLoonRules();
  let totalRules = 0;
  let changedFiles = 0;

  for (const item of summary) {
    totalRules += item.ruleCount;
    if (item.changed) changedFiles += 1;
    const tag = item.changed ? 'UPDATED' : 'UNCHANGED';
    console.log(
      `[${tag}] ${item.filename}: ${item.ruleCount} rules` +
        (item.skippedCount > 0 ? ` (filtered ${item.skippedCount} unsupported)` : ''),
    );
  }

  if (removed.length > 0) {
    console.log(`[REMOVED] ${removed.join(', ')}`);
  }

  console.log(
    `Done. ${summary.length} files, ${totalRules} total rules, ${changedFiles} updated, ${removed.length} removed.`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
