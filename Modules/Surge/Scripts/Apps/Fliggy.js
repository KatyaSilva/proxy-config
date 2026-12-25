(function () {
  if (typeof $response === 'undefined' || !$response || $response.status !== 200 ||
      typeof $response.body !== 'string' || !$response.body) return $done({});
  function b64dec(s) {
    var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var out = [], buf = 0, bits = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === "=") break;
      var v = c.indexOf(ch);
      if (v < 0) continue;
      buf = (buf << 6) | v;
      bits += 6;
      if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 0xff); }
    }
    return out;
  }
  function b64enc(bytes) {
    var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var out = "";
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i];
      var b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
      var b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
      out += c.charAt(b0 >> 2);
      out += c.charAt(((b0 & 3) << 4) | (b1 >> 4));
      out += i + 1 < bytes.length ? c.charAt(((b1 & 15) << 2) | (b2 >> 6)) : "=";
      out += i + 2 < bytes.length ? c.charAt(b2 & 63) : "=";
    }
    return out;
  }
  function utf8dec(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
  }
  function utf8enc(str) {
    var s = unescape(encodeURIComponent(str));
    var a = [];
    for (var i = 0; i < s.length; i++) a.push(s.charCodeAt(i));
    return a;
  }
  const raw = $response.body.trim();
  const encoded = !raw.startsWith('{');
  let body;
  try { body = JSON.parse(encoded ? utf8dec(b64dec(raw)) : raw); } catch (_) { return $done({}); }
  if (!body?.data || body.success === false || body.error ||
      (Array.isArray(body.ret) && body.ret.some(value => /^FAIL/.test(value)))) return $done({});
  const data = body.data;
  let changed = false;
  if (Array.isArray(data.ctx?.strategyMessages) && data.ctx.strategyMessages.length) {
    data.ctx.strategyMessages = [];
    changed = true;
  }
  if (Array.isArray(data.ads) && data.ads.length) {
    data.ads = [];
    changed = true;
  }
  if (!changed) return $done({});
  const output = JSON.stringify(body);
  $done({ body: encoded ? b64enc(utf8enc(output)) : output });
})();
