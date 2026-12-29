#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const REPO_ROOT = path.resolve(__dirname, '..');
export const DEFAULT_SURGE_OUTPUT_DIR = path.join(REPO_ROOT, 'Rules', 'Surge');
export const DEFAULT_LOON_OUTPUT_DIR = path.join(REPO_ROOT, 'Rules', 'Loon');
export const DEFAULT_CLASH_OUTPUT_DIR = path.join(REPO_ROOT, 'Rules', 'Clash');

export const UPSTREAM_BASES = [
  'https://ruleset.skk.moe',
  'https://raw.githubusercontent.com/SukkaLab/ruleset.skk.moe/master',
  'https://ruleset-mirror.skk.moe',
];

// 手动维护的本地源规则文件，不在清理陈旧生成文件时删除
export const PRESERVED_SURGE_FILES = new Set(['us_brokers.list']);

// 合并后的 5 组规则清单（同时输出 Rules/Surge/*.list 与 Rules/Loon/*.lsr）
export const RULE_TARGETS = [
  {
    name: 'ai',
    title: 'AI Services, Apple Intelligence & AI IPs',
    sources: [
      {
        kind: 'ruleset',
        url: 'https://hub.kelee.one/rules/loon/AI.lsr',
        fallbackLocalPath: 'Rules/Sources/kelee_AI.lsr',
      },
      { kind: 'ruleset', path: 'List/non_ip/apple_intelligence.conf' },
      { kind: 'ruleset', path: 'List/ip/ai.conf' },
    ],
    // 剔除 AI.lsr 中误收的 AMD 中国开发者站
    excludeRules: ['DOMAIN,developer.amd.com.cn'],
  },
  {
    name: 'apple_direct',
    title: 'Apple Direct & China CDN',
    sources: [
      {
        kind: 'ruleset',
        label: 'inline:Apple physical/LAN direct essentials',
        inlineText: [
          'DOMAIN,captive.apple.com',
          'DOMAIN-SUFFIX,lcdn-locator.apple.com',
          'DOMAIN-SUFFIX,lcdn-registration.apple.com',
          'PROCESS-NAME,netbiosd',
        ].join('\n'),
      },
      { kind: 'domainset', path: 'List/domainset/apple_cdn.conf' },
      { kind: 'ruleset', path: 'List/non_ip/apple_cn.conf' },
    ],
  },
  {
    name: 'apple_proxy',
    title: 'Apple Global Services',
    sources: [
      { kind: 'ruleset', path: 'List/non_ip/apple_services.conf' },
      { kind: 'ruleset', path: 'List/ip/apple_services.conf' },
    ],
  },
  {
    name: 'direct',
    title: 'Direct, Microsoft China CDN & China Mainland Services',
    sources: [
      { kind: 'ruleset', path: 'List/non_ip/direct.conf' },
      { kind: 'ruleset', path: 'List/non_ip/microsoft_cdn.conf' },
      { kind: 'ruleset', path: 'List/non_ip/domestic.conf' },
      { kind: 'ruleset', path: 'List/ip/domestic.conf' },
    ],
  },
  {
    name: 'global',
    title: 'Global Services, Streaming, Telegram, US Brokers, Microsoft & CDN',
    sources: [
      { kind: 'ruleset', path: 'List/non_ip/stream.conf' },
      { kind: 'ruleset', path: 'List/ip/stream.conf' },
      { kind: 'ruleset', path: 'List/non_ip/telegram.conf' },
      { kind: 'ruleset', path: 'List/ip/telegram.conf' },
      { kind: 'ruleset', path: 'List/ip/telegram_asn.conf' },
      { kind: 'ruleset', localPath: 'Rules/Surge/us_brokers.list' },
      { kind: 'ruleset', path: 'List/non_ip/microsoft.conf' },
      { kind: 'domainset', path: 'List/domainset/cdn.conf' },
      { kind: 'ruleset', path: 'List/non_ip/cdn.conf' },
      { kind: 'ruleset', path: 'List/ip/cdn.conf' },
      { kind: 'ruleset', path: 'List/non_ip/global.conf' },
    ],
    // 剔除 stream.conf 中与大陆国内服务共用的误伤域名
    excludeRules: [
      'DOMAIN,cache.video.iqiyi.com',
      'DOMAIN,apm-misaka.biliapi.net',
    ],
  },
];

