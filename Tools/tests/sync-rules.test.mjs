import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {
  buildRuleFile,
  convertSourceRules,
  fetchUpstreamText,
  normalizeIpRule,
  syncRules,
} from '../sync-rules.mjs';

test('normalizes IP-CIDR, IP-CIDR6, and IP-ASN rules to always include no-resolve', () => {
  assert.equal(normalizeIpRule('IP-CIDR', '162.159.200.1/32'), 'IP-CIDR,162.159.200.1/32,no-resolve');
  assert.equal(
    normalizeIpRule('IP-CIDR', '17.0.0.0/8, no-resolve'),
    'IP-CIDR,17.0.0.0/8,no-resolve',
  );
  assert.equal(normalizeIpRule('IP-CIDR6', '2607:6bc0::/48'), 'IP-CIDR6,2607:6bc0::/48,no-resolve');
  assert.equal(normalizeIpRule('IP-ASN', '44907'), 'IP-ASN,44907,no-resolve');
  assert.equal(normalizeIpRule('IP-ASN', '44907,NO-RESOLVE'), 'IP-ASN,44907,NO-RESOLVE');
});

test('converts Surge DOMAIN-SET entries to DOMAIN / DOMAIN-SUFFIX for all three platforms', () => {
  const input = ['# comment', '', '.apple.com', 'cdn.example.com', '.sub.example.org'].join('\n');

  for (const platform of ['surge', 'loon', 'clash']) {
    const { rules, skipped } = convertSourceRules(input, 'domainset', platform);
    assert.deepEqual(rules, [
      'DOMAIN-SUFFIX,apple.com',
      'DOMAIN,cdn.example.com',
      'DOMAIN-SUFFIX,sub.example.org',
    ]);
    assert.deepEqual(skipped, []);
  }
});

test('filters platform-unsupported rule types, normalizes AND spacing, and appends no-resolve to IP rules', () => {
  const input = [
    '# header',
    'DOMAIN, api.openai.com',
    'IP-CIDR, 185.199.108.0/22',
    'IP-ASN, 44907',
    'PROCESS-NAME,com.netflix.mediaclient',
    'USER-AGENT,Netflix*',
    'URL-REGEX,^http://example\\.com/',
    'AND, ((DOMAIN-KEYWORD, openaicom-api-), (DOMAIN-SUFFIX, azurefd.net))',
  ].join('\n');

  const surge = convertSourceRules(input, 'ruleset', 'surge');
  assert.deepEqual(surge.rules, [
    'DOMAIN,api.openai.com',
    'IP-CIDR,185.199.108.0/22,no-resolve',
    'IP-ASN,44907,no-resolve',
    'PROCESS-NAME,com.netflix.mediaclient',
    'USER-AGENT,Netflix*',
    'URL-REGEX,^http://example\\.com/',
    'AND,((DOMAIN-KEYWORD,openaicom-api-),(DOMAIN-SUFFIX,azurefd.net))',
  ]);
  assert.equal(surge.skipped.length, 0);

  const loon = convertSourceRules(input, 'ruleset', 'loon');
  assert.deepEqual(loon.rules, [
    'DOMAIN,api.openai.com',
    'IP-CIDR,185.199.108.0/22,no-resolve',
    'IP-ASN,44907,no-resolve',
    'USER-AGENT,Netflix*',
    'URL-REGEX,^http://example\\.com/',
    'AND,((DOMAIN-KEYWORD,openaicom-api-),(DOMAIN-SUFFIX,azurefd.net))',
  ]);
  assert.equal(loon.skipped.length, 1);

  const clash = convertSourceRules(input, 'ruleset', 'clash');
  assert.deepEqual(clash.rules, [
    'DOMAIN,api.openai.com',
    'IP-CIDR,185.199.108.0/22,no-resolve',
    'IP-ASN,44907,no-resolve',
    'PROCESS-NAME,com.netflix.mediaclient',
    'AND,((DOMAIN-KEYWORD,openaicom-api-),(DOMAIN-SUFFIX,azurefd.net))',
  ]);
  assert.equal(clash.skipped.length, 2);
});

