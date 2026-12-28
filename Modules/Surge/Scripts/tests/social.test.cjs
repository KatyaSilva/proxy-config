const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const collection = require('./collection.cjs');
const redPaper = collection.loadModule('RedPaper_remove_ads');
const microblog = collection.loadModule('Weibo_remove_ads');
const matching = url => [...redPaper.matching(url), ...microblog.matching(url)];

function run(url, ...args) {
  assert.equal(collection.matching(url).length, 0, url);
  assert.equal(matching(url).length, 1, url);
  return (redPaper.matching(url).length ? redPaper : microblog).run(url, ...args);
}

const red = 'https://rec.xiaohongshu.com/api/sns/v6/homefeed?cursor=demo';
const weibo = 'https://sdkapp.uve.weibo.com/interface/sdk/sdkad.php';

test('Xiaohongshu filters sponsored cards and keeps notes', () => {
  const data = [{ id: 1, ads_info: {} }, { id: 2, model_type: 'note' }];
  assert.deepEqual(JSON.parse(run(red, { data, cursor: 1 }).body), { data: [data[1]], cursor: 1 });
});

test('Xiaohongshu distinguishes positive ad flags from zero, false and missing fields', () => {
  const keep = [{ id: 1, ad: '0' }, { id: 2, ad: 'false' }, { id: 3, is_ad: 0 }, { id: 4 }, { id: 5, ads_info: '0' }];
  const ads = [{ is_ad: 1 }, { is_ad: '1' }, { is_ad: true }, { ad: 'true' }, { ad: {} }, { ads_info: {} }, { model_type: 'ad' }];
  assert.deepEqual(JSON.parse(run(red, { data: [...keep, ...ads] }).body).data, keep);
  assert.deepEqual(run(red, { data: keep }), {});
});

test('Xiaohongshu keeps ordinary followed posts without a recommendation reason', () => {
  for (const path of ['v2/user/followings/followfeed', 'v4/followfeed']) {
    const url = 'https://edith.xiaohongshu.com/api/sns/' + path;
    const keep = [{ id: 1, model_type: 'note' }, { id: 2, recommend_reason: 'friend_post' }, { id: 3, recommend_reason: null }];
    const items = [...keep, { recommend_reason: 'recommend_user' }, { id: 5, is_ad: 1 }];
    assert.deepEqual(JSON.parse(run(url, { data: { items, cursor: 4 } }).body).data, { items: keep, cursor: 4 });
  }
});

