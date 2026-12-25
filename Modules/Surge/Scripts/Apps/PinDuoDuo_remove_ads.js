// Surge adaptation of KeLee's pickup page filters (https://t.me/ibilibili).
// Keep Pinduoduo's own Next.js chunks. Only edit the returned pickup page.
(function () {
  let result = {};
  try {
    if ($response.status === 200 && typeof $response.body === 'string') {
      const html = $response.body;
      const body = removePromo(trimRecommendations(html));
      if (body !== html) result = { body };
    }
  } catch (_) {
    // Pass through unexpected page formats.
  }
  $done(result);
})();

function trimRecommendations(html) {
  const next = /(<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>)([\s\S]*?)(<\/script\s*>)/i;
  return html.replace(next, (original, open, json, close) => {
    const data = JSON.parse(json);
    const props = data?.props?.pageProps;
    const rows = props?.serverData;
    if (!Array.isArray(rows) || !rows.some(row => row?.key === 'queryStationPackageInfo')) return original;
    const pickup = rows.filter(row =>
      row?.key === 'queryStationPackageInfo' || row?.key === 'fastBindCMobilePreCheck');
    if (pickup.length === rows.length) return original;
    props.serverData = pickup;
    // JSON strings embedded in HTML must not be able to close the script element.
    return open + JSON.stringify(data).replace(/</g, '\\u003c') + close;
  });
}

function removePromo(html) {
  if (!html.includes('index_gif-container')) return html;
  const tags = /<script\b[^>]*>[\s\S]*?<\/script\s*>|<\/?div\b[^>]*>/gi;
  const promo = /\sclass\s*=\s*["'][^"']*\bindex_gif-container[^"']*["']/i;
  let out = '', start = 0, depth = 0, match;
  while ((match = tags.exec(html))) {
    const tag = match[0];
    if (/^<script/i.test(tag)) continue;
    if (!depth) {
      if (promo.test(tag)) {
        out += html.slice(start, match.index);
        depth = 1;
      }
    } else if (tag.startsWith('</')) {
      if (--depth === 0) start = tags.lastIndex;
    } else {
      depth++;
    }
  }
  return depth ? html : out + html.slice(start);
}