test('merges sources, applies excludeRules, deduplicates case-insensitively, and emits deterministic output', () => {
  const target = {
    name: 'global',
    title: 'Global',
    sources: [
      { kind: 'ruleset', path: 'List/non_ip/stream.conf' },
      { kind: 'ruleset', path: 'List/ip/cdn.conf' },
    ],
    excludeRules: ['DOMAIN,cache.video.iqiyi.com'],
  };

  const result = buildRuleFile(
    target,
    [
      {
        source: target.sources[0],
        text: 'DOMAIN,cache.video.iqiyi.com\nDOMAIN,Netflix.com\nDOMAIN,netflix.com\n',
      },
      {
        source: target.sources[1],
        text: 'IP-CIDR,162.159.200.1/32\nIP-CIDR,162.159.200.1/32,no-resolve\n',
      },
    ],
    'surge',
  );

  assert.equal(result.excludedCount, 1);
  assert.equal(result.ruleCount, 2);
  assert.match(result.content, /# Excluded: DOMAIN,cache\.video\.iqiyi\.com/);
  assert.match(
    result.content,
    /# Rules: 2\n\nDOMAIN,Netflix\.com\nIP-CIDR,162\.159\.200\.1\/32,no-resolve\n$/,
  );

  const clashResult = buildRuleFile(
    target,
    [
      {
        source: target.sources[0],
        text: 'DOMAIN-WILDCARD,*.example.com\n',
      },
      {
        source: target.sources[1],
        text: 'IP-CIDR6,2607:6bc0::/48\n',
      },
    ],
    'clash',
  );
  assert.match(
    clashResult.content,
    /# Rules: 2\n\npayload:\n  - 'DOMAIN-WILDCARD,\*\.example\.com'\n  - 'IP-CIDR6,2607:6bc0::\/48,no-resolve'\n$/,
  );
});

test('falls back to mirror when primary source fails or returns HTML error page', async () => {
  const calls = [];
  const fakeFetch = async (url) => {
    calls.push(url);
    if (url.startsWith('https://primary.test')) {
      return { ok: true, status: 200, text: async () => '<html>502 Bad Gateway</html>' };
    }
    return { ok: true, status: 200, text: async () => 'DOMAIN,ok.example.com\n' };
  };

  const { url, text } = await fetchUpstreamText('List/non_ip/test.conf', fakeFetch, [
    'https://primary.test',
    'https://backup.test',
  ]);

  assert.equal(calls.length, 2);
  assert.equal(url, 'https://backup.test/List/non_ip/test.conf');
  assert.equal(text, 'DOMAIN,ok.example.com\n');
});

test('syncRules writes Surge, Loon, and Clash files, fetches each upstream once, preserves us_brokers.list, and removes stale files', async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'rules-sync-test-'));
  try {
    const surgeDir = path.join(tmpRoot, 'Rules', 'Surge');
    const loonDir = path.join(tmpRoot, 'Rules', 'Loon');
    const clashDir = path.join(tmpRoot, 'Rules', 'Clash');
    await fs.mkdir(surgeDir, { recursive: true });
    await fs.mkdir(loonDir, { recursive: true });
    await fs.mkdir(clashDir, { recursive: true });

    await fs.writeFile(path.join(surgeDir, 'us_brokers.list'), 'DOMAIN-SUFFIX,ibkr.com\n', 'utf8');
    await fs.writeFile(path.join(surgeDir, 'stale.list'), 'DOMAIN,old.example.com\n', 'utf8');
    await fs.writeFile(path.join(loonDir, 'stale.lsr'), 'DOMAIN,old.example.com\n', 'utf8');
    await fs.writeFile(path.join(clashDir, 'stale.yaml'), "payload:\n  - 'DOMAIN,old.example.com'\n", 'utf8');

    const targets = [
      {
        name: 'global',
        title: 'Global',
        sources: [
          {
            kind: 'ruleset',
            label: 'inline:essentials',
            inlineText: 'DOMAIN,captive.apple.com\nPROCESS-NAME,netbiosd\nUSER-AGENT,Test*\n',
          },
          { kind: 'ruleset', path: 'List/non_ip/global.conf' },
          { kind: 'ruleset', localPath: 'Rules/Surge/us_brokers.list' },
          { kind: 'ruleset', path: 'List/ip/cdn.conf' },
          { kind: 'ruleset', url: 'https://external.test/AI.lsr' },
        ],
      },
    ];

    let fetchCount = 0;
    const fakeFetch = async (url) => {
      fetchCount += 1;
      if (url === 'https://external.test/AI.lsr') {
        return {
          ok: true,
          status: 200,
          text: async () => 'DOMAIN, api.openai.com\nDOMAIN, api.openai.com\n',
        };
      }
      if (url.endsWith('global.conf')) {
        return {
          ok: true,
          status: 200,
          text: async () => 'DOMAIN-SUFFIX,github.com\nPROCESS-NAME,GitHub\n',
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => 'IP-CIDR,185.199.108.0/22\n',
      };
    };

    const firstRun = await syncRules({
      surgeOutputDir: surgeDir,
      loonOutputDir: loonDir,
      clashOutputDir: clashDir,
      repoRoot: tmpRoot,
      targets,
      fetchImpl: fakeFetch,
      bases: ['https://mock.test'],
    });

    assert.equal(fetchCount, 3);
    assert.deepEqual(firstRun.removed.surge, ['stale.list']);
    assert.deepEqual(firstRun.removed.loon, ['stale.lsr']);
    assert.deepEqual(firstRun.removed.clash, ['stale.yaml']);
    assert.equal(firstRun.summary.surge[0].ruleCount, 8);
    assert.equal(firstRun.summary.loon[0].ruleCount, 6);
    assert.equal(firstRun.summary.clash[0].ruleCount, 7);

    const surgeFiles = (await fs.readdir(surgeDir)).sort();
    const loonFiles = (await fs.readdir(loonDir)).sort();
    const clashFiles = (await fs.readdir(clashDir)).sort();
    assert.deepEqual(surgeFiles, ['global.list', 'us_brokers.list']);
    assert.deepEqual(loonFiles, ['global.lsr']);
    assert.deepEqual(clashFiles, ['global.yaml']);
    const clashYaml = await fs.readFile(path.join(clashDir, 'global.yaml'), 'utf8');
    assert.match(clashYaml, /\npayload:\n  - 'DOMAIN,captive\.apple\.com'\n/);

    const secondRun = await syncRules({
      surgeOutputDir: surgeDir,
      loonOutputDir: loonDir,
      clashOutputDir: clashDir,
      repoRoot: tmpRoot,
      targets,
      fetchImpl: fakeFetch,
      bases: ['https://mock.test'],
    });
    assert.equal(secondRun.summary.surge[0].changed, false);
    assert.equal(secondRun.summary.loon[0].changed, false);
    assert.equal(secondRun.summary.clash[0].changed, false);
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  }
});

