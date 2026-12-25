const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const { scripts, run, matching } = require('./collection.cjs');

test('All referenced scripts are in the repository and compile without legacy dependencies', () => {
  const files = new Set(scripts.map(rule => rule.file));
  for (const app of ['虎扑', '小红书', '微博', '拼多多', '京东', 'Soul', '淘宝', '知乎', '优酷', '山姆']) {
    assert.ok(scripts.some(rule => rule.name.startsWith(app + '_')), app);
  }
  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(code, /https?:\/\/kelee\.one\/Resource\//);
    new vm.Script(code, { filename: path.basename(file) });
  }
});

const hupu = 'https://games.mobileapi.hupu.com/1/1.2.34/buffer/hotList';
const red = 'https://rec.xiaohongshu.com/api/sns/v6/homefeed?cursor=demo';
const weibo = 'https://sdkapp.uve.weibo.com/interface/sdk/sdkad.php';
const pdd = 'https://m.pinduoduo.net/mdkd/package?from_app_scan=1';
const jd = 'https://api.m.jd.com/client.action?functionId=';
const soul = 'https://api-user.soulapp.cn/chat/limitInfo';
const taobao = 'https://guide-acs.m.taobao.com/gw/mtop.taobao.wireless.home.newface.awesome.get/1.0/';

test('Hupu and Xiaohongshu filter promotions and preserve feed items', () => {
  const result = { topBanner: {}, items: [{ id: 3 }] };
  assert.deepEqual(JSON.parse(run(hupu, { result }).body), { result: { items: result.items } });
  const data = [{ id: 1, ads_info: {} }, { id: 2, model_type: 'note' }];
  assert.deepEqual(JSON.parse(run(red, { data, cursor: 1 }).body), { data: [data[1]], cursor: 1 });
});

test('Weibo handles the SDK trailing OK and ordinary preload JSON separately', () => {
  const sdk = run(weibo, '{"show_push_splash_ad":true,"ads":[{"displaytime":5}]}OK').body;
  assert.ok(sdk.endsWith('OK'));
  const parsed = JSON.parse(sdk.slice(0, -2));
  assert.equal(parsed.show_push_splash_ad, false);
  assert.equal(parsed.ads[0].displaytime, 0);
  const preload = run('https://bootpreload.uve.weibo.com/v2/ad/preload', { ads: [{ display_duration: 5 }] });
  assert.equal(JSON.parse(preload.body).ads[0].display_duration, 0);
});

test('JD keeps delivery status and native tabs, Soul only changes the private chat limit', () => {
  const floors = [{ mId: 'jdDeliveryBanner' }, { mId: 'status', id: 'demo' }];
  assert.deepEqual(JSON.parse(run(jd + 'deliverLayer', { floors, order: 9 }).body), { floors: [floors[1]], order: 9 });
  const home = { floorList: [{ type: 'topRotate' }, { type: 'bottomXview' }, { type: 'recommend' }], webViewFloorList: [1] };
  assert.deepEqual(JSON.parse(run(jd + 'welcomeHome', home).body), { ...home, floorList: [home.floorList[0], home.floorList[2]] });
  const data = { limit: true, quota: 1, other: [{ code: 'SHOP' }] };
  assert.deepEqual(JSON.parse(run(soul, { data }).body), { data: { ...data, limit: false } });
  for (const body of [{ data: { limit: false } }, { data: { limit: 'unknown' } }, { success: false, data }]) {
    assert.deepEqual(run(soul, body), {});
  }
  assert.equal(matching('https://api-user.soulapp.cn/homepage/diamond/position/info').length, 0);
});

test('Taobao only filters marketing in the home sections and retains category icons', () => {
  const splash = 'https://guide-acs.m.taobao.com/gw/mtop.taobao.wireless.home.splash.awesome.get/1.0/';
  assert.match(matching(splash)[0].line, /data-type=text data="\{\}" status-code=200/);
  const keep = [{ sectionBizCode: 'kingkong' }, { sectionBizCode: 'categorytab' }, { sectionBizCode: 'new_feature' }];
  const base = { homePagePopDatas: [1], keep: 42, sections: [...keep, { sectionBizCode: 'ad_slot' },
    { args: { utLogMapEdge: { x_ad: '1' } } }] };
  const data = { containers: { home: { base } } };
  assert.deepEqual(JSON.parse(run(taobao, { data }).body).data.containers.home.base,
    { homePagePopDatas: [], keep: 42, sections: keep });
  assert.equal(matching('https://poplayer.template.alibaba.com/demo.json').length, 0);
});

