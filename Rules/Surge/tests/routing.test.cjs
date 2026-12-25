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

test('移除海外整域代理，保留已明确的国内入口', () => {
  const removed = ['taptap.com', 'oneplus.com', 'oneplus.net', 'wechat.com',
    'larkoffice.com', 'larkofficeimg.com', 'wps.com', 'wpscdn.com', 'hpstore-china.com', 'samsung.com'];
  for (const rule of globalRules) {
    for (const [, host] of rule.matchAll(/DOMAIN(?:-SUFFIX)?,([^,()]+)/g)) {
      assert.ok(!removed.some(root => host === root || host.endsWith('.' + root)), rule);
    }
  }
  for (const rule of ['DOMAIN,www.larkoffice.com', 'DOMAIN,www.taptap.cn',
    'DOMAIN-SUFFIX,oneplus.cn', 'DOMAIN-SUFFIX,weixin.com', 'DOMAIN-SUFFIX,wps.cn',
    'DOMAIN-SUFFIX,wpscdn.cn']) {
    assert.ok(china.includes(rule), rule);
  }
});

test('海外主机从国内父域排除，交还后续规则', () => {
  const exceptions = {
    'xiaomi.com': ['sdkconfig.ad.intl.xiaomi.com', 'data.mistat.india.xiaomi.com',
      'data.mistat.rus.xiaomi.com', 'global.market.xiaomi.com', 'data.mistat.intl.xiaomi.com'],
    'miui.com': ['tracking.rus.miui.com', 'adv.sec.intl.miui.com', 'global.miui.com'],
    'realme.com': ['iot-eu-logser.realme.com', 'iot-logser.realme.com'],
    'qiniup.com': ['up-na0.qiniup.com', 'up-as0.qiniup.com',
      'up-ap-southeast-2.qiniup.com', 'up-ap-southeast-3.qiniup.com'],
  };
  for (const [parent, hosts] of Object.entries(exceptions)) {
    const suffix = 'DOMAIN-SUFFIX,' + parent;
    assert.ok(!china.includes(suffix) && !globalRules.includes(suffix), parent);
    const rules = china.filter(r => r.startsWith('AND,((' + suffix + '),(NOT,'));
    assert.equal(rules.length, 1, parent);
    const exclusions = rules[0].split('(NOT,')[1];
    for (const host of hosts) {
      const expected = host === 'sdkconfig.ad.intl.xiaomi.com'
        ? 'DOMAIN-SUFFIX,ad.intl.xiaomi.com' : 'DOMAIN,' + host;
      assert.ok(exclusions.includes('(' + expected + ')'), host);
      for (const set of [globalRules, china]) {
        assert.ok(!set.includes('DOMAIN,' + host) && !set.includes('DOMAIN-SUFFIX,' + host), host);
      }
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
