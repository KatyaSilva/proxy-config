(function () {
  if ($response.status !== 200) return $done({});
  let body;
  try { body = JSON.parse($response.body); } catch (_) { return $done({}); }
  if (body?.success === false || body?.error) return $done({});
  const path = $request.url.split('?')[0];
  if (path.endsWith('/buffer/hotList') && body?.result?.topBanner != null) {
    delete body.result.topBanner;
  } else if (path.endsWith('/mang/preview/banners') && body?.data != null) {
    delete body.data;
  } else return $done({});
  $done({ body: JSON.stringify(body) });
})();