test('Pinduoduo keeps its own JS, pickup data, surrounding HTML and escaped script text', () => {
  const chunk = 'https://pfile.pddpic.com/mdkd/mdkd/_next/static/chunks/9410-b8806e870a26db7d.js';
  const keep = [{ key: 'unknownPackageAction' }, { key: 'fastBindCMobilePreCheck' }, { key: 'queryStationPackageInfo', text: '</script>' }];
  const payload = { props: { pageProps: { serverData: [...keep, { key: 'recommendGoods' }] } } };
  const html = '<div>before<div class="index_gif-container_x"><div>ad</div></div>after</div>' +
    '<script src="' + chunk + '"></script><script id="__NEXT_DATA__" type="application/json">' +
    JSON.stringify(payload).replace(/</g, '\\u003c') + '</script>';
  const out = run(pdd, html).body;
  assert.ok(out.includes(chunk));
  assert.ok(out.includes('<div>beforeafter</div>'));
  assert.equal(out.match(/<\/script>/g).length, 2);
  const json = out.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1];
  assert.deepEqual(JSON.parse(json).props.pageProps.serverData, keep);
});

test('Failures, malformed payloads and unrecognized pickup pages pass through once', () => {
  for (const url of [hupu, red, weibo, pdd, jd + 'start', soul, taobao]) {
    for (const bad of ['', 'bad json', '<html>error</html>']) assert.deepEqual(run(url, bad), {});
    assert.deepEqual(run(url, { data: {}, result: {} }, { status: 503 }), {});
  }
  const unknown = '<script id="__NEXT_DATA__">{"props":{"pageProps":{"serverData":[{"key":"delivery"}]}}}</script>';
  assert.deepEqual(run(pdd, unknown), {});
  assert.deepEqual(run(pdd, '<div>keep</div><script>var label = "index_gif-container"</script>'), {});
});

test('Xiaohongshu enables saving on image notes without hiding organic feeds or changing other actions', () => {
  const normal = [{ model_type: 'live_v2' }, { model_type: 'note', has_related_goods: true, card_icon: 2 },
    { note_attributes: ['goods'], related_ques: {} }, { model_type: 'future' }, null];
  assert.deepEqual(JSON.parse(run(red, { data: [...normal, { ads_info: {} }] }).body), { data: normal });
  const root = 'https://edith.xiaohongshu.com/api/sns/';
  const note = { id: '1', red_id: 'user', function_switch: [{ enable: false, reason: '作者已关闭保存' },
    { type: 'comment', enable: false, reason: '关闭评论' }], media_save_config: { disable_save: true },
    share_info: { function_entries: [{ type: 'share' }] } };
  const input = { data: [{ note_list: [note] }] };
  for (const endpoint of ['v1/note/imagefeed', 'v2/note/feed']) {
    const out = JSON.parse(run(root + endpoint, input).body).data[0].note_list;
    assert.deepEqual(out, [{ ...note, media_save_config: { disable_save: false, disable_watermark: true },
      function_switch: [{ enable: true, reason: '' }, note.function_switch[1]],
      share_info: { function_entries: [{ type: 'video_download' }, { type: 'share' }] } }]);
  }
  assert.deepEqual(run(root + 'v4/followfeed', { data: { items: [{ recommend_reason: 'recommend_user' }] } }), {});
  assert.deepEqual(JSON.parse(run(root + 'v2/system_service/splash_config', { data: { ads_groups: [1], theme: 'keep' } }).body),
    { data: { ads_groups: [], theme: 'keep' } });
  assert.equal(matching('https://ci.xiaohongshu.com/system_config/watermark?a=1').length, 1);
});

test('Xiaohongshu video, Live Photo and comment save URLs match only their own media IDs', () => {
  const store = new Map();
  const url = 'https://edith.xiaohongshu.com/api/sns/';
  const call = (path, data) => run(url + path, { data }, { store });
  const media = src => ({ stream: { h265: [{ master_url: 'https://example.org/' + src }] } });
  const item = { id: 'v', video_info_v2: { media: media('video') },
    images_list: [{ live_photo_file_id: 'v', live_photo: { media: media('photo') } }] };
  assert.deepEqual(call('v4/note/videofeed', [item]), {});
  assert.deepEqual(call('v5/note/comment/list', { comments: [{ red_id: 'abc', sub_comments: [{ pictures: [
    { video_id: 'v', video_info: JSON.stringify(media('comment')) }] }] }] }), {});
  const video = { note_id: 'v', download_url: 'server' };
  assert.equal(JSON.parse(call('v10/note/video/save', video).body).data.download_url, 'https://example.org/video');
  assert.deepEqual(call('v10/note/video/save', { ...video, note_id: 'other' }), {});
  const blocked = { note_id: 'v', disable: true, status: 0, download_url: '', msg: '禁止下载', extra: 8 };
  assert.deepEqual(JSON.parse(call('v10/note/video/save', blocked).body).data,
    { note_id: 'v', status: 2, download_url: 'https://example.org/video', extra: 8 });
  assert.deepEqual(call('v10/note/video/save', { ...blocked, note_id: 'unrelated' }), {});
  const photo = call('v1/note/live_photo/save', { datas: [{ file_id: 'v', url: '', disable: true }] });
  assert.equal(JSON.parse(photo.body).data.datas[0].disable, undefined);
  assert.equal(JSON.parse(photo.body).data.datas[0].url, 'https://example.org/photo');
  const comment = call('v1/interaction/comment/video/download', { video: { video_id: 'v', video_url: 'server' } });
  assert.equal(JSON.parse(comment.body).data.video.video_url, 'https://example.org/comment');
});

