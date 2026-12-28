const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { gzipSync } = require('node:zlib');
const { spawnSync } = require('node:child_process');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'Bilibili_remove_ads.sgmodule'), 'utf8');
const grpc = 'https://grpc.biliapi.net/bilibili.';
const app = 'https://app.bilibili.com/';
const live = 'https://api.live.bilibili.com/xlive/';
const api = 'https://api.bilibili.com/';
const regex = pattern => new RegExp(pattern.replace(/^\(\?i\)/, ''), 'i');
const maps = source.split('[Map Local]\n')[1].split('\n[')[0].split('\n').filter(s => s && !s.startsWith('#'));
const jq = [...source.matchAll(/^http-response-jq (\S+) '(.*)'$/gm)];
const scripts = source.split('\n').filter(line => line.includes(' = type=http-'));
const matching = url => [
  ...maps.filter(s => regex(s.split(' ')[0]).test(url)),
  ...jq.filter(([, pattern]) => regex(pattern).test(url)),
  ...scripts.filter(s => regex(s.match(/pattern=([^,]+)/)[1]).test(url)),
];

function rewrite(url, input, expected) {
  const rules = jq.filter(([, pattern]) => regex(pattern).test(url));
  assert.equal(rules.length, 1, url);
  assert.equal(matching(url).length, 1);
  const unchanged = [{ code: -101, data: input.data }, null, {}, { data: null }, { data: 5 },
    { data: { items: {}, modules: 1, card_list: 'changed' } }];
  const result = spawnSync('jq', ['-c', 'map(' + rules[0][2] + ')'], {
    input: JSON.stringify([input, ...unchanged]), encoding: 'utf8', timeout: 5000,
  });
  assert.equal(result.status, 0, result.error?.message || result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [expected, ...unchanged]);
}