const IP_RULE_TYPES = new Set(['IP-CIDR', 'IP-CIDR6', 'IP-ASN']);

const PLATFORM_CONFIG = {
  surge: {
    label: 'Surge',
    extension: '.list',
    preservedFiles: PRESERVED_SURGE_FILES,
    supportedTypes: new Set([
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
      'PROCESS-NAME',
      'AND',
      'OR',
      'NOT',
      'DEST-PORT',
      'PROTOCOL',
      'SUBNET',
    ]),
  },
  loon: {
    label: 'Loon',
    extension: '.lsr',
    preservedFiles: new Set(),
    // Loon .lsr 原生支持的规则类型（保留 Loon 3.x 支持的 AND，过滤仅桌面端生效的 PROCESS-NAME）
    supportedTypes: new Set([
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
      'AND',
    ]),
  },
  clash: {
    label: 'Clash / Mihomo',
    extension: '.yaml',
    outputFormat: 'yaml',
    preservedFiles: new Set(),
    // Mihomo classical yaml 规则集支持的类型（过滤 Mihomo 不支持的 USER-AGENT / URL-REGEX）
    supportedTypes: new Set([
      'DOMAIN',
      'DOMAIN-SUFFIX',
      'DOMAIN-KEYWORD',
      'DOMAIN-WILDCARD',
      'IP-CIDR',
      'IP-CIDR6',
      'IP-ASN',
      'GEOIP',
      'PROCESS-NAME',
      'AND',
      'OR',
      'NOT',
    ]),
  },
};

const PLATFORMS = ['surge', 'loon', 'clash'];

/**
 * 规范化逻辑规则（AND/OR/NOT）内部逗号后的多余空格，确保 Surge / Loon / Mihomo 均可解析
 */
export function normalizeLogicalRule(ruleType, rest) {
  return `${ruleType},${rest.replace(/,\s+/g, ',')}`;
}

/**
 * 将单条规则安全编码为 YAML 单引号字符串（兼容 IPv6 冒号、通配符 * 与括号）
 */
export function formatYamlSingleQuoted(value) {
  return `'${value.replace(/'/g, "''")}'`;
}

/**
 * 强制为 IP-CIDR / IP-CIDR6 / IP-ASN 补齐 no-resolve，避免对域名请求触发本地 DNS 解析
 */
export function normalizeIpRule(ruleType, rest) {
  const parts = rest
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  const hasNoResolve = parts.slice(1).some((p) => p.toLowerCase() === 'no-resolve');
  if (!hasNoResolve) {
    parts.push('no-resolve');
  }
  return `${ruleType},${parts.join(',')}`;
}

/**
 * 将单份 domainset 或 ruleset 文本按目标平台（surge / loon）转换为标准规则行数组
 */
export function convertSourceRules(rawText, kind, platform = 'loon') {
  const config = PLATFORM_CONFIG[platform];
  if (!config) {
    throw new Error(`Unsupported platform: ${platform}`);
  }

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
    if (!config.supportedTypes.has(ruleType)) {
      skipped.push(line);
      continue;
    }

    const rest = line.slice(commaIndex + 1).trim();
    if (!rest) {
      skipped.push(line);
      continue;
    }

    if (IP_RULE_TYPES.has(ruleType)) {
      const normalized = normalizeIpRule(ruleType, rest);
      if (normalized) {
        rules.push(normalized);
      } else {
        skipped.push(line);
      }
      continue;
    }

    if (ruleType === 'AND' || ruleType === 'OR' || ruleType === 'NOT') {
      rules.push(normalizeLogicalRule(ruleType, rest));
      continue;
    }

    rules.push(`${ruleType},${rest}`);
  }

  return { rules, skipped };
}

/**
 * 合并多份来源，剔除排除项并去重（保留首次出现顺序），生成目标平台规则文件
 */
