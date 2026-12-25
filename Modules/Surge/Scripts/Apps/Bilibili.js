(async () => {
  const limit = 4 * 1024 * 1024;

  // Keep original wire bytes for fields that do not need editing.
  function* fields(data) {
    let pos = 0;
    function varint() {
      let n = 0;
      for (let shift = 0; shift < 70; shift += 7) {
        const b = data[pos++];
        if (b === undefined || (shift === 63 && b > 1)) throw Error('Invalid varint');
        n += (b & 127) * 2 ** shift;
        if (b < 128) return n;
      }
    }
    while (pos < data.length) {
      const start = pos;
      const tag = varint();
      if (tag < 8 || tag > 0xffffffff) throw Error('Invalid tag');
      const tagEnd = pos;
      const wire = tag & 7;
      let value;
      if (wire === 0) value = varint();
      else if (wire === 1) pos += 8;
      else if (wire === 5) pos += 4;
      else if (wire === 2) {
        const length = varint();
        const from = pos;
        pos += length;
        value = data.subarray(from, pos);
      } else throw Error('Unsupported wire type');
      if (pos > data.length) throw Error('Truncated field');
      yield { id: tag >>> 3, wire, value, start, tagEnd, end: pos };
    }
  }

  // Rules only shrink messages. Copy untouched spans and update nested lengths.
  function edit(rules) {
    return data => {
      let output, copied = 0, written = 0;
      for (const { id, wire, value, start, tagEnd, end } of fields(data)) {
        if (wire !== 2 || !rules[id]) continue;
        const next = rules[id](value);
        if (next === value) continue;
        output ??= new Uint8Array(data.length);
        const until = next === null ? start : tagEnd;
        output.set(data.subarray(copied, until), written);
        written += until - copied;
        copied = end;
        if (next === null) continue;
        let length = next.length;
        while (length >= 128) {
          output[written++] = (length & 127) | 128;
          length >>>= 7;
        }
        output[written++] = length;
        output.set(next, written);
        written += next.length;
      }
      if (!output) return data;
      output.set(data.subarray(copied), written);
      return output.subarray(0, written + data.length - copied);
    };
  }

  function contains(id, match, wire = 2) {
    return data => {
      for (const field of fields(data)) {
        if (field.id === id && field.wire === wire && match(field.value)) return true;
      }
      return false;
    };
  }

  const kind = code => contains(1, value => value === code, 0);
  const nonempty = value => value.length > 0;
  const drop = () => null;
  const dropIf = match => value => match(value) ? null : value;
  const text = new TextDecoder();
  const promo = value => /https:\/\/b23\.tv\/(?:cm|mall)(?:[/?#\s]|$)/i.test(text.decode(value));
  const pinnedAd = contains(12, content =>
    contains(1, promo)(content) || contains(5, contains(1, promo))(content));
  const popularAd = card => contains(11, () => true)(card) ||
    contains(1, contains(1, contains(12, nonempty)))(card);
  const related = edit({ 1: dropIf(card => kind(5)(card) || contains(11, nonempty)(card)) });
  const ipadCard = dropIf(contains(28, nonempty));
  const module = edit({ 22: related });
  const introduction = edit({ 2: module });
  const tabs = edit({ 1: edit({ 2: introduction }) });

  const filters = {
    'app.viewunite.v1.View/View': edit({ 5: tabs, 7: drop }),
    'app.viewunite.v1.View/RelatesFeed': related,
    'app.viewunite.v1.View/AIRelateAsync': edit({ 1: drop, 2: edit({ 1: module }) }),
    'app.view.v1.View/View': edit({ 10: ipadCard, 30: drop, 31: drop, 41: drop }),
    'app.view.v1.View/RelatesFeed': edit({ 1: ipadCard }),
    'app.dynamic.v2.Dynamic/DynAll': edit({ 1: edit({ 1: dropIf(kind(15)) }) }),
    'app.show.v1.Popular/Index': edit({ 1: dropIf(popularAd) }),
    'polymer.app.search.v1.Search/SearchAll': edit({
      4: dropIf(contains(4, value => /(^|_)ad(_|$)/i.test(text.decode(value)))),
    }),
    'main.community.reply.v1.Reply/MainList': edit({ 11: drop, 14: dropIf(pinnedAd), 28: dropIf(kind(3)) }),
  };

  async function gunzip(bytes) {
    // WebKit requires an ArrayBuffer here, without the five-byte gRPC header.
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        controller.close();
      },
    });
    const reader = stream.pipeThrough(new DecompressionStream('gzip')).getReader();
    const chunks = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        await reader.cancel();
        throw Error('Oversized response');
      }
      chunks.push(value);
    }
    const data = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      data.set(chunk, offset);
      offset += chunk.length;
    }
    return data;
  }

  const method = $request.url.split('/bilibili.')[1];
  const body = $response.body;
  if (!Object.hasOwn(filters, method) || $response.status >= 400 || !ArrayBuffer.isView(body) ||
      body.length < 5 || body.length > limit || body[0] > 1) return {};
  const header = new DataView(body.buffer, body.byteOffset, 5);
  if (header.getUint32(1) !== body.length - 5) return {};
  const payload = body[0] ? await gunzip(body.subarray(5)) : body.subarray(5);
  const filtered = filters[method](payload);
  if (filtered === payload) return {};

  // An uncompressed unary gRPC frame. Surge keeps the original HTTP/2 trailers.
  const frame = new Uint8Array(5 + filtered.length);
  new DataView(frame.buffer).setUint32(1, filtered.length);
  frame.set(filtered, 5);
  return { body: frame };
})().then(result => $done(result), () => $done({}));
