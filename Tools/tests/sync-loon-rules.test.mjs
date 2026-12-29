import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {
  buildLoonRuleFile,
  convertSourceToLoonRules,
  fetchUpstreamText,
  syncLoonRules,
} from '../sync-loon-rules.mjs';

test('converts Surge DOMAIN-SET entries to Loon DOMAIN / DOMAIN-SUFFIX', () => {
  const input = [
    '# comment line',
    '',
    '.apple.com',
    'cdn.example.com',
    '.sub.example.org',
  ].join('\n');

  const { rules, skipped } = convertSourceToLoonRules(input, 'domainset');
  assert.deepEqual(rules, [
    'DOMAIN-SUFFIX,apple.com',
    'DOMAIN,cdn.example.com',
    'DOMAIN-SUFFIX,sub.example.org',
  ]);
  assert.deepEqual(skipped, []);
});

test('converts Surge non_ip ruleset and filters PROCESS-NAME and unsupported syntax', () => {
  const input = [
    '# header',
    'DOMAIN,api.openai.com',
    'DOMAIN-SUFFIX,anthropic.com',
    'DOMAIN-KEYWORD,openai',
    'DOMAIN-WILDCARD,s3-*.figma.com',
    'USER-AGENT,AppleTV*',
    'URL-REGEX,^http://www\\.microsoft\\.com/pki/',
    'IP-CIDR,17.0.0.0/8,no-resolve',
    'PROCESS-NAME,findmydevice-user-agent',
    'AND,((PROTOCOL,UDP),(DEST-PORT,123))',
  ].join('\n');

  const { rules, skipped } = convertSourceToLoonRules(input, 'ruleset');
  assert.deepEqual(rules, [
    'DOMAIN,api.openai.com',
    'DOMAIN-SUFFIX,anthropic.com',
    'DOMAIN-KEYWORD,openai',
    'DOMAIN-WILDCARD,s3-*.figma.com',
    'USER-AGENT,AppleTV*',
    'URL-REGEX,^http://www\\.microsoft\\.com/pki/',
    'IP-CIDR,17.0.0.0/8,no-resolve',
  ]);
  assert.equal(skipped.length, 2);
});

test('merges domainset and ruleset sources, deduplicates rules, and emits deterministic output', () => {
  const target = {
    name: 'cdn',
    title: 'Global Static CDN',
    sources: [
      { kind: 'domainset', path: 'List/domainset/cdn.conf' },
      { kind: 'ruleset', path: 'List/non_ip/cdn.conf' },
    ],
  };

  const result = buildLoonRuleFile(target, [
    { source: target.sources[0], text: '.cloudfront.net\nimg.example.com\n' },
    { source: target.sources[1], text: 'DOMAIN,img.example.com\nDOMAIN-WILDCARD,s3-*.figma.com\n' },
  ]);

  assert.equal(result.ruleCount, 3);
  assert.match(result.content, /# Rules: 3\n\nDOMAIN-SUFFIX,cloudfront\.net\nDOMAIN,img\.example\.com\nDOMAIN-WILDCARD,s3-\*\.figma\.com\n$/);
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

test('syncLoonRules writes new files, detects unchanged files, and removes stale .lsr files', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'loon-sync-test-'));
  try {
    await fs.writeFile(path.join(tmpDir, 'stale.lsr'), 'DOMAIN,old.example.com\n', 'utf8');

    const targets = [
      {
        name: 'demo',
        title: 'Demo',
        sources: [{ kind: 'domainset', path: 'List/domainset/demo.conf' }],
      },
    ];

    const fakeFetch = async () => ({
      ok: true,
      status: 200,
      text: async () => '.demo.example.com\n',
    });

    const firstRun = await syncLoonRules({
      outputDir: tmpDir,
      targets,
      fetchImpl: fakeFetch,
      bases: ['https://mock.test'],
    });
    assert.deepEqual(firstRun.removed, ['stale.lsr']);
    assert.equal(firstRun.summary[0].changed, true);

    const secondRun = await syncLoonRules({
      outputDir: tmpDir,
      targets,
      fetchImpl: fakeFetch,
      bases: ['https://mock.test'],
    });
    assert.deepEqual(secondRun.removed, []);
    assert.equal(secondRun.summary[0].changed, false);

    const files = await fs.readdir(tmpDir);
    assert.deepEqual(files, ['demo.lsr']);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('syncLoonRules converts local Surge rulesets to Loon .lsr without network fetches', async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'loon-local-test-'));
  try {
    const surgeDir = path.join(tmpRoot, 'Rules', 'Surge');
    const loonDir = path.join(tmpRoot, 'Rules', 'Loon');
    await fs.mkdir(surgeDir, { recursive: true });
    await fs.writeFile(
      path.join(surgeDir, 'us_brokers.list'),
      '# brokers\nDOMAIN-SUFFIX,ibkr.com\nDOMAIN,ibkr.paxosclients.com\n',
      'utf8',
    );

    const targets = [
      {
        name: 'us_brokers',
        title: 'US Brokers',
        sources: [{ kind: 'ruleset', localPath: 'Rules/Surge/us_brokers.list' }],
      },
    ];

    const failFetch = async () => {
      throw new Error('should not fetch for localPath source');
    };

    const run = await syncLoonRules({
      outputDir: loonDir,
      repoRoot: tmpRoot,
      targets,
      fetchImpl: failFetch,
    });

    assert.equal(run.summary.length, 1);
    assert.equal(run.summary[0].filename, 'us_brokers.lsr');
    assert.equal(run.summary[0].ruleCount, 2);
    assert.equal(run.summary[0].changed, true);

    const content = await fs.readFile(path.join(loonDir, 'us_brokers.lsr'), 'utf8');
    assert.match(content, /# Source: Rules\/Surge\/us_brokers\.list/);
    assert.match(content, /DOMAIN-SUFFIX,ibkr\.com\nDOMAIN,ibkr\.paxosclients\.com\n$/);
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  }
});
