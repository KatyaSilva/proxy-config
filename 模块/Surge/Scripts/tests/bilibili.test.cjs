const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'Bilibili_remove_ads.sgmodule'), 'utf8');
const defaults = Object.fromEntries(source.match(/^#!arguments=(.+)$/m)[1].split(',').map(pair => pair.split(':')));
const grpc = 'https://grpc.biliapi.net/bilibili.';
const progress = grpc + 'app.viewunite.v1.View/ViewProgress';
const view = grpc + 'app.viewunite.v1.View/View';
const regex = pattern => new RegExp(pattern.replace(/^\(\?i\)/, ''), 'i');

function expand(overrides = {}) {
  const values = { ...defaults, ...overrides };
  return source.replace(/\{\{\{(\w+)\}\}\}/g, (_, key) => {
    assert.ok(Object.hasOwn(values, key), key);
    return values[key];
  });
}

function scripts(overrides) {
  const config = expand(overrides);
  const active = config.split('\n').filter(line => !line.startsWith('#') && line.includes(' = type=http-'));
  return (phase, url) => {
    const matches = active.filter(line => line.includes('type=http-' + phase + ',') &&
      regex(line.match(/pattern=([^,]+)/)[1]).test(url));
    assert.ok(matches.length <= 1, 'Conflicting scripts for ' + url);
    if (!matches.length) return undefined;
    return JSON.parse(matches[0].match(/argument="(.*)"$/)[1]);
  };
}

function rewrite(url, inputs, overrides) {
  const rules = [...expand(overrides).matchAll(/^http-response-jq (\S+) '(.*)'$/gm)]
    .filter(([, pattern]) => regex(pattern).test(url));
  assert.equal(rules.length, 1, url);
  const result = spawnSync('jq', ['-c', 'map(' + rules[0][2] + ')'], {
    input: JSON.stringify(inputs), encoding: 'utf8', timeout: 5000,
  });
  assert.equal(result.status, 0, result.error?.message || result.stderr);
  return JSON.parse(result.stdout);
}

test('Trending defaults to blocked on app.bilibili.com and can be disabled independently', () => {
  function mapped(url, overrides) {
    const section = expand(overrides).split('[Map Local]\n')[1].split('\n[')[0];
    return section.split('\n').filter(line => line && !line.startsWith('#') &&
      regex(line.split(' ')[0]).test(url));
  }
  const url = 'https://app.bilibili.com/x/v2/search/square?build=1';
  assert.match(mapped(url)[0], /"code":-404/);
  assert.deepEqual(mapped(url.replace('app.', 'api.')), []);
  assert.deepEqual(mapped(url, { blockTrending: '#' }), []);
  for (const path of ['resource/top/activity', 'vip/ads/materials']) {
    assert.equal(mapped('https://api.bilibili.com/x/' + path + '?a=1', { blockTrending: '#' }).length, 1);
  }
});

test('Only the gRPC host uses the optimized request, both hosts keep response filtering', () => {
  const lookup = scripts();
  for (const url of [view, grpc + 'main.community.reply.v1.Reply/MainList']) {
    const appUrl = url.replace('grpc.biliapi.net', 'app.bilibili.com');
    assert.equal(lookup('request', url).purifyComment, true);
    assert.equal(lookup('request', appUrl), undefined);
    assert.equal(lookup('response', url).purifyComment, true);
    assert.equal(lookup('response', appUrl).purifyComment, true);
  }
  assert.equal(lookup('request', progress.replace('grpc.biliapi.net', 'app.bilibili.com')).bsbPolicy, 'DIRECT');
});

test('The device-aware tab script runs even without CDN optimization and replaces the fixed layout', () => {
  const url = 'https://app.bilibili.com/x/resource/show/tab/v2?s_locale=zh-Hans_CN';
  for (const optimizeCdn of ['on', '#']) {
    const lines = expand({ optimizeCdn }).split('\n').filter(line => !line.startsWith('#'));
    const hits = lines.filter(line => line.includes('type=http-response,') &&
      regex(line.match(/pattern=([^,]+)/)[1]).test(url));
    assert.equal(hits.length, 1);
    assert.match(hits[0], /\/dist\/bilibili\.json\.js,/);
    assert.match(hits[0], /requires-body=true/);
    assert.ok(!lines.some(line => line.startsWith('http-response-jq ') && regex(line.split(' ')[1]).test(url)));
  }
});

test('Creator hub can be shown without overwriting active membership or duplicating a section', () => {
  const url = 'https://app.bilibili.com/x/v2/account/mine?build=1';
  const vip = { status: 1, type: 1, due_date: 1700000000000, label: { text: '原有会员' } };
  const hub = { title: '创作中心', items: [{ id: 171, uri: 'bilibili://uper/homevc' }], extra: 42 };
  assert.equal(scripts()('response', url), undefined);
  for (const overrides of [{}, { showCreatorHub: 'true' }, { showCreatorHub: 'false' }]) {
    const input = [[], [hub], [7, null, { items: 'changed' }, hub, hub]]
      .map(sections_v2 => ({ data: { vip, vip_type: 1, sections_v2 } }));
    const pages = rewrite(url, input, overrides);
    assert.equal(pages.length, input.length);
    for (const [index, { data }] of pages.entries()) {
      assert.deepEqual(data.vip, vip);
      assert.equal(data.vip_type, 1);
      assert.equal(data.sections_v2.filter(s => s.items.some(item => item.id === 171)).length,
        overrides.showCreatorHub === 'true' ? 1 : 0);
      if (index > 0 && overrides.showCreatorHub === 'true') assert.deepEqual(data.sections_v2[1], hub);
      assert.equal(data.sections_v2[0].items[0].id, 396);
    }
  }
});

test('Login errors and missing account data are returned intact', () => {
  const inputs = [{ code: -101, data: null }, { code: -1, data: { sections_v2: [] } },
    {}, { data: [] }, { data: { vip: 'unknown' } }];
  for (const path of ['mine', 'mine/ipad', 'myinfo']) {
    const url = 'https://app.bilibili.com/x/v2/account/' + path + '?build=1';
    assert.deepEqual(rewrite(url, inputs), inputs);
  }
});

test('SponsorBlock and CDN optimization are enabled by default', () => {
  const lookup = scripts();
  assert.equal(lookup('request', progress).bsbHost, 'bsb.prts.cc');
  assert.equal(lookup('request', progress).bsbPolicy, 'DIRECT');
  assert.equal(lookup('response', progress).bsb, 'on');
  assert.equal(lookup('request', view).optimizeCdn, 'on');
  assert.equal(lookup('response', view).optimizeCdn, 'on');
  assert.equal(lookup('response', view).cdnHost, 'upos-sz-mirrorcos.bilivideo.com');
  assert.equal(lookup('request', view).purifyComment, true);
  assert.doesNotMatch(source, /^DOMAIN,bsbsb\.top,/m);
});

test('Turning off SponsorBlock disables both phases and leaves CDN optimization on', () => {
  const lookup = scripts({ sponsorBlock: '#' });
  assert.equal(lookup('request', progress), undefined);
  assert.equal(lookup('request', grpc + 'community.service.dm.v1.DM/DmSegMobile'), undefined);
  assert.equal(lookup('response', progress).bsb, '#');
  assert.equal(lookup('response', view).optimizeCdn, 'on');
});

test('SponsorBlock passes the configured host and policy to the request script', () => {
  const enabled = scripts({ sponsorBlockPolicy: '视频 代理', optimizeRequest: '#' });
  assert.equal(enabled('request', view), undefined);
  assert.equal(enabled('request', progress).bsbHost, 'bsb.prts.cc');
  assert.equal(enabled('request', progress).bsbPolicy, '视频 代理');
  assert.equal(enabled('response', progress).bsb, 'on');
  const custom = scripts({ sponsorBlockHost: 'segments.example.org' });
  assert.equal(custom('request', grpc + 'community.service.dm.v1.DM/DmSegMobile').bsbHost, 'segments.example.org');
});

test('CDN settings reach playback, feeds, dynamic pages and history without overlapping scripts', () => {
  const cdnHost = 'cdn.example.org';
  const enabled = scripts({ cdnHost });
  const disabled = scripts({ optimizeCdn: '#' });
  assert.equal(disabled('request', view).optimizeCdn, '#');
  assert.equal(disabled('response', view).optimizeCdn, '#');
  assert.equal(disabled('response', progress).bsb, 'on');
  assert.equal(disabled('request', progress).bsbHost, 'bsb.prts.cc');
  for (const args of [enabled('request', view), enabled('response', view),
    enabled('response', grpc + 'app.playerunite.v1.Player/PlayViewUnite'),
    enabled('response', grpc + 'app.dynamic.v2.Dynamic/DynAll')]) {
    assert.equal(args.optimizeCdn, 'on');
    assert.equal(args.cdnHost, cdnHost);
  }
  for (const url of ['https://app.bilibili.com/x/v2/feed/index?a=1',
    'https://app.bilibili.com/x/v2/feed/index/story?a=1', grpc + 'app.interface.v1.History/CursorV2',
    ...['AllPersonal', 'Video', 'VideoPersonal'].map(suffix => grpc + 'app.dynamic.v2.Dynamic/Dyn' + suffix)]) {
    assert.equal(disabled('response', url), undefined);
    assert.equal(enabled('response', url).cdnHost, cdnHost);
  }
  assert.equal(enabled('response', grpc + 'app.dynamic.v2.Dynamic/DynVideoExtra'), undefined);
  assert.equal(enabled('response', grpc + 'app.interface.v1.History/CursorV2/extra'), undefined);
});

test('Channel and iPad pages drop paid prompts and ad banners while retaining ordinary items', () => {
  const banner = { type: 'BANNER', module_data: { items: [{ url: 'bilibili://video/1' }, {}, null] } };
  const promo = { url: 'https://www.bilibili.com/blackboard/era/example.html' };
  const keep = [{ type: 'NORMAL' }, { type: 'BANNER' }, null, { type: 'TIP_OTHER' }];
  const body = { data: { modules: [{ type: 'TIP' }, ...keep, { type: 'TIP_V2' },
    { type: 'BANNER', module_data: { items: [promo, ...banner.module_data.items] } }] } };
  for (const endpoint of ['pgc/page/channel', 'ogv/page/v2/bangumi', 'ogv/page/v2/cinema']) {
    const inputs = [body, {}, { data: null }, { data: { modules: {} } }];
    const pages = rewrite('https://api.bilibili.com/' + endpoint + '?a=1', inputs);
    assert.deepEqual(pages, [{ data: { modules: [...keep, banner] } }, ...inputs.slice(1)]);
  }
});