test('Video menus keep action metadata and expose one enabled download action on repeated rewrites', () => {
  const download = { type: 'video_download', title: '下载', enable: false, reason: '限制' };
  const share = { type: 'share', title: '分享' };
  const video = { id: 'v1', model_type: 'note', media_save_config: { disable_save: true, extra: 3 },
    function_switch: [{ type: 'video_download', enable: false }, { type: 'share', enable: false }],
    share_info: { function_entries: [share, download] } };
  for (const path of ['v3/note/videofeed', 'v4/note/videofeed']) {
    const url = 'https://edith.xiaohongshu.com/api/sns/' + path;
    const result = JSON.parse(run(url, { data: [video, { model_type: 'ad' }] }).body);
    assert.deepEqual(result.data, [{ ...video, media_save_config: { disable_save: false, disable_watermark: true, extra: 3 },
      function_switch: [{ type: 'video_download', enable: true }, video.function_switch[1]],
      share_info: { function_entries: [{ ...download, enable: true, reason: '' }, share] } }]);
    assert.deepEqual(run(url, result), {});
    const empty = run(url, { data: [{ share_info: { function_entries: [] } }] });
    assert.deepEqual(JSON.parse(empty.body).data[0].share_info.function_entries, [{ type: 'video_download' }]);
  }
});

test('Only download controls are restored for legacy notes and partially populated share menus', () => {
  const url = 'https://edith.xiaohongshu.com/api/sns/v1/note/imagefeed';
  const input = { data: [{ note_list: [
    { media_save_config: { disable_save: true }, function_switch: [{ enable: false }] },
    { share_info: { title: 'share' }, function_switch: [{ type: 3, enable: false, reason: '无法下载' }] },
    { function_switch: [{ type: 'comment', enable: false }], share_info: { function_entries: 'unknown' } },
  ] }] };
  const notes = JSON.parse(run(url, input).body).data[0].note_list;
  assert.equal(notes[0].function_switch[0].enable, true);
  assert.deepEqual(notes[1].share_info, { title: 'share', function_entries: [{ type: 'video_download' }] });
  assert.deepEqual(notes[1].function_switch, [{ type: 3, enable: true, reason: '' }]);
  assert.deepEqual(notes[2], input.data[0].note_list[2]);
});

test('Restricted downloads require a current same-note media URL and never rewrite API failures', () => {
  const url = 'https://edith.xiaohongshu.com/api/sns/v10/note/video/save';
  const data = { note_id: 'abc', disable: true, msg: '无法保存' };
  const cached = { type: 'video', id: 'abc', url: 'https://example.org/movie', expires: Date.now() + 60000 };
  const cache = entry => new Map([['redBookMediaForSave', JSON.stringify([entry])]]);
  for (const entry of [{ ...cached, expires: 0 }, { ...cached, type: 'comment' }, { ...cached, id: 'wrong' }]) {
    assert.deepEqual(run(url, { data }, { store: cache(entry) }), {});
  }
  for (const error of [{ success: false }, { code: -100 }, { code: 403 }, { error: 'unauthorized' }]) {
    assert.deepEqual(run(url, { ...error, data }, { store: cache(cached) }), {});
  }
  assert.deepEqual(run(url, { data }, { store: cache(cached), status: 403 }), {});
  assert.deepEqual(run(url, { data }), {});
});

test('Weibo removes marked ads while keeping normal feeds, votes, avatars and follow controls', () => {
  const url = 'https://api.weibo.cn/2/statuses/container_timeline?count=20';
  const normal = { data: { avatar: 'photo', follow_button: 1, vote: {}, text: '谈论广告', promotion: { type: 'read' } } };
  const cards = [normal, { data: { mblogtypename: '广告' } }, { data: { promotion: { recommend: '热推' } } }];
  assert.deepEqual(JSON.parse(run(url, { statuses: cards, next_cursor: 30 }).body), { statuses: [normal], next_cursor: 30 });
});