export function buildRuleFile(target, sourcePayloads, platform = 'loon') {
  const config = PLATFORM_CONFIG[platform];
  if (!config) {
    throw new Error(`Unsupported platform: ${platform}`);
  }

  const excludedSet = new Set((target.excludeRules || []).map((r) => r.trim().toLowerCase()));
  const seen = new Set();
  const mergedRules = [];
  let skippedCount = 0;
  let excludedCount = 0;

  for (const { source, text } of sourcePayloads) {
    const { rules, skipped } = convertSourceRules(text, source.kind, platform);
    skippedCount += skipped.length;
    for (const rule of rules) {
      const key = rule.toLowerCase();
      if (excludedSet.has(key)) {
        excludedCount += 1;
        continue;
      }
      if (!seen.has(key)) {
        seen.add(key);
        mergedRules.push(rule);
      }
    }
  }

  if (mergedRules.length === 0) {
    throw new Error(
      `Target "${target.name}" (${platform}) produced 0 rules; aborting to avoid writing empty file.`,
    );
  }

  const hasSukkaSource = target.sources.some((s) => Boolean(s.path));
  const headerLines = [
    `# ${config.label} Rule Set - ${target.title}`,
    ...(hasSukkaSource
      ? ['# Merged from SukkaW/Surge (https://github.com/SukkaW/Surge) and external sources']
      : ['# Generated from local Surge ruleset']),
    ...target.sources.map((s) => {
      if (s.inlineText !== undefined) return `# Source: ${s.label || 'inline'}`;
      if (s.localPath) return `# Source: ${s.localPath}`;
      if (s.url) return `# Source: ${s.url}`;
      return `# Source: https://ruleset.skk.moe/${s.path}`;
    }),
    ...(target.excludeRules?.length ? [`# Excluded: ${target.excludeRules.join(', ')}`] : []),
    `# Rules: ${mergedRules.length}`,
  ];

  const body =
    config.outputFormat === 'yaml'
      ? `payload:\n${mergedRules.map((r) => `  - ${formatYamlSingleQuoted(r)}`).join('\n')}\n`
      : `${mergedRules.join('\n')}\n`;

  return {
    content: `${headerLines.join('\n')}\n\n${body}`,
    ruleCount: mergedRules.length,
    skippedCount,
    excludedCount,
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
        headers: { 'User-Agent': 'proxy-config-rule-sync/2.0' },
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
 * 拉取单个固定外部 URL 文本，校验返回内容非 HTML 错误页
 */
export async function fetchDirectUrl(url, fetchImpl = fetch) {
  const resp = await fetchImpl(url, {
    headers: { 'User-Agent': 'proxy-config-rule-sync/2.0' },
    signal: AbortSignal.timeout(20000),
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch ${url} -> HTTP ${resp.status}`);
  }
  const text = await resp.text();
  if (!text.trim() || /^\s*<!doctype\s+html/i.test(text) || /^\s*<html/i.test(text)) {
    throw new Error(`Failed to fetch ${url} -> unexpected HTML/empty response`);
  }
  return { url, text };
}

/**
 * 同步生成 Surge、Loon 与 Clash/Mihomo 三端合并规则文件，并清理陈旧生成文件（保留受保护的本地源文件）
 */
export async function syncRules({
  surgeOutputDir = DEFAULT_SURGE_OUTPUT_DIR,
  loonOutputDir = DEFAULT_LOON_OUTPUT_DIR,
  clashOutputDir = DEFAULT_CLASH_OUTPUT_DIR,
  repoRoot = REPO_ROOT,
  targets = RULE_TARGETS,
  fetchImpl = fetch,
  bases = UPSTREAM_BASES,
} = {}) {
  const outputDirs = {
    surge: surgeOutputDir,
    loon: loonOutputDir,
    clash: clashOutputDir,
  };

  for (const dir of Object.values(outputDirs)) {
    await fs.mkdir(dir, { recursive: true });
  }

  // 缓存拉取结果，避免同一上游文件在三端重复请求
  const sourceCache = new Map();
  async function loadSource(source) {
    if (source.inlineText !== undefined) {
      return source.inlineText;
    }
    const cacheKey = source.localPath
      ? `local:${source.localPath}`
      : source.url
        ? `url:${source.url}`
        : `remote:${source.path}`;
    if (sourceCache.has(cacheKey)) {
      return sourceCache.get(cacheKey);
    }

    let text;
    if (source.localPath) {
      text = await fs.readFile(path.resolve(repoRoot, source.localPath), 'utf8');
    } else if (source.url) {
      try {
        ({ text } = await fetchDirectUrl(source.url, fetchImpl));
        if (source.fallbackLocalPath) {
          const snapshotPath = path.resolve(repoRoot, source.fallbackLocalPath);
          await fs.mkdir(path.dirname(snapshotPath), { recursive: true });
          let prev = null;
          try {
            prev = await fs.readFile(snapshotPath, 'utf8');
          } catch (err) {
            if (err.code !== 'ENOENT') throw err;
          }
          if (prev !== text) {
            await fs.writeFile(snapshotPath, text, 'utf8');
          }
        }
      } catch (err) {
        if (!source.fallbackLocalPath) throw err;
        console.warn(
          `[WARN] Remote source ${source.url} unavailable (${err.message}); falling back to ${source.fallbackLocalPath}`,
        );
        text = await fs.readFile(path.resolve(repoRoot, source.fallbackLocalPath), 'utf8');
      }
    } else {
      ({ text } = await fetchUpstreamText(source.path, fetchImpl, bases));
    }
    sourceCache.set(cacheKey, text);
    return text;
  }

  const summary = { surge: [], loon: [], clash: [] };
  const removed = { surge: [], loon: [], clash: [] };
  const expectedFiles = { surge: new Set(), loon: new Set(), clash: new Set() };

  for (const target of targets) {
    const payloads = [];
    for (const source of target.sources) {
      const text = await loadSource(source);
      payloads.push({ source, text });
    }

    for (const platform of PLATFORMS) {
      const config = PLATFORM_CONFIG[platform];
      const { content, ruleCount, skippedCount, excludedCount } = buildRuleFile(
        target,
        payloads,
        platform,
      );
      const filename = `${target.name}${config.extension}`;
      expectedFiles[platform].add(filename);

      const outPath = path.join(outputDirs[platform], filename);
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

      summary[platform].push({ filename, ruleCount, skippedCount, excludedCount, changed });
    }
  }

  for (const platform of PLATFORMS) {
    const config = PLATFORM_CONFIG[platform];
    const entries = await fs.readdir(outputDirs[platform], { withFileTypes: true });
    for (const entry of entries) {
      if (
        entry.isFile() &&
        entry.name.endsWith(config.extension) &&
        !expectedFiles[platform].has(entry.name) &&
        !config.preservedFiles.has(entry.name)
      ) {
        await fs.unlink(path.join(outputDirs[platform], entry.name));
        removed[platform].push(entry.name);
      }
    }
  }

  return { summary, removed };
}

async function main() {
  const { summary, removed } = await syncRules();

  for (const platform of PLATFORMS) {
    let totalRules = 0;
    let changedFiles = 0;
    console.log(`=== ${PLATFORM_CONFIG[platform].label} ===`);
    for (const item of summary[platform]) {
      totalRules += item.ruleCount;
      if (item.changed) changedFiles += 1;
      const tag = item.changed ? 'UPDATED' : 'UNCHANGED';
      const extras = [];
      if (item.skippedCount > 0) extras.push(`filtered ${item.skippedCount} unsupported`);
      if (item.excludedCount > 0) extras.push(`excluded ${item.excludedCount}`);
      console.log(
        `[${tag}] ${item.filename}: ${item.ruleCount} rules` +
          (extras.length ? ` (${extras.join(', ')})` : ''),
      );
    }
    if (removed[platform].length > 0) {
      console.log(`[REMOVED] ${removed[platform].join(', ')}`);
    }
    console.log(
      `${PLATFORM_CONFIG[platform].label} done: ${summary[platform].length} files, ${totalRules} total rules, ${changedFiles} updated, ${removed[platform].length} removed.`,
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