test('Only ad responses are handled, with no traffic routing, CDN, request or skip controls', () => {
  assert.doesNotMatch(source, /#!arguments|\{\{\{|\[Rule\]|type=http-request|sponsorblock|bsb|skipSegments|空降助手|cdn|bilivideo|optimizeRequest|blockTrending|showCreatorHub|displayUpList/i);
  assert.equal(scripts.length, 1);
  assert.match(scripts[0], /type=http-response, .*script-path=https:\/\/raw\.githubusercontent\.com\/KatyaSilva\/proxy-config\/main\/Modules\/Surge\/Scripts\/Apps\/Bilibili\.js,/);
  assert.match(scripts[0], /binary-body-mode=true/);
  assert.match(scripts[0], /engine=webview/);
  assert.match(source, /^h2 = true$/m);
});

test('Original UI, playback, comments transport, paid notices and tracker settings are left to Bilibili', () => {
  const endpoints = [
    'app.playurl.v1.PlayURL/PlayView', 'app.playerunite.v1.Player/PlayViewUnite',
    'app.viewunite.v1.View/ViewProgress', 'app.view.v1.View/ViewProgress', 'app.view.v1.View/TFInfo',
    'app.interface.v1.Search/DefaultWords', 'app.interface.v1.Teenagers/ModeStatus',
    'community.service.dm.v1.DM/DmView', 'community.service.dm.v1.DM/DmSegMobile',
    'app.interface.v1.History/CursorV2', 'app.dynamic.v2.Dynamic/DynAllPersonal',
    'app.dynamic.v2.Dynamic/DynVideo', 'app.dynamic.v2.Dynamic/DynVideoPersonal',
  ];
  for (const url of [
    ...endpoints.flatMap(s => [grpc + s, app + 'bilibili.' + s]),
    ...['v2/search/square', 'v2/account/mine', 'v2/account/mine/ipad', 'v2/account/myinfo',
      'resource/show/skin', 'resource/show/tab/v2', 'resource/top/activity', 'resource/patch/tab/v2']
      .map(s => app + 'x/' + s + '?build=1'),
    api + 'pgc/view/v2/app/season?a=1', api + 'x/pd-proxy/tracker?a=1',
    live + 'app-room/v1/index/getInfoByUser?a=1', live + 'open-interface/v2/tracker/conf?a=1',
    live + 'e-commerce-interface/v1/ecommerce-user/get_shopping_info?a=1',
  ]) assert.equal(matching(url).length, 0, url);
});

test('Splash and promotional material endpoints return local responses without affecting other fields', () => {
  for (const url of [app + 'x/v2/splash/list', api + 'pgc/activity/deliver/material/receive',
    api + 'x/vip/ads/materials', app + 'x/vip/ads/materials',
    'https://line3-h5-mobile-api.biligame.com/game/live/large_card_material']) {
    assert.equal(matching(url + '?a=1').length, 1);
    const rule = matching(url + '?a=1')[0];
    assert.doesNotThrow(() => JSON.parse(rule.match(/ data="(.*)" status-code=/)[1]));
    assert.equal(matching(url + 'Extra?a=1').length, 0);
  }
  for (const endpoint of ['show', 'event/list2']) {
    rewrite(app + 'x/v2/splash/' + endpoint + '?a=1',
      { data: { show: [1], event_list: [2], flags: 3 } }, { data: { show: [], event_list: [], flags: 3 } });
  }
});

test('Feeds drop only ad cards and retain ordinary stories, links, courses, live streams and unknown types', () => {
  const organic = [{ card_goto: 'av', uri: 'https://original.test/video', image_infos: [1], game_info: {},
    course_info: {}, story_cart_icon: 1, free_flow_toast: 1 }, { card_goto: 'live' }, { banner_item: [1] },
    { card_goto: 'address' }, {}, null, 7];
  const ads = [{ ad_info: { id: 1 } }, { card_goto: 'ad_av' }, { card_goto: 'vertical_ad_picture' },
    { card_goto: 'vertical_ad_live' }, { card_goto: 'vertical_ad_av' }];
  for (const suffix of ['', '/story']) {
    rewrite(app + 'x/v2/feed/index' + suffix + '?a=1',
      { data: { items: [...ads, ...organic] } }, { data: { items: organic } });
  }
});

test('Channel and iPad pages keep paid prompts and organic banners', () => {
  const items = [{ url: 'bilibili://video/1' }, {}, null];
  const promo = { url: 'https://www.bilibili.com/blackboard/era/example.html' };
  const keep = [{ type: 'NORMAL' }, { type: 'BANNER' }, null, { type: 'TIP' }, { type: 'TIP_V2' }];
  const page = entries => ({ data: { modules: [...keep, { type: 'BANNER', module_data: { items: entries } }] } });
  for (const endpoint of ['pgc/page/channel', 'ogv/page/v2/bangumi', 'ogv/page/v2/cinema']) {
    rewrite(api + endpoint + '?a=1', page([promo, ...items]), page(items));
  }
});

test('Live ad filtering leaves reservations, tabs, shopping and room controls intact', () => {
  const normal = [{ card_type: 'live' }, {}, null];
  rewrite(live + 'app-interface/v2/index/feed?a=1',
    { data: { card_list: [{ card_type: 'banner_v2' }, ...normal, { card_type: 'activity_card_v1' }] } },
    { data: { card_list: normal } });
  const keep = { show_reserve_status: true, shopping_info: { is_show: 1 }, function_card: 1, new_tab_info: 2 };
  rewrite(live + 'app-room/v1/index/getInfoByRoom?a=1',
    { data: { ...keep, activity_banner_info: { ad: 1 }, big_card_info: { ad: 2 } } }, { data: keep });
});

const filter = new vm.Script(fs.readFileSync(path.join(__dirname, '../Apps/Bilibili.js'), 'utf8'));
const join = (...parts) => Buffer.concat(parts);
function number(value) {
  const bytes = [];
  while (value >= 128) {
    bytes.push(128 | (value & 127));
    value >>>= 7;
  }
  return Buffer.from([...bytes, value]);
}
const scalar = (id, value) => join(number(id * 8), number(value));
function field(id, ...parts) {
  const bytes = join(...parts.map(part => Buffer.from(part)));
  return join(number(id * 8 + 2), number(bytes.length), bytes);
}
function frame(message, gzip = false) {
  const data = gzip ? gzipSync(message) : message;
  const header = Buffer.alloc(5);
  header[0] = Number(gzip);
  header.writeUInt32BE(data.length, 1);
  return join(header, data);
}

async function check(method, input, expected, status = 200) {
  const url = grpc + method;
  assert.deepEqual(matching(url), scripts);
  assert.deepEqual(matching(app + 'bilibili.' + method), scripts);
  const calls = [];
  const original = Buffer.from(input);
  await filter.runInNewContext({
    $request: { url }, $response: { status, body: input }, $done: result => calls.push(result),
    TextDecoder, DecompressionStream, ReadableStream, Uint8Array, ArrayBuffer, DataView,
  }, { timeout: 1000 });
  assert.deepEqual(input, original);
  assert.equal(calls.length, 1);
  assert.deepEqual(Object.keys(calls[0]), expected ? ['body'] : []);
  if (expected) assert.deepEqual(Buffer.from(calls[0].body), frame(expected));
}

test('View and related feeds retain native links, payments, user controls and unknown protobuf fields', async () => {
  const opaque = Buffer.from([0x09, 1, 2, 3, 4, 5, 6, 7, 8, 0x15, 1, 2, 3, 4, 0x18, 0xff, 0xff, 1]);
  const normal = join(field(1, scalar(1, 6), field(12, field(4, 'https://video.test/a'), field(6, 'id'))),
    field(1, scalar(1, 11)), field(1, scalar(1, 4)), field(1, scalar(1, 1), field(11, '')));
  const ads = join(field(1, scalar(1, 5)), field(1, scalar(1, 1), field(11, 'ad')));
  const module = cards => join(scalar(1, 28), field(22, cards));
  const intro = cards => field(5, field(1, scalar(1, 1), field(2, field(2, scalar(1, 29)), field(2, module(cards)))));
  const keep = join(opaque, field(3, field(7, 'support')), field(300, 'x'.repeat(160)));
  const all = join(ads, normal);
  const method = 'app.viewunite.v1.View/';
  for (const gzip of [false, true]) {
    await check(method + 'View', frame(join(keep, field(7, 'ad'), intro(all)), gzip), join(keep, intro(normal)));
    await check(method + 'View', frame(join(keep, intro(normal)), gzip));
    await check(method + 'RelatesFeed', frame(all, gzip), normal);
    await check(method + 'AIRelateAsync', frame(join(field(1, 'ad'), field(2, field(1, module(all)))), gzip),
      field(2, field(1, module(normal))));
  }
});

test('iPad keeps regular recommendations and labels while removing commercial fields', async () => {
  const normal = field(9, 'https://media.test/' + 'x'.repeat(140));
  const keep = join(field(4, field(9, 'support')), field(10, normal), field(23, 'label'), field(50, 'other'));
  const ads = join(field(10, field(28, 'ad')), field(30, 'ad'), field(31, 'config'), field(41, 'ipad'));
  await check('app.view.v1.View/View', frame(join(ads, keep)), keep);
  await check('app.view.v1.View/RelatesFeed', frame(join(field(1, field(28, 'ad')), field(1, normal))), field(1, normal));
});

test('Comments keep regular pinned messages, polls and brand mentions while dropping explicit ad links', async () => {
  const pinned = text => field(14, field(12, field(1, text)));
  const normal = join(pinned('淘宝和京东的区别'), pinned('https://b23.tv/cmUser'), field(27, 'other'),
    field(28, scalar(1, 5)), field(28, scalar(1, 6)), field(3, 'https://b23.tv/cm/test'));
  const ads = join(field(11, 'ad'), pinned('点击 https://b23.tv/cm/123'),
    field(14, field(12, field(5, field(1, 'https://b23.tv/mall/123')))), field(28, scalar(1, 3)));
  await check('main.community.reply.v1.Reply/MainList', frame(join(ads, normal), true), normal);
});

test('Dynamics keep UP list, topics, live recommendations and native media URLs', async () => {
  const keep = join(field(1, scalar(1, 18)), field(1, scalar(1, 2), field(4, field(15, 'https://media.test'))));
  const layout = join(field(2, scalar(4, 0)), field(3, 'topics'));
  await check('app.dynamic.v2.Dynamic/DynAll',
    frame(join(field(1, keep, field(1, scalar(1, 15))), layout)), join(field(1, keep), layout));
});

test('Popular and search preserve organic topics, URLs and non-ad types', async () => {
  const cover = base => field(1, field(1, field(1, base)));
  const normal = join(cover(field(7, 'https://media.test/')), field(1, field(10, 'other')), field(1, field(12, 'topic')));
  await check('app.show.v1.Popular/Index',
    frame(join(field(1, field(11, 'ad')), normal, cover(field(12, 'ad')))), normal);
  const item = kind => field(4, field(1, 'https://video.test'), field(4, kind));
  const organic = join(item('video'), item('user_address'));
  await check('polymer.app.search.v1.Search/SearchAll', frame(join(item('video_ad_card'), organic, item('shop_ad'))), organic);
});

test('Errors, bad sizes, unknown frames, invalid gzip and oversized content pass through unchanged', async () => {
  const method = 'app.viewunite.v1.View/View';
  const ad = frame(field(7, 'ad'));
  await check(method, ad, undefined, 503);
  for (const malformed of [Buffer.alloc(0), Buffer.from([1, 0]), join(ad, ad), ad.subarray(0, ad.length - 1),
    frame(Buffer.from([0x3a, 0xff])), frame(Buffer.from([0x3a, 9, 1])), frame(Buffer.from([0, 1])),
    frame(Buffer.from([0x39, 1])), frame(Buffer.from([0x0f, 0])), join(Buffer.from([2]), ad.subarray(1)),
    join(Buffer.from([1]), ad.subarray(1)), frame(join(field(7, 'ad'), field(2, Buffer.alloc(4194304))), true)]) {
    await check(method, malformed);
  }
});
