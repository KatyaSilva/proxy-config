const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

function loadRules(name) {
  return readFileSync(join(__dirname, '..', name + '.list'), 'utf8')
    .split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
}

const ai = loadRules('AI');
const globalRules = loadRules('Global');
const china = loadRules('China');

test('三张表不重复声明相同规则', () => {
  const seen = new Set();
  for (const rule of [...ai, ...globalRules, ...china]) {
    assert.ok(!seen.has(rule), rule);
    seen.add(rule);
  }
});

test('直连例外在代理父域中按相同范围排除', () => {
  const exceptions = {
    'apple.com': ['captive.apple.com', 'lcdn-locator.apple.com'],
    'globalsign.com': ['ocsp.globalsign.com', 'ocsp2.globalsign.com'],
    'larkoffice.com': ['www.larkoffice.com'],
    'microsoft.com': ['download.microsoft.com', 'download.visualstudio.microsoft.com',
      'officecdn.microsoft.com', 'vscode.download.prss.microsoft.com', '.dl.delivery.mp.microsoft.com'],
    'miniso.com': ['www.miniso.com'],
    'windowsupdate.com': ['.download.windowsupdate.com'],
  };
  for (const [parent, hosts] of Object.entries(exceptions)) {
    const suffix = 'DOMAIN-SUFFIX,' + parent;
    assert.ok(!globalRules.includes(suffix), parent);
    const exclusions = globalRules.filter(r => r.startsWith('AND,((' + suffix + '),(NOT,'));
    assert.equal(exclusions.length, 1, parent);
    for (const host of hosts) {
      const rule = host.startsWith('.') ? 'DOMAIN-SUFFIX,' + host.slice(1) : 'DOMAIN,' + host;
      assert.ok(exclusions[0].includes('(' + rule + ')'), rule);
      assert.ok(china.includes(rule), rule);
    }
  }
});

test('保留常用 AI 和普通代理的边界，爱奇艺全域直连', () => {
  for (const host of ['ai.com', 'monica.im', 'copilot.microsoft.com', 'gemini.google.com']) {
    assert.ok(ai.includes('DOMAIN-SUFFIX,' + host), host);
  }
  for (const host of ['typeless.com', 'typeless-static.com', 'ego.app', 'citrolabs.ai',
    'deepl.com', 'grammarly.com', 'prowritingaid.com', 'fish.ai', 'fish.audio']) {
    assert.ok(globalRules.includes('DOMAIN-SUFFIX,' + host), host);
  }
  assert.ok(china.includes('DOMAIN-SUFFIX,iqiyi.com'));
  for (const host of ['www.apple.com', 'swcdn.apple.com', 'officecdnmac.microsoft.com']) {
    assert.ok(!china.includes('DOMAIN,' + host) && !china.includes('DOMAIN-SUFFIX,' + host), host);
  }
});
