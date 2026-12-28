(function () {
  'use strict';
  const req = typeof $request === 'undefined' ? {} : $request;
  const res = typeof $response === 'undefined' ? {} : $response;
  if (res.status !== 200 || !(res.body instanceof Uint8Array)) return $done({});

  const headers = req.headers || {};
  const rpidKey = Object.keys(headers).find(k => k.toLowerCase() === 'rpid');
  function rpidFromUrl(url) {
    const matched = /[?&]rpid=([^&]+)/i.exec(String(url || ''));
    return matched ? decodeURIComponent(matched[1]) : '';
  }
  const rpid = String(rpidKey ? headers[rpidKey] : '').trim() || rpidFromUrl(req.url);

  const EMPTY_PAYLOAD_RESPONSE = ['1000019', '1420002', '1370286', '1430064'];
  const HOME_KEEP_GROUPS = [10277, 10691, 111358, 111411, 111352, 111406, 111407, 111365, 111448];
  const HOME_SIGNATURE = [10277, 10691, 111358, 111352, 111411, 111406, 111407];
  const TARGET_GROUPS = [111353, 111435, 111357, 111442, 10673];
  const TARGET_NAMES = /无行程机票直销卡片|发现目的地|本地服务标题|新人券包/;
  const MY_PAGE_GROUPS = [111402, 111403, 111404];

  const isUmetripNative = /\/gateway\/api\/umetrip\/native/i.test(String(req.url || ''));
  const body = res.body;
  if ((!isUmetripNative && !EMPTY_PAYLOAD_RESPONSE.includes(rpid)) || body.length > 300000) {
    return $done({});
  }

  const decoder = new TextDecoder('utf-8');

  function readVarint(bytes, pos) {
    let value = 0;
    let shift = 0;
    while (pos < bytes.length && shift < 53) {
      const byte = bytes[pos++];
      value += (byte & 0x7f) * Math.pow(2, shift);
      if ((byte & 0x80) === 0) return [value, pos];
      shift += 7;
    }
    throw new Error('Invalid Protobuf varint');
  }

  function writeVarint(value) {
    const out = [];
    while (value > 127) {
      out.push((value & 0x7f) | 0x80);
      value = Math.floor(value / 128);
    }
    out.push(value);
    return out;
  }

  function parseFields(bytes) {
    const fields = [];
    let pos = 0;
    while (pos < bytes.length) {
      const start = pos;
      let tag;
      [tag, pos] = readVarint(bytes, pos);
      const fieldNo = Math.floor(tag / 8);
      const wireType = tag & 7;
      if (fieldNo <= 0) throw new Error('Invalid field number');
      let value;
      let payloadStart;
      let payloadEnd;
      if (wireType === 0) {
        [value, pos] = readVarint(bytes, pos);
      } else if (wireType === 1) {
        pos += 8;
      } else if (wireType === 2) {
        let length;
        [length, pos] = readVarint(bytes, pos);
        payloadStart = pos;
        pos += length;
        payloadEnd = pos;
      } else if (wireType === 5) {
        pos += 4;
      } else {
        throw new Error('Unsupported Protobuf wire type: ' + wireType);
      }
      if (pos > bytes.length) throw new Error('Truncated Protobuf field');
      fields.push({ fieldNo, wireType, value, start, end: pos, payloadStart, payloadEnd });
    }
    return fields;
  }

  function concat(parts) {
    let total = 0;
    for (const part of parts) total += part.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const part of parts) {
      out.set(part, offset);
      offset += part.length;
    }
    return out;
  }

  function wrapLengthField(fieldNo, payload) {
    return concat([
      new Uint8Array(writeVarint(fieldNo * 8 + 2)),
      new Uint8Array(writeVarint(payload.length)),
      payload,
    ]);
  }

  function payloadOf(bytes, field) {
    return bytes.subarray(field.payloadStart, field.payloadEnd);
  }

  function emptyPage() {
    return concat([
      wrapLengthField(1, new Uint8Array(0)),
      new Uint8Array([0x10, 0x00]),
      new Uint8Array([0x20, 0x00]),
    ]);
  }

  function emptyPayload(bytes) {
    const kept = [];
    const page = emptyPage();
    for (const field of parseFields(bytes)) {
      if (field.fieldNo === 7 && field.wireType === 2) {
        kept.push(wrapLengthField(7, page));
      } else {
        kept.push(bytes.subarray(field.start, field.end));
      }
    }
    return concat(kept);
  }

  function parseSection(bytes) {
    let fields;
    try { fields = parseFields(bytes); } catch (_) { return null; }
    let groupId = -1;
    let hasCard = false;
    let advert = false;
    for (const field of fields) {
      if (field.fieldNo === 2 && field.wireType === 0) groupId = field.value;
      if ((field.fieldNo === 8 || field.fieldNo === 32) && field.wireType === 2) hasCard = true;
      if (field.fieldNo === 37 && field.wireType === 2 && decoder.decode(payloadOf(bytes, field)).trim() === 'ADVERT') {
        advert = true;
      }
    }
    return hasCard ? { groupId, advert, fields } : null;
  }

  function sectionIsTarget(bytes) {
    const info = parseSection(bytes);
    if (!info) return false;
    if (TARGET_GROUPS.includes(info.groupId) || info.advert) return true;
    return TARGET_NAMES.test(decoder.decode(bytes));
  }

  function cleanSectionList(bytes, stats) {
    const fields = parseFields(bytes);
    const items = [];
    for (const field of fields) {
      const isSection = field.fieldNo === 5 && field.wireType === 2;
      const section = isSection ? payloadOf(bytes, field) : null;
      const info = isSection ? parseSection(section) : null;
      if (info) {
        stats.total++;
        if (HOME_SIGNATURE.includes(info.groupId)) stats.signature++;
      }
      items.push({ field, section, info, isSection });
    }
    const isHome = stats.signature >= 2;
    const kept = [];
    for (const item of items) {
      if (!item.isSection || !item.info) {
        kept.push(bytes.subarray(item.field.start, item.field.end));
        continue;
      }
      const remove = isHome
        ? !HOME_KEEP_GROUPS.includes(item.info.groupId) || item.info.advert
        : TARGET_GROUPS.includes(item.info.groupId) || item.info.advert || TARGET_NAMES.test(decoder.decode(item.section));
      if (remove) {
        stats.removed++;
        continue;
      }
      kept.push(bytes.subarray(item.field.start, item.field.end));
    }
    return concat(kept);
  }

  function cleanPageData(bytes, stats) {
    const kept = [];
    for (const field of parseFields(bytes)) {
      if (field.fieldNo === 2 && field.wireType === 2) {
        kept.push(wrapLengthField(2, cleanSectionList(payloadOf(bytes, field), stats)));
      } else {
        kept.push(bytes.subarray(field.start, field.end));
      }
    }
    return concat(kept);
  }

  function cleanHomeOuter(bytes, stats) {
    const kept = [];
    for (const field of parseFields(bytes)) {
      if (field.fieldNo === 1 && field.wireType === 2) {
        kept.push(wrapLengthField(1, cleanPageData(payloadOf(bytes, field), stats)));
      } else {
        kept.push(bytes.subarray(field.start, field.end));
      }
    }
    return concat(kept);
  }

  function deepClean(bytes, depth) {
    const kept = [];
    let removed = 0;
    for (const field of parseFields(bytes)) {
      if (field.wireType !== 2) {
        kept.push(bytes.subarray(field.start, field.end));
        continue;
      }
      const payload = payloadOf(bytes, field);
      if (payload.length > 80 && sectionIsTarget(payload)) {
        removed++;
        continue;
      }
      let sub = 0;
      let newPayload = payload;
      if (depth > 0 && payload.length > 80) {
        const head = payload[0];
        if (head !== 0x7b && head !== 0x5b && head !== 0x68 && head !== 0x20) {
          try {
            const result = deepClean(payload, depth - 1);
            if (result[1] > 0) {
              newPayload = result[0];
              sub = result[1];
            }
          } catch (_) {
            sub = 0;
          }
        }
      }
      if (sub > 0) {
        kept.push(wrapLengthField(field.fieldNo, newPayload));
        removed += sub;
      } else {
        kept.push(bytes.subarray(field.start, field.end));
      }
    }
    return [concat(kept), removed];
  }

  function moduleShouldBeRemoved(record) {
    const text = decoder.decode(record);
    for (const gid of MY_PAGE_GROUPS) {
      if (text.includes('"groupId":' + gid) || text.includes('"groupId": ' + gid)) return true;
    }
    return text.includes('会员卡片') || (text.includes('我的页') && text.includes('腰部'));
  }

  function myPageInner(bytes, stats) {
    const kept = [];
    for (const field of parseFields(bytes)) {
      if (field.fieldNo === 5 && field.wireType === 2 && moduleShouldBeRemoved(payloadOf(bytes, field))) {
        stats.removed++;
        continue;
      }
      kept.push(bytes.subarray(field.start, field.end));
    }
    return concat(kept);
  }

  function cleanMyPageList(bytes, stats) {
    const kept = [];
    for (const field of parseFields(bytes)) {
      if (field.fieldNo === 11 && field.wireType === 2) {
        kept.push(wrapLengthField(11, myPageInner(payloadOf(bytes, field), stats)));
      } else {
        kept.push(bytes.subarray(field.start, field.end));
      }
    }
    return concat(kept);
  }

  function cleanMyPageOuter(bytes, stats) {
    const kept = [];
    for (const field of parseFields(bytes)) {
      if (field.fieldNo === 1 && field.wireType === 2) {
        kept.push(wrapLengthField(1, cleanMyPageList(payloadOf(bytes, field), stats)));
      } else {
        kept.push(bytes.subarray(field.start, field.end));
      }
    }
    return concat(kept);
  }

  function isRelevant(bytes) {
    if (rpid === '1000002' || rpid === '1100001') return true;
    const text = decoder.decode(bytes);
    if (TARGET_NAMES.test(text) || text.includes('ADVERT')) return true;
    return TARGET_GROUPS.concat(MY_PAGE_GROUPS).some(id => text.includes(String(id)));
  }

  if (EMPTY_PAYLOAD_RESPONSE.includes(rpid)) {
    try {
      return $done({ body: emptyPayload(body) });
    } catch (_) {
      return $done({});
    }
  }

  if (!isRelevant(body)) return $done({});

  try {
    const stats = { total: 0, removed: 0, signature: 0 };
    const kept = [];
    let changed = false;
    for (const field of parseFields(body)) {
      if (field.fieldNo === 7 && field.wireType === 2) {
        const payload = payloadOf(body, field);
        const isMyPage = rpid === '1100001';
        let newPayload = isMyPage ? cleanMyPageOuter(payload, stats) : cleanHomeOuter(payload, stats);
        if (!isMyPage && stats.removed === 0) {
          const result = deepClean(payload, 4);
          if (result[1] > 0) {
            newPayload = result[0];
            stats.removed = result[1];
          }
        }
        if (stats.removed > 0) {
          kept.push(wrapLengthField(7, newPayload));
          changed = true;
        } else {
          kept.push(body.subarray(field.start, field.end));
        }
      } else {
        kept.push(body.subarray(field.start, field.end));
      }
    }
    $done(changed ? { body: concat(kept) } : {});
  } catch (_) {
    $done({});
  }
})();
