(function () {
  'use strict';
  const request = typeof $request === 'undefined' ? {} : $request;
  const response = typeof $response === 'undefined' ? {} : $response;

  const host = request.url?.match(/^https?:\/\/([^/]+)\//i)?.[1];
  function header(name) {
    const headers = request.headers || {};
    const key = Object.keys(headers).find((key) => key.toLowerCase() === name);
    return key ? String(headers[key]) : '';
  }

  if (host === 'home.umetrip.com' || host === '114.115.217.129') {
    const rpid = header('rpid');
    return $done(/(?:^|\D)(?:1000002|1000019)(?:\D|$)/.test(rpid) ? { status: 404 } : {});
  }

  if (host === 'mobile.12306.cn') {
    return $done(header('operation-type') === 'com.cars.otsmobile.integration.activityBanner' ? { abort: true } : {});
  }

  if (host === 'recommend.10jqka.com.cn' && response.status === 200 && typeof response.body === 'string' && response.body) {
    let body;
    try { body = JSON.parse(response.body); } catch (_) { return $done({}); }
    if (!body || typeof body !== 'object' || !Array.isArray(body.data)) return $done({});
    const filtered = body.data.filter((item) => !(item && typeof item === 'object'
      && item.info && typeof item.info === 'object' && item.info.subject === 'ad'));
    if (filtered.length === body.data.length) return $done({});
    body.data = filtered;
    return $done({ body: JSON.stringify(body) });
  }

  return $done({});
})();
