const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'wechat_redirect.js'), 'utf8');
const wxoa = fs.readFileSync(path.join(__dirname, '..', '..', 'WeChat_Official_Accounts_remove_ads.sgmodule'), 'utf8');
const moduleText = fs.readFileSync(path.join(__dirname, '..', '..', 'WeChat_Redirect.sgmodule'), 'utf8');
const endpoint = 'https://weixin110.qq.com/cgi-bin/mmspamsupport-bin/newredirectconfirmcgi?test=1';
const link = 'https://example.org/p?q=a%2Bb&next=2#part';

function run(data, { argument, store = new Map(), reply, now = 10000 } = {}) {
  const calls = [], notifications = [], requests = [];
  const body = typeof data === 'string' ? data : '<script>var cgiData = ' + JSON.stringify(data) + ';</script>';
  vm.runInNewContext(source, {
    URL, URLSearchParams, atob, TextDecoder,
    Date: class extends Date { static now() { return now; } },
    $environment: { system: 'iOS', 'surge-version': '6' },
    $request: { url: endpoint, method: 'GET', headers: {} },
    $response: { status: 200, body },
    $argument: argument,
    $persistentStore: { read: key => store.get(key), write: (value, key) => store.set(key, value) },
    $notification: { post: (title, subtitle, content, opts) => notifications.push(opts.url) },
    $httpClient: { get: (options, callback) => {
      requests.push(options.url);
      callback(reply ? null : 'timeout', { status: 200 }, JSON.stringify(reply));
    } },
    $done: value => calls.push(JSON.parse(JSON.stringify(value))),
  }, { timeout: 1000 });
  assert.equal(calls.length, 1);
  return { result: calls[0], notifications, requests };
}

test('The WeChat OA ad module keeps WeChat articles and contains no external link handlers', () => {
  assert.doesNotMatch(wxoa, /wechat_redirect|forceRedirect|newredirectconfirmcgi|weixin110|security\.wechat|微信外部链接/);
  assert.match(wxoa, /mp\.weixin\.qq\.com/);
  assert.match(wxoa, /^#!name=微信公众号去广告$/m);
  assert.match(moduleText, /^hostname = %APPEND% weixin110\.qq\.com, security\.wechat\.com$/m);
});

test('The standalone module enables the redirect by default only for WeChat confirmation pages', () => {
  const lines = moduleText.split('\n').filter(l => l.includes('newredirectconfirmcgi'));
  assert.equal(lines.length, 1);
  const rule = lines[0];
  assert.match(moduleText, /^#!arguments=.*forceRedirect:true/m);
  assert.match(rule, /argument="forceRedirect=\{\{\{forceRedirect\}\}\}"/);
  const version = moduleText.match(/^#!version=(\d{4}\.\d{2}\.\d{2})$/m)[1].replaceAll('.', '');
  assert.ok(rule.includes('script-path=https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Scripts/wechat_redirect.js?v=' + version + ','));
  assert.match(rule, /engine=webview/);
  const re = new RegExp(rule.match(/pattern=\(\?i\)([^,]+)/)[1], 'i');
  for (const host of ['weixin110.qq.com', 'security.wechat.com']) {
    assert.ok(re.test(endpoint.replace('weixin110.qq.com', host)));
  }
  assert.ok(!re.test(endpoint.replace('weixin110.qq.com', 'securityXwechat.com')));
  assert.ok(!re.test('https://mp.weixin.qq.com/s/article'));
});

test('Default and explicit true redirect ordinary links without a second notification', () => {
  for (const type of ['gray', 'newgray', 'empty']) {
    for (const argument of [undefined, 'forceRedirect=true']) {
      const { result, notifications, requests } = run({ type, url: link.replace('&', '&amp;') }, { argument });
      assert.equal(result.status, 302);
      assert.equal(result.headers.Location, link);
      assert.deepEqual(notifications, []);
      assert.deepEqual(requests, []);
    }
  }
  assert.equal(run({ type: 'gray', desc: '继续访问 ' + link }).result.headers.Location, link);
});

test('Disabled mode keeps the confirmation page and offers the browser notification', () => {
  const response = run({ type: 'gray', url: link }, { argument: 'forceRedirect=false' });
  assert.deepEqual(response.result, {});
  assert.deepEqual(response.notifications, [link]);
});

test('Alipay QR codes use a tap, never an automatic app launch', () => {
  const url = 'https://qr.alipay.com/demo';
  const response = run({ type: 'gray', url });
  assert.deepEqual(response.result, {});
  assert.match(response.notifications[0], /^alipays:\/\/platformapi\/startapp\?/);
  assert.equal(run({ type: 'gray', url: 'https://example.org/qr.alipay.com' }).result.status, 302);
});

test('Malformed pages, risky destinations and confirmation loops are left untouched', () => {
  const examples = ['javascript:alert(1)', 'file:///etc/passwd', 'https://user:pw@example.org',
    'https://example.org/\r\nX-Test: 1', endpoint, endpoint.replace('weixin110.qq.com', 'security.wechat.com')];
  for (const data of ['not a confirmation page', '<script>var cgiData = {bad};</script>',
    { type: 'gray' }, { type: 'unknown', url: link }, { type: 'block', url: link },
    ...examples.map(url => ({ type: 'gray', url }))]) {
    assert.deepEqual(run(data), { result: {}, notifications: [], requests: [] });
  }
});

test('A fast return to the same link stops the loop without storing the URL', () => {
  const store = new Map();
  const data = { type: 'gray', url: link };
  assert.equal(run(data, { store }).result.status, 302);
  assert.deepEqual(run(data, { store, now: 10500 }).result, {});
  assert.equal(run(data, { store, now: 16000 }).result.status, 302);
  assert.ok(!JSON.stringify([...store]).includes('example.org'));
});

test('Blocked pages retain the warning and resolve only a trusted help endpoint', () => {
  const help = 'https://weixin110.qq.com/cgi-bin/mmspamsupport-bin/newreadtemplate?exportkey=test';
  const input = { type: 'block', btns: [{ url: help }] };
  for (const target of [link, Buffer.from(link).toString('base64')]) {
    const reply = { btns: [{ url: 'https://example.org/?url=' + encodeURIComponent(target) }] };
    const res = run(input, { reply });
    assert.deepEqual(res.requests, [help.replace('newreadtemplate', 'redirecthelpcgi')]);
    assert.deepEqual(res.result, {});
    assert.deepEqual(res.notifications, [link]);
  }
  assert.deepEqual(run(input).result, {});
  for (const url of [help.replace('weixin110.qq.com', 'example.org'), help.split('?')[0]]) {
    assert.deepEqual(run({ type: 'block', btns: [{ url }] }).requests, []);
  }
});

test('A legacy cache preference cannot redirect blocked pages or forward the destination to an archive', () => {
  const help = 'https://weixin110.qq.com/cgi-bin/mmspamsupport-bin/newreadtemplate';
  const input = { type: 'block', btns: [{ url: help }] };
  const reply = { btns: [{ url: 'https://example.org/?url=' + encodeURIComponent(link) }] };
  for (const argument of ['forceRedirect=false', 'forceRedirect=true']) {
    const store = new Map([['UnblockURLinWeChat', JSON.stringify({ useCache: 'true', wechatExportKey: 'fixture' })]]);
    const res = run(input, { argument, store, reply });
    assert.deepEqual(res.result, {});
    assert.deepEqual(res.requests, [help.replace('newreadtemplate', 'redirecthelpcgi') + '?exportkey=fixture']);
    assert.deepEqual(res.notifications, [link]);
    assert.equal(store.size, 1);
  }
});
