(function () {
  if ($response.status !== 200 || !/\/chat\/limitInfo(?:\?|$)/i.test($request.url)) return $done({});
  let body;
  try { body = JSON.parse($response.body); } catch (_) { return $done({}); }
  if (body?.success === false || body?.error || ![true, 1].includes(body?.data?.limit)) return $done({});
  body.data.limit = false;
  $done({ body: JSON.stringify(body) });
})();