test('syncRules updates fallbackLocalPath on success and falls back to snapshot when remote URL returns 403', async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'rules-fallback-test-'));
  try {
    const surgeDir = path.join(tmpRoot, 'Rules', 'Surge');
    const loonDir = path.join(tmpRoot, 'Rules', 'Loon');
    const clashDir = path.join(tmpRoot, 'Rules', 'Clash');

    const targets = [
      {
        name: 'ai',
        title: 'AI',
        sources: [
          {
            kind: 'ruleset',
            url: 'https://blocked.test/AI.lsr',
            fallbackLocalPath: 'Rules/Sources/kelee_AI.lsr',
          },
        ],
      },
    ];

    const okFetch = async () => ({
      ok: true,
      status: 200,
      text: async () => 'DOMAIN,api.openai.com\n',
    });

    await syncRules({
      surgeOutputDir: surgeDir,
      loonOutputDir: loonDir,
      clashOutputDir: clashDir,
      repoRoot: tmpRoot,
      targets,
      fetchImpl: okFetch,
    });

    const snapshot = await fs.readFile(
      path.join(tmpRoot, 'Rules', 'Sources', 'kelee_AI.lsr'),
      'utf8',
    );
    assert.equal(snapshot, 'DOMAIN,api.openai.com\n');

    const forbiddenFetch = async () => ({
      ok: false,
      status: 403,
      text: async () => 'Forbidden',
    });

    const fallbackRun = await syncRules({
      surgeOutputDir: surgeDir,
      loonOutputDir: loonDir,
      clashOutputDir: clashDir,
      repoRoot: tmpRoot,
      targets,
      fetchImpl: forbiddenFetch,
    });

    assert.equal(fallbackRun.summary.surge[0].ruleCount, 1);
    assert.equal(fallbackRun.summary.surge[0].changed, false);
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  }
});
