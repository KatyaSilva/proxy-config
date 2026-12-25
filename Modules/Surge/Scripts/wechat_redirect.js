// Surge adapter for WeChat's confirmation pages. Original flow and BoxJs settings:
// https://github.com/zZPiglet/Task/blob/master/asset/UnblockURLinWeChat.js
(function () {
  'use strict';
  const hosts = ['weixin110.qq.com', 'security.wechat.com'];
  const args = new URLSearchParams(typeof $argument === 'string' ? $argument : '');
  const force = (args.get('forceRedirect') ?? 'true') === 'true';

  function decodeEntities(text) {
    const names = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", colon: ':', sol: '/', equals: '=' };
    return text.replace(/&(amp|lt|gt|quot|apos|colon|sol|equals|#\d+|#x[\da-f]+);/gi, (match, entity) => {
      const key = entity.toLowerCase();
      if (key[0] !== '#') return names[key];
      const code = key[1] === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1));
      return code <= 0x10ffff ? String.fromCodePoint(code) : match;
    });
  }

  function webURL(value) {
    if (typeof value !== 'string' || /[\x00-\x1f\x7f\\]/.test(value)) return null;
    const text = value.trim();
    if (!/^(?:https?:\/\/|(?:[\w-]+\.)+[a-z]{2,}(?:[/?#:]|$))/i.test(text)) return null;
    try {
      const url = new URL(/^https?:/i.test(text) ? text : 'https://' + text);
      if (url.username || url.password || hosts.includes(url.hostname.replace(/\.$/, ''))) return null;
      return url;
    } catch (_) { return null; }
  }

  function notify(url, alipay = false) {
    const link = alipay ? 'alipays://platformapi/startapp?appId=20000067&url=' + encodeURIComponent(url.href) : url.href;
    $notification.post('微信外链', alipay ? '点按在支付宝中打开' : '点按在浏览器中打开', url.hostname, { url: link });
  }

  function redirect(url) {
    // Keep only a short-lived repeat marker. Never persist the destination or its query.
    let hash = 0;
    for (const ch of url.href) hash = (Math.imul(31, hash) + ch.charCodeAt(0)) | 0;
    const key = 'loonAdMerge.wechat.lastRedirect';
    const now = Date.now();
    const [last, time] = ($persistentStore.read(key) || '').split(':');
    if (last === String(hash) && now - Number(time) < 3000 && now >= Number(time)) return $done({});
    $persistentStore.write(hash + ':' + now, key);
    return $done({ status: 302, headers: { Location: url.href, 'Cache-Control': 'no-store' }, body: '' });
  }

  function blocked(data) {
    // Explicit blocks never use forceRedirect. Limit the legacy lookup to WeChat itself.
    let options = {};
    try { options = JSON.parse($persistentStore.read('UnblockURLinWeChat') || '{}') || {}; } catch (_) {}
    const help = new URL(decodeEntities(data.btns[0].url));
    if (help.protocol !== 'https:' || !hosts.includes(help.host) || help.username || help.password ||
        help.pathname !== '/cgi-bin/mmspamsupport-bin/newreadtemplate') return $done({});
    help.pathname = '/cgi-bin/mmspamsupport-bin/redirecthelpcgi';
    if (!help.searchParams.get('exportkey')) {
      if (!options.wechatExportKey) return $done({});
      help.searchParams.set('exportkey', options.wechatExportKey);
    }
    return $httpClient.get({ url: help.href, 'auto-redirect': false, timeout: 5 }, (err, response, body) => {
      if (err || !response || response.status !== 200) return $done({});
      try {
        const button = JSON.parse(body).btns[0].url;
        let target = decodeURIComponent(button.match(/[?&]url=([^&]+)/)[1]).replace(/&block_?type=.*/, '');
        if (!target.includes('.')) {
          const bytes = atob(target.replace(/-/g, '+').replace(/_/g, '/'));
          target = new TextDecoder().decode(Uint8Array.from(bytes, c => c.charCodeAt(0)));
        }
        const url = webURL(target);
        if (!url || url.hostname === 'web.archive.org') return $done({});
        notify(url);
        if (options.useCache === 'true') return redirect(new URL('https://web.archive.org/web/20991231999999/' + url.href));
      } catch (_) { /* Keep the original warning when WeChat changes its response. */ }
      return $done({});
    });
  }

  try {
    if ($response.status !== 200 || typeof $response.body !== 'string') return $done({});
    const match = /(?:var|let|const)\s+cgiData\s*=\s*(\{[\s\S]*?\})\s*;/.exec($response.body);
    if (!match) return $done({});
    const data = JSON.parse(match[1].replace(/\\x([\da-f]{2})/gi, '\\u00$1'));
    if (data.type === 'block') return blocked(data);
    if (!['gray', 'newgray', 'empty'].includes(data.type)) return $done({});
    const raw = data.url || String(data.desc || '').match(/https?:\/\/[^\s<>"']+/i)?.[0];
    if (!raw) return $done({});
    let url = webURL(decodeEntities(raw));
    if (!url) return $done({});
    if (url.hostname === 'spotify.link') url = webURL(url.searchParams.get('$full_url')) || url;
    const alipay = url.hostname === 'qr.alipay.com';
    if (force && !alipay) return redirect(url);
    notify(url, alipay);
  } catch (_) { /* Unrecognized confirmation pages pass through unchanged. */ }
  return $done({});
})();