test('Xiaohongshu enables saving on image notes and keeps unrelated actions intact', () => {
  const root = 'https://edith.xiaohongshu.com/api/sns/';
  const note = { id: '1', red_id: 'user', function_switch: [{ enable: false, reason: '作者已关闭保存' },
    { type: 'comment', enable: false, reason: '关闭评论' }], media_save_config: { disable_save: true },
    share_info: { function_entries: [{ type: 'share' }] } };
  const input = { data: [{ note_list: [note] }] };
  for (const endpoint of ['v1/note/imagefeed', 'v2/note/feed']) {
    const out = JSON.parse(run(root + endpoint, input).body).data[0].note_list;
    assert.deepEqual(out, [{ ...note, media_save_config: { disable_save: false, disable_watermark: true, disable_weibo_cover: true },
      function_switch: [{ enable: true, reason: '' }, note.function_switch[1]],
      share_info: { function_entries: [{ type: 'video_download' }, { type: 'share' }] } }]);
  }
  const follow = run(root + 'v4/followfeed', { data: { items: [{ recommend_reason: 'recommend_user' }, { id: 2 }] } });
  assert.deepEqual(JSON.parse(follow.body).data.items, [{ id: 2 }]);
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

test('Repeated feed loads refresh the URL without evicting other media until 64 distinct entries', () => {
  const store = new Map();
  const base = 'https://edith.xiaohongshu.com/api/sns/';
  const feed = (ids, version) => run(base + 'v4/note/videofeed', { data: ids.map(id => ({
    id, video_info_v2: { media: { stream: { h264: [{ master_url: 'https://example.org/' + id + '/' + version }] } } },
  })) }, { store });
  const get = id => run(base + 'v10/note/video/save', { data: { note_id: id } }, { store });
  feed(['first'], 1);
  const ids = Array.from({ length: 8 }, (_, i) => 'v' + i);
  for (let i = 0; i < 8; i++) feed(ids, i);
  assert.equal(JSON.parse(get('first').body).data.download_url, 'https://example.org/first/1');
  assert.equal(JSON.parse(get('v1').body).data.download_url, 'https://example.org/v1/7');
  feed(Array.from({ length: 55 }, (_, i) => 'more' + i), 1);
  assert.ok(get('first').body);
  feed(['last'], 1);
  assert.deepEqual(get('first'), {});
  assert.ok(get('v1').body);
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
    assert.deepEqual(result.data, [{ ...video, media_save_config: { disable_save: false, disable_watermark: true, disable_weibo_cover: true, extra: 3 },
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

test('Weibo handles the SDK trailing OK and ordinary preload JSON separately', () => {
  const sdk = run(weibo, '{"show_push_splash_ad":true,"ads":[{"displaytime":5}]}OK').body;
  assert.ok(sdk.endsWith('OK'));
  const parsed = JSON.parse(sdk.slice(0, -2));
  assert.equal(parsed.show_push_splash_ad, false);
  assert.equal(parsed.ads[0].displaytime, 0);
  const preload = run('https://bootpreload.uve.weibo.com/v2/ad/preload', { ads: [{ display_duration: 5 }] });
  assert.equal(JSON.parse(preload.body).ads[0].display_duration, 0);
});

test('Weibo preserves long IDs and cursors as numbers, including SDK replies ending in OK', () => {
  const url = 'https://api.weibo.cn/2/statuses/container_timeline';
  const post = '{"id":1234567890123456789,"text":"id: 9007199254740993"}';
  const tail = '],"next_cursor":987654321012345678}';
  const expected = '{"statuses":[' + post + tail;
  assert.deepEqual(run(url, expected), {});
  assert.equal(run(url, '{"statuses":[{"is_ad":1},' + post + tail).body, expected);
  assert.equal(run(weibo, '{"id":9007199254740993,"show_push_splash_ad":true}OK').body,
    '{"id":9007199254740993,"show_push_splash_ad":false}OK');
});

test('Weibo comment layouts keep ordinary usernames and empty ad markers and remove explicit ads', () => {
  const url = 'https://api.weibo.cn/2/comments/build_comments?count=10';
  const keep = [{ user: { name: '我的微博日记' }, text: '普通评论' }, { user: { name: '超话社区爱好者' } },
    { adType: 0 }, { adType: '0' }, { adType: null }, { adType: false }];
  const ads = [{ is_ad: 1 }, { adType: 2 }, { adType: '1' }, { adType: true }, { title_extra_text: '广告' }];
  for (const key of ['datas', 'root_comments', 'comments']) {
    const wrap = row => key === 'datas' ? { data: row } : row;
    const rows = [...keep, ...ads].map(wrap);
    const expected = keep.map(wrap);
    if (key === 'datas') {
      rows.push({ adType: 0, data: { text: '保留' } }, { adType: 1, data: { text: '推广' } });
      expected.push({ adType: 0, data: { text: '保留' } });
    }
    assert.deepEqual(JSON.parse(run(url, { [key]: rows }).body)[key], expected, key);
  }
});

test('Weibo removes marked ads while keeping normal feeds, votes, avatars and follow controls', () => {
  const url = 'https://api.weibo.cn/2/statuses/container_timeline?count=20';
  const normal = { data: { avatar: 'photo', follow_button: 1, vote: {}, text: '谈论广告', promotion: { type: 'read' } } };
  const cards = [normal, { data: { mblogtypename: '广告' } }, { data: { promotion: { recommend: '热推' } } }];
  assert.deepEqual(JSON.parse(run(url, { statuses: cards, next_cursor: 30 }).body), { statuses: [normal], next_cursor: 30 });
});

test('Both standalone modules have the full rule groups and no shared interception with the collection', () => {
  for (const [mod, count, maps, jq, filename] of [
    [redPaper, 12, 5, 4, 'RedPaper_remove_ads.js'], [microblog, 20, 18, 0, 'Weibo_remove_ads.js'],
  ]) {
    assert.equal(mod.scripts.length, count);
    assert.equal(mod.maps.length, maps);
    assert.equal(mod.rewrites.length, jq);
    assert.equal(new Set(mod.scripts.map(x => x.name)).size, count);
    assert.ok(mod.scripts.every(rule => rule.file.endsWith('/' + filename) && rule.phase === 'response'));
    assert.doesNotMatch(mod.source, /#!arguments|\{\{\{|argument=/);
    const hosts = mod.source.match(/^hostname = %APPEND% (.+)$/m)[1].split(', ');
    for (const host of hosts) assert.ok(!collection.source.includes(host), host);
  }
  for (const url of [red, weibo]) {
    for (const bad of ['', '<html>error</html>', 'bad json']) assert.deepEqual(run(url, bad), {});
    assert.deepEqual(run(url, { data: {} }, { status: 503 }), {});
  }
});

test('Xiaohongshu restores live, commerce, search, follow and widget filtering', () => {
  const api = 'https://edith.xiaohongshu.com/api/sns/';
  const normal = { model_type: 'note', id: '42', title: '旅行' };
  const data = [{ model_type: 'live_v2' }, { has_related_goods: true }, { card_icon: {} },
    { note_attributes: ['goods'] }, { ...normal, related_ques: {} }, { model_type: 'future' }];
  assert.deepEqual(JSON.parse(run(red, { data }).body).data, [normal, { model_type: 'future' }]);
  const clean = (route, value) => JSON.parse(run(api + route, { data: value }).body).data;
  assert.deepEqual(clean('v10/search/notes?x', { items: [normal, { model_type: 'search_card' }] }).items, [normal]);
  assert.deepEqual(clean('v2/user/followings/followfeed', { items: [
    { recommend_reason: 'friend_post' }, { recommend_reason: 'recommend_user' }] }).items, [{ recommend_reason: 'friend_post' }]);
  assert.deepEqual(clean('v2/note/widgets', { widget_list: [1], cooperate_binds: 2, widgets_ncb: {}, keep: 3 }), { keep: 3 });
  assert.deepEqual(clean('v5/recommend/user/follow_recommend', { title: '你可能感兴趣的人', rec_users: [1] }), {});
  assert.deepEqual(clean('v1/system_service/config', { splash: 1, store: {}, loading_img: 1, app_theme: {}, theme: 'ok' }), { theme: 'ok' });
  const config = { sideConfigHomepage: { componentConfig: { sidebar_config_cny_2025: { id: 1 }, id: 2 } } };
  assert.deepEqual(clean('v1/system/service/ui/config', config).sideConfigHomepage.componentConfig, { sidebar_config_cny_2025: {}, id: 2 });
  for (const [route, input, expected] of [
    ['v1/search/banner_list', { list: [1] }, {}], ['v1/search/hot_list', { items: [1] }, { items: [] }],
    ['v4/search/hint', { hint_words: [1] }, { hint_words: [] }],
    ['v4/search/trending', { queries: ['a'], hint_word: { x: 1 }, history: [3] }, { queries: [], hint_word: {}, history: [3] }],
  ]) {
    const [rule] = redPaper.matching(api + route + '?v=1');
    const out = spawnSync('jq', ['-c', rule.jq], { input: JSON.stringify({ data: input }), encoding: 'utf8' });
    assert.equal(out.status, 0, out.stderr);
    assert.deepEqual(JSON.parse(out.stdout), { data: expected });
  }
});

test('Weibo restores feed tabs, profile, follow prompts, message reminders, comments and video cleanup', () => {
  const clean = (route, body) => JSON.parse(run('https://api.weibo.cn/2/' + route + '?a=1', body).body);
  const group = { title: '默认分组', pageDatas: [{ title: '最新微博' }, { title: '商城' }] };
  const tabs = clean('groups/allgroups/v2', { pageDatas: [{ pageDataType: 'homeExtend' }, { categories: [group] }] });
  assert.equal(tabs.pageDatas.length, 1);
  assert.deepEqual(tabs.pageDatas[0].categories[0].pageDatas, [{ title: '微博' }]);
  assert.deepEqual(clean('client/publisher_list', { elements: [{ app_name: '图片' }, { app_name: '推广' }] }),
    { elements: [{ app_name: '图片' }] });
  assert.deepEqual(clean('messageflow/notice', { messages: [{ msg_card: { ad_tag: 1 } }, { id: 3 }] }), { messages: [{ id: 3 }] });
  assert.deepEqual(clean('friendships/create', { cards: [{ id: 1 }], following: true }), { cards: [], following: true });
  assert.deepEqual(clean('comments/build_comments', { datas: [{ data: { id: 2, comment_bubble: {} } },
    { data: { id: 3, is_ad: 1 } }, { type: 41, data: {} }] }), { datas: [{ data: { id: 2 } }] });
  assert.deepEqual(clean('video/tiny_stream_video_list', { statuses: [1], tab_list: [2] }), { statuses: [], tab_list: [] });
  assert.deepEqual(clean('!/huati/discovery_home_bottom_channels', { channelInfo: { channel_list: [{ title: '广场' }, { title: '关注' }] } }),
    { channelInfo: { channel_list: [{ title: '关注' }] } });
  assert.deepEqual(clean('statuses/extend', { custom_action_list: [{ type: 'mblog_menus_promote' }, { type: 'mblog_menus_copy_url' }] }),
    { custom_action_list: [{ type: 'mblog_menus_copy_url' }] });
  assert.deepEqual(run('https://api.weibo.cn/2/messageflow/notice', { error_code: 401, messages: [{ msg_card: { ad_tag: 1 } }] }), {});
});

test('Weibo keeps unrelated topic cards and distinguishes read from ad markers', () => {
  const api = 'https://api.weibo.cn/2/';
  const page = run(api + 'page?x', { card_group: [{ desc: '我的超话' }, { desc: '你可能感兴趣的超话' }] });
  assert.deepEqual(JSON.parse(page.body), { card_group: [{ desc: '我的超话' }] });
  const keep = { promotion: { type: 'read' }, title: '分享' };
  const result = run(api + 'statuses/container_timeline', { statuses: [keep, { promotion: { type: 'feed_ad_card' } }] });
  assert.deepEqual(JSON.parse(result.body), { statuses: [keep] });
  const profile = run(api + 'profile/me?uid=1', { vipHeaderBgImage: 'img', items: [
    { itemId: 'profileme_mine', header: { vipView: 1 }, items: [{ itemId: 'mainnums_friends' }] },
    { itemId: '100505_-_top8', items: [{ itemId: '100505_-_draft' }, { itemId: '100505_-_promote' }] },
  ] });
  const p = JSON.parse(profile.body);
  assert.equal(p.vipHeaderBgImage, undefined);
  assert.deepEqual(p.items[0].header, {});
  assert.deepEqual(p.items[1].items, [{ itemId: '100505_-_draft' }]);
});

test('Weibo keeps existing SDK and cached splash filtering, and drops promoted hot search rows', () => {
  const url = 'https://wbapp.uve.weibo.com/preload/get_ad?x';
  assert.equal(JSON.parse(run(url, { cached_ad: { ads: [{ duration: 4 }] } }).body).cached_ad.ads[0].duration, 0);
  const hot = run('https://api.weibo.cn/2/flowpage?x', { items: [{ items: [
    { data: { promotion: {} } }, { data: { id: 1 } }, { data: { pic: '_img_search_stick' } },
  ] }] });
  assert.deepEqual(JSON.parse(hot.body).items[0].items, [{ data: { id: 1 } }]);
});

test('Script paths are routed to exactly one standalone module, including all former full-version handlers', () => {
  const samples = [
    [redPaper, 'edith.xiaohongshu.com/api/sns/', [
      'v1/note/imagefeed', 'v1/note/live_photo/save', 'v1/system/service/ui/config', 'v1/system_service/config',
      'v2/system_service/splash_config', 'v2/note/widgets', 'v2/user/followings/followfeed', 'v4/followfeed',
      'v5/recommend/user/follow_recommend', 'v1/interaction/comment/video/download', 'v5/note/comment/list',
      'v2/note/feed', 'v3/note/videofeed', 'v6/homefeed', 'v10/search/notes', 'v4/note/videofeed', 'v10/note/video/save',
    ]],
    [microblog, 'api.weibo.cn/2/', [
      'checkin/show', 'client/publisher_list', 'push/active', 'groups/allgroups/v2', 'cardlist', 'page',
      'comments/build_comments', 'container/asyn', 'flowlist', 'flowpage', 'friendships/create', 'friendships/destroy',
      'profile/container_timeline', 'profile/dealatt', 'profile/me', 'profile/statuses/tab', 'profile/userinfo',
      'shproxy/chaohua/discovery/searchactive', 'statuses/comments_expand_child', 'statuses/container_detail_comment',
      'statuses/container_detail', 'statuses/container_timeline', 'statuses/container_timeline_hot', 'statuses/container_timeline_topic',
      'statuses/container_timeline_topicpage', 'statuses/container_timeline_unread', 'statuses/repost_timeline', 'statuses/unread_hot_timeline',
      'statuses/extend', 'statuses/show', 'video/full_screen_stream', 'video/tiny_stream_mid_detail', 'video/tiny_stream_video_list',
      '!/huati/discovery_home_bottom_channels', 'direct_messages/user_list', 'messageflow/notice', 'search/container_timeline',
      'search/finder', 'searchall',
    ]],
    [microblog, '', ['bootpreload.uve.weibo.com/v1/ad/preload', 'bootpreload.uve.weibo.com/v2/ad/preload',
      'sdkapp.uve.weibo.com/interface/sdk/sdkad.php', 'wbapp.uve.weibo.com/preload/get_ad', 'wbapp.uve.weibo.com/wbapplua/wbpullad.lua']],
  ];
  const covered = new Set();
  for (const [module, base, paths] of samples) {
    for (const path of paths) {
      const url = 'https://' + base + path + '?test=1';
      const routes = matching(url);
      assert.equal(routes.length, 1, url);
      assert.ok(module.scripts.includes(routes[0]), url);
      assert.equal(collection.matching(url).length, 0, url);
      covered.add(routes[0]);
      assert.deepEqual(module.run(url, '<html>error</html>'), {});
      assert.deepEqual(module.run(url, { error: 'expired' }), {});
    }
  }
  assert.equal(covered.size, redPaper.scripts.length + microblog.scripts.length);
});
