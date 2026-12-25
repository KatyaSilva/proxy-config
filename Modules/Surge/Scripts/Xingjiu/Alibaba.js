// 杏九 · 优酷、菜鸟、淘宝。共用 URL 在 Surge 中只触发一次响应脚本。
// Each upstream handler below is isolated. Their original commits are linked inline.
(function () {
  const url = $request.url;
  const arg = typeof $argument === 'string' ? $argument : '';
  if (arg === 'orange-index') {
    let app;
    try { app = String(JSON.parse($response.body).appKey); }
    catch (_) { return $done({}); }
    if (app === '23050476') return cainiao();
    if (app === '23569910') return youku();
    return $done({});
  }
  if (arg === 'cainiao') return cainiao();

  // Only this recommendation endpoint is shared by Taobao and Youku.
  if (/^https?:\/\/acs\.m\.taobao\.com\/gw\/mtop\.relationrecommend\.wirelessrecommend\.recommend\//.test(url)) {
    const headers = $request.headers || {};
    const get = name => headers[Object.keys(headers).find(k => k.toLowerCase() === name)] || '';
    const key = get('x-appkey');
    if (key ? String(key) === '23569910' : /Youku|KuFlix/i.test(get('user-agent'))) return youku();
    return taobao();
  }
  if (/^https?:\/\/(?:(?:acs|guide-acs|trade-acs)\.m\.taobao\.com|waimai-guide\.ele\.me)\//.test(url)
      && !url.includes('/gw/mtop.youku.')) {
    if (typeof $response !== 'undefined' && $response &&
        /\/gw\/mtop\.taobao\.(?:wireless\.home\.|reborn\.mclaren|mclaren\.menue|volvo\.mytaobao)/.test(url)) {
      const raw = typeof $response.body === 'string' ? $response.body.trimStart() : '';
      if (/^[A-Za-z0-9+/]+=*$/.test(raw) || /"intl_[^"]+"\s*:/.test(raw)) return international();
    }
    return taobao();
  }
  return youku();
})();

function cainiao() {
// 杏九 · https://github.com/xingjiu29/Cainiao/blob/d8552acab5fdfb580b818cf53c6ccfe8fd9831a1/Cainiao.js
(()=>{var ue=Object.defineProperty;var X=r=>{throw TypeError(r)};var fe=(r,e,t)=>e in r?ue(r,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):r[e]=t;var m=(r,e,t)=>fe(r,typeof e!="symbol"?e+"":e,t),z=(r,e,t)=>e.has(r)||X("Cannot "+t);var p=(r,e,t)=>(z(r,e,"read from private field"),t?t.call(r):e.get(r)),L=(r,e,t)=>e.has(r)?X("Cannot add the same private member more than once"):e instanceof WeakSet?e.add(r):e.set(r,t),B=(r,e,t,a)=>(z(r,e,"write to private field"),a?a.call(r,t):e.set(r,t),t),D=(r,e,t)=>(z(r,e,"access private method"),t);var k=(function(){switch(!0){case(typeof $task<"u"||typeof $prefs<"u"):return"Quantumult X";case typeof $loon<"u":return"Loon";case typeof $rocket<"u":return"Shadowrocket";case typeof Egern<"u":return"Egern";case!!(typeof $environment<"u"&&$environment?.["surge-version"]):return"Surge";case!!(typeof $environment<"u"&&$environment?.["stash-version"]):return"Stash";case typeof Cloudflare<"u":return"Worker";case!!(typeof process<"u"&&process?.versions?.node):return"Node.js";default:return}})();var x,M,N,b,s=class s{static error(...e){if(!(p(s,b)<1)){switch(k){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":case"Quantumult X":default:e=e.map(t=>`\u274C ${t}`);break;case"Worker":case"Node.js":e=e.map(t=>`\u274C ${t?.stack??t}`);break}s.log(...e)}}static info(...e){p(s,b)<3||(e=e.map(t=>`\u2139\uFE0F ${t}`),s.log(...e))}static get logLevel(){switch(p(s,b)){case 0:return"OFF";case 1:return"ERROR";case 2:return"WARN";case 3:default:return"INFO";case 4:return"DEBUG";case 5:return"ALL"}}static set logLevel(e){switch(typeof e){case"string":e=e.toLowerCase();break;case"number":break;default:e="warn";break}switch(e){case 0:case"off":B(s,b,0);break;case 1:case"error":B(s,b,1);break;case 2:case"warn":case"warning":default:B(s,b,2);break;case 3:case"info":B(s,b,3);break;case 4:case"debug":B(s,b,4);break;case 5:case"all":B(s,b,5);break}}static warn(...e){p(s,b)<2||(e=e.map(t=>`\u26A0\uFE0F ${t}`),s.log(...e))}};x=new WeakMap,M=new WeakMap,N=new WeakMap,b=new WeakMap,L(s,x,new Map([])),L(s,M,[]),L(s,N,new Map([])),m(s,"clear",()=>{}),m(s,"count",(e="default")=>{switch(p(s,x).has(e)){case!0:p(s,x).set(e,p(s,x).get(e)+1);break;case!1:p(s,x).set(e,0);break}s.log(`${e}: ${p(s,x).get(e)}`)}),m(s,"countReset",(e="default")=>{switch(p(s,x).has(e)){case!0:p(s,x).set(e,0),s.log(`${e}: ${p(s,x).get(e)}`);break;case!1:s.warn(`Counter "${e}" doesn\u2019t exist`);break}}),m(s,"debug",(...e)=>{p(s,b)<4||(e=e.map(t=>`\u{1F171}\uFE0F ${t}`),s.log(...e))}),m(s,"exception",(...e)=>s.error(...e)),m(s,"group",e=>p(s,M).unshift(e)),m(s,"groupEnd",()=>p(s,M).shift()),L(s,b,3),m(s,"log",(...e)=>{p(s,b)!==0&&(e=e.flatMap(t=>{switch(typeof t){case"object":return[JSON.stringify(t)];case"bigint":case"number":case"boolean":return[t.toString()];case"string":return t.split(/\r?\n/u);default:return[t]}}),p(s,M).forEach(t=>{e=e.map(a=>`  ${a}`),e.unshift(`\u25BC ${t}:`)}),e=["",...e],console.log(e.join(`
`)))}),m(s,"time",(e="default")=>p(s,N).set(e,Date.now())),m(s,"timeEnd",(e="default")=>p(s,N).delete(e)),m(s,"timeLog",(e="default")=>{let t=p(s,N).get(e);t?s.log(`${e}: ${Date.now()-t}ms`):s.warn(`Timer "${e}" doesn\u2019t exist`)});var w=s;var j,G,T=class T{static escape(e){let t={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};return e.replace(/[&<>"']/g,a=>t[a])}static get(e={},t="",a=void 0){Array.isArray(t)||(t=T.toPath(t));let n=t.reduce((i,o)=>Object(i)[o],e);return n===void 0?a:n}static merge(e,...t){var a,n;if(e==null)return e;for(let i of t)if(i!=null)for(let o of Object.keys(i)){let u=i[o],f=e[o];switch(!0){case(D(a=T,j,G).call(a,u)&&D(n=T,j,G).call(n,f)):e[o]=T.merge(f,u);break;case(u instanceof Map&&f instanceof Map):if(u.size>0)for(let[l,A]of u)f.set(l,A);break;case(u instanceof Set&&f instanceof Set):if(u.size>0)for(let l of u)f.add(l);break;case(u instanceof Map&&u.size===0&&f!==void 0):case(u instanceof Set&&u.size===0&&f!==void 0):break;case u!==void 0:e[o]=u;break}}return e}static omit(e={},t=[]){return Array.isArray(t)||(t=[t.toString()]),t.forEach(a=>T.unset(e,a)),e}static pick(e={},t=[]){Array.isArray(t)||(t=[t.toString()]);let a=Object.entries(e).filter(([n,i])=>t.includes(n));return Object.fromEntries(a)}static set(e,t,a){return Array.isArray(t)||(t=T.toPath(t)),t.slice(0,-1).reduce((n,i,o)=>Object(n[i])===n[i]?n[i]:n[i]=/^\d+$/.test(t[o+1])?[]:{},e)[t[t.length-1]]=a,e}static toPath(e){return e.replace(/\[(\d+)\]/g,".$1").split(".").filter(Boolean)}static unescape(e){let t={"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&#39;":"'"};return e.replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g,a=>t[a])}static unset(e={},t=""){return Array.isArray(t)||(t=T.toPath(t)),t.reduce((n,i,o)=>o===t.length-1?(delete n[i],!0):Object(n)[i],e)}};j=new WeakSet,G=function(e){if(e===null||typeof e!="object")return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},L(T,j);var C=T;var Q={100:"Continue",101:"Switching Protocols",102:"Processing",103:"Early Hints",200:"OK",201:"Created",202:"Accepted",203:"Non-Authoritative Information",204:"No Content",205:"Reset Content",206:"Partial Content",207:"Multi-Status",208:"Already Reported",226:"IM Used",300:"Multiple Choices",301:"Moved Permanently",302:"Found",304:"Not Modified",307:"Temporary Redirect",308:"Permanent Redirect",400:"Bad Request",401:"Unauthorized",402:"Payment Required",403:"Forbidden",404:"Not Found",405:"Method Not Allowed",406:"Not Acceptable",407:"Proxy Authentication Required",408:"Request Timeout",409:"Conflict",410:"Gone",411:"Length Required",412:"Precondition Failed",413:"Content Too Large",414:"URI Too Long",415:"Unsupported Media Type",416:"Range Not Satisfiable",417:"Expectation Failed",418:"I'm a teapot",421:"Misdirected Request",422:"Unprocessable Entity",423:"Locked",424:"Failed Dependency",425:"Too Early",426:"Upgrade Required",428:"Precondition Required",429:"Too Many Requests",431:"Request Header Fields Too Large",451:"Unavailable For Legal Reasons",500:"Internal Server Error",501:"Not Implemented",502:"Bad Gateway",503:"Service Unavailable",504:"Gateway Timeout",505:"HTTP Version Not Supported",506:"Variant Also Negotiates",507:"Insufficient Storage",508:"Loop Detected",510:"Not Extended",511:"Network Authentication Required"};function I(r={}){switch(k){case"Surge":r.policy&&C.set(r,"headers.X-Surge-Policy",r.policy),w.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!",`\u{1F55B} ${new Date().getTime()/1e3-$script.startTime} \u79D2`),$done(r);break;case"Loon":r.policy&&(r.node=r.policy),w.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!",`\u{1F55B} ${(new Date-$script.startTime)/1e3} \u79D2`),$done(r);break;case"Stash":r.policy&&C.set(r,"headers.X-Stash-Selected-Proxy",encodeURI(r.policy)),w.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!",`\u{1F55B} ${(new Date-$script.startTime)/1e3} \u79D2`),$done(r);break;case"Egern":w.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!"),$done(r);break;case"Shadowrocket":w.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!"),$done(r);break;case"Quantumult X":switch(r.policy&&C.set(r,"opts.policy",r.policy),r=C.pick(r,["status","url","headers","body","bodyBytes"]),typeof r.status){case"number":r.status=`HTTP/1.1 ${r.status} ${Q[r.status]}`;break;case"string":case"undefined":break;default:throw new TypeError(`${Function.name}: \u53C2\u6570\u7C7B\u578B\u9519\u8BEF, status \u5FC5\u987B\u4E3A\u6570\u5B57\u6216\u5B57\u7B26\u4E32`)}r.body instanceof ArrayBuffer?(r.bodyBytes=r.body,delete r.body):ArrayBuffer.isView(r.body)?(r.bodyBytes=r.body.buffer.slice(r.body.byteOffset,r.body.byteLength+r.body.byteOffset),delete r.body):r.body&&delete r.bodyBytes,w.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!"),$done(r);break;case"Worker":w.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!");break;case"Node.js":w.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!"),process.exit(1);break;default:w.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!");break}}var P,c=class c{static getItem(e,t=null){let a=t;switch(e.startsWith("@")){case!0:{let{key:n,path:i}=e.match(p(c,P))?.groups;e=n;let o=c.getItem(e,{});typeof o!="object"&&(o={}),a=C.get(o,i);try{a=JSON.parse(a)}catch{}break}default:switch(k){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":a=$persistentStore.read(e);break;case"Quantumult X":a=$prefs.valueForKey(e);break;case"Worker":c.data=c.data??{},a=c.data[e];break;case"Node.js":c.data=c.nodeBackend.load(c.dataFile),a=c.data?.[e];break;default:a=c.data?.[e]||null;break}try{a=JSON.parse(a)}catch{}break}return a??t}static setItem(e=new String,t=new String){let a=!1;switch(typeof t==="object"?t=JSON.stringify(t):t=String(t),e.startsWith("@")){case!0:{let{key:n,path:i}=e.match(p(c,P))?.groups;e=n;let o=c.getItem(e,{});typeof o!="object"&&(o={}),C.set(o,i,t),a=c.setItem(e,o);break}default:switch(k){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":a=$persistentStore.write(t,e);break;case"Quantumult X":a=$prefs.setValueForKey(t,e);break;case"Worker":c.data=c.data??{},c.data[e]=t,a=!0;break;case"Node.js":c.data=c.nodeBackend.load(c.dataFile),c.data[e]=t,c.nodeBackend.write(c.dataFile,c.data),a=!0;break;default:a=c.data?.[e]||null;break}break}return a}static removeItem(e){let t=!1;switch(e.startsWith("@")){case!0:{let{key:a,path:n}=e.match(p(c,P))?.groups;e=a;let i=c.getItem(e);typeof i!="object"&&(i={}),C.unset(i,n),t=c.setItem(e,i);break}default:switch(k){case"Surge":t=$persistentStore.write(null,e);break;case"Loon":case"Stash":case"Egern":case"Shadowrocket":t=!1;break;case"Quantumult X":t=$prefs.removeValueForKey(e);break;case"Worker":c.data=c.data??{},delete c.data[e],t=!0;break;case"Node.js":c.data=c.nodeBackend.load(c.dataFile),delete c.data[e],c.nodeBackend.write(c.dataFile,c.data),t=!0;break;default:t=!1;break}break}return t}static clear(){let e=!1;switch(k){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":e=!1;break;case"Quantumult X":e=$prefs.removeAllValues();break;case"Worker":c.data={},e=!0;break;case"Node.js":c.data=c.nodeBackend.load(c.dataFile),c.data={},c.nodeBackend.write(c.dataFile,c.data),e=!0;break;default:e=!1;break}return e}};P=new WeakMap,m(c,"data",null),m(c,"dataFile","box.dat"),m(c,"nodeBackend",null),L(c,P,/^@(?<key>[^.]+)(?:\.(?<path>.*))?$/);var R=c;var ae="23050476",re="Cainiao.Clean.OrangeMeta.v1",V="https://gw.alicdn.com/imgextra/i4/O1CN01qBWzQQ1uGAruk8xYt_!!6000000006009-2-tps-136-136.png",le="\b1000\u6210\u529F \0(\x000\0",de='{"adList":[],"pagingParam":{"hasNext":false},"retCode":"106","retMsg":"adslot disable"}',J={launch_splash:"nscnsplash.json",HomeBirdMarketing:"nscnhbm.json",accs:"nscnaccs.json"},ne={};for(let[r,e]of Object.entries(J))ne[e]=r;var pe={launch_splash:{RTB_timeout_in_millisecond:"0",ad_shake_range:"999",ad_slide_distance:"9999",block_ads_user_ids:"[]",block_splash_ads_by_call_app_values:"[]",dismiss_button_position:"2",dual_side_trigger_angle_threshold_x:"999",dual_side_trigger_angle_threshold_y:"999",dual_side_trigger_angle_threshold_z:"999",fullscreen_slide_horizontal_distance:"9999",fullscreen_slide_right_distance:"9999",fullscreen_slide_up_distance:"9999",ignores_axis_z:"true",is_4G_5G_download_video_enabled:"false",is_csj_sdk_enabled:"false",is_ylh_sdk_enabled:"false",little_handle:'{"enabled":false}',min_free_disk_space_ratio_download_video:"1",min_interval_between_two_shows:"999999999",min_interval_between_two_shows_by_request:"true",stealth_jump_monitor_enabled:"false",trigger_angle_threshold_x:"999",trigger_angle_threshold_y:"999",trigger_angle_threshold_z:"999"},HomeBirdMarketing:{double11HRG:'{"hasActivity":false}',useVolans:"false"},accs:{network_policy_max_expire_seconds:"1"}},_=new Set(["629","690","1140","1235","1471","1852","1856","1933","1938","2008","2069","2241","2288","2364","2461","2656","2660","2740","2741","2748","2787","2788","2794","2823","2832","2833"]),H=new Set(["10","52","177","205","328","366","469","481","498","615","618","894","899","958","1018","1028","1137","1162","1273","1275","1308","1332","1354","1371","1372","1391","1431","1498","1555","1562","1788","1827","1893","2090","2114","2115","2117","2121","2125","2163","2166","2189","2190","2253","2260","2351","2373","2415","2466","2467","2468","2485","2491","2506","2575","2621","2714","2719","2721","2756",..._]),Z=new Set(["2419","2420","2428"]),ge='<style id="cn-clean-css">[class*="portal-ai-entry-container"],[class*="portal-marketing-tiles"],[class*="ai-send-float"],[class*="right-corner-tag-hot"]{display:none!important}</style>';function ie(r){let e=[];for(let d=0;d<r.length;d++){let h=r.charCodeAt(d);h<128?e.push(h):h<2048?e.push(h>>6|192,h&63|128):(h&64512)===55296&&d+1<r.length&&(r.charCodeAt(d+1)&64512)===56320?(h=65536+((h&1023)<<10)+(r.charCodeAt(++d)&1023),e.push(h>>18|240,h>>12&63|128,h>>6&63|128,h&63|128)):e.push(h>>12|224,h>>6&63|128,h&63|128)}let t=e.length*8;for(e.push(128);e.length%64!==56;)e.push(0);for(let d=0;d<4;d++)e.push(t>>>d*8&255);let a=Math.floor(t/4294967296);for(let d=0;d<4;d++)e.push(a>>>d*8&255);let n=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21],i=new Uint32Array(64);for(let d=0;d<64;d++)i[d]=Math.floor(Math.abs(Math.sin(d+1))*4294967296)>>>0;let o=1732584193,u=4023233417,f=2562383102,l=271733878,A=new Uint32Array(16);for(let d=0;d<e.length;d+=64){for(let y=0;y<16;y++){let v=d+y*4;A[y]=(e[v]|e[v+1]<<8|e[v+2]<<16|e[v+3]<<24)>>>0}let h=o,S=u,E=f,O=l;for(let y=0;y<64;y++){let v,U;y<16?(v=S&E|~S&O,U=y):y<32?(v=O&S|~O&E,U=(5*y+1)%16):y<48?(v=S^E^O,U=(3*y+5)%16):(v=E^(S|~O),U=7*y%16);let K=n[y>>4<<2|y&3],Y=h+v+i[y]+A[U]>>>0;h=O,O=E,E=S,S=S+(Y<<K|Y>>>32-K)>>>0}o=o+h>>>0,u=u+S>>>0,f=f+E>>>0,l=l+O>>>0}let $=d=>{let h="";for(let S=0;S<4;S++)h+=(d>>>S*8&255).toString(16).padStart(2,"0");return h};return $(o)+$(u)+$(f)+$(l)}function ee(r,e){if(!r||typeof r!="object")return"";let t=e.toLowerCase();for(let a of Object.keys(r))if(a.toLowerCase()===t)return String(r[a]||"");return""}function F(r,e){if(!r)return!1;if(typeof r=="string")return r.includes(e);if(r instanceof Uint8Array||ArrayBuffer.isView(r)){let t=new Uint8Array(r.buffer,r.byteOffset,r.byteLength),a=e.length;if(t.length<a)return!1;let n=new Array(a);for(let i=0;i<a;i++)n[i]=e.charCodeAt(i);e:for(let i=0;i<=t.length-a;i++)if(t[i]===n[0]){for(let o=1;o<a;o++)if(t[i+o]!==n[o])continue e;return!0}}return!1}function g(r,e,t,a){let n={"Content-Type":e,"Cache-Control":"no-store",...a||{}};k==="Quantumult X"?I({status:`HTTP/1.1 ${r} OK`,headers:n,body:t}):I({response:{status:r,headers:n,body:t}})}function oe(r,e,t,a){let n=pe[r];return n?JSON.stringify({appKey:ae,appVersion:"*",content:n,createTime:"1711418746773",id:ie(r),loadLevel:a||"HIGH",name:r,resourceId:e,type:"STANDARD",version:String(t||"2120261225120000000")}):null}function he(r){if(!r||typeof r!="object"||String(r.appKey||"")!==ae||!Array.isArray(r.mergedNamespaces))return null;let e={},t=!1;for(let a of r.mergedNamespaces){if(!a||!J[a.name])continue;let n=J[a.name];a.loadLevel="HIGH",a.highLazy=0;let i=a.loadLevel,o=String(a.version||"2120261225120000000"),u=oe(a.name,n,o,i);if(u){let f=ie(u);if(a.resourceId=n,a.md5=f,e[n]=[a.name,o,i],Array.isArray(a.candidates))for(let l of a.candidates)!l||typeof l!="object"||(l.resourceId=n,l.version=o,l.md5=f);t=!0}}return t?(R.setItem(re,e),JSON.stringify(r)):null}function ye(r){let e=r.match(/\/(nscn[a-z]+\.json)(?:\?|$)/i);if(!e||!e[1])return!1;let t=e[1].toLowerCase(),a=R.getItem(re,null),n=ne[t]||"",i="2120261225120000000",o="HIGH";if(a&&typeof a=="object"&&Array.isArray(a[t])&&(n=a[t][0]||n,i=a[t][1]||i,o=a[t][2]||o),!n)return!1;let u=oe(n,t,i,o);return u?(g(200,"application/json; charset=utf-8",u),!0):!1}function be(r){if(/^https?:\/\/dorangesource\.alicdn\.com\/nscn[a-z]+\.json(\?|$)/i.test(r))return ye(r);if(/\/(?:gw|h5)\/mtop\.cainiao\.guoguo\.nbnetflow\.ads\.index(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.guoguo.nbnetflow.ads.index.cn","data":{"result":[]},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.adx\.flyad\.getad(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.adx.flyad.getad","data":{"result":{"flyAdList":[]}},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.pubaccount\.daily\.task\.activity\.task\.query(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.pubaccount.daily.task.activity.task.query","data":{},"ret":["NO_DATA::\u672A\u67E5\u5230\u76F8\u5173\u6570\u636E"],"v":"2.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.tdwxgateway\.common\.official\.follow\.guide(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.tdwxgateway.common.official.follow.guide.cn","data":{"subscribe":true,"visible":false},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.tdwxgateway\.feedback\.batch\.query\.info\.v2(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.tdwxgateway.feedback.batch.query.info.v2.cn","data":{},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.tdwxgateway\.notify\.recommend(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.tdwxgateway.notify.recommend.cn","data":{"result":[]},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.tdwxgateway\.longquan\.getresourcecontent(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.tdwxgateway.longquan.getresourcecontent.cn","data":{"result":{"contentList":[]}},"ret":["SUCCESS::\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.com\.cainiao\.longquan\.place\.getpageresourcecontent(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.com.cainiao.longquan.place.getpageresourcecontent","data":{"result":{"placeContentMap":{}}},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.tdbuyer\.query\.alipay\.notify\.msg\.template\.subscribe(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.tdbuyer.query.alipay.notify.msg.template.subscribe","data":{"showComponent":false,"templateIdList":[]},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.adkeyword\.get(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.adkeyword.get","data":{"result":{"adHotKeywords":[]}},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.tdbuyer\.agent\.activity\.title\.config(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.tdbuyer.agent.activity.title.config","data":{"data":[]},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.app\.home\.v90\.bottom\.area(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.app.home.v90.bottom.area","data":{"operation_bottom_list":[]},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.school\.homedelivery\.app\.home\.entry\.bubble(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.school.homedelivery.app.home.entry.bubble","data":{"data":[]},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.pickup\.business\.alipay\.user\.growth\.feeds\.query(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.pickup.business.alipay.user.growth.feeds.query.cn","data":{"data":{"feedsList":[],"hasNewFeeds":false,"hasNext":false}},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.pickup\.popup\.getnextpopupforalipay(?:\.cn)?\//i.test(r))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.pickup.popup.getnextpopupforalipay","data":{"data":{}},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0;if(/\/(?:gw|h5)\/mtop\.cnmd\.pickup\.ads\.(?:show\.queryadvertisement|reply\.replyexpose\.batch)\//i.test(r))return g(200,"application/json; charset=utf-8","{}"),!0;if(/\/(?:gw|h5)\/mtop\.cainiao\.guoguo\.tdwxgateway\.ads\.show(?:\.cn)?\//i.test(r)){let a=r.match(/(?:%22|")pit(?:%22|")(?:%3A|:)(?:%22|")(\d+)(?:%22|")/i);if(a&&_.has(a[1]))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.guoguo.tdwxgateway.ads.show.cn","data":{"result":[]},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0}if(/\/(?:gw|h5)\/mtop\.cainiao\.guoguo\.nbnetflow\.ads\.show(?:\.login)?(?:\.cn)?\//i.test(r)){let a=r.match(/(?:%22|")pit(?:%22|")(?:%3A|:)(?:%22|")(\d+)(?:%22|")/i);if(a&&H.has(a[1]))return g(200,"application/json; charset=utf-8",'{"api":"mtop.cainiao.guoguo.nbnetflow.ads.show","data":{"result":[]},"ret":["SUCCESS::\u8C03\u7528\u6210\u529F"],"v":"1.0"}'),!0}let e=r.match(/\/(?:gw|h5)\/(mtop\.cainiao\.app\.home\.tabbar\.marketing\.get(?:\.cn)?|mtop\.cainiao\.nbpushcenter\.package\.homepage\.pop(?:\.cn)?|mtop\.cnactivitycenter\.feedsactivity\.queryexpandprogress(?:\.cn)?|mtop\.cainiao\.tdbuyer\.user\.vip88\.guide\.material\.get(?:\.cn)?)\//i);if(e)return g(200,"application/json; charset=utf-8",JSON.stringify({api:e[1].toLowerCase(),data:{},ret:["SUCCESS::\u8C03\u7528\u6210\u529F"],v:"1.0"})),!0;let t=r.match(/\/(?:gw|h5)\/(mtop\.cainiao\.(?:guoguo\.(?:tdwxgateway\.)?ads\.(?:expose\.mreply|expose\.reply|click\.reply|close\.reply)|global\.cngcf\.ads\.expose\.mreply)(?:\.cn)?)\//i);return t?(g(200,"application/json; charset=utf-8",JSON.stringify({api:t[1].toLowerCase(),data:{result:!0},ret:["SUCCESS::\u8C03\u7528\u6210\u529F"],v:"1.0"})),!0):!1}function q(r){return!r||typeof r!="object"?"":r.pitId!==void 0&&r.pitId!==null&&String(r.pitId)!==""?String(r.pitId):typeof r.adUtArgs=="string"&&r.adUtArgs.includes("#")?r.adUtArgs.split("#")[0]:""}function W(r){if(!r||typeof r!="object")return!1;let e=String(r.pitTypeName||""),t=String(r.reportId||"");if(e==="bannerDTO"||/banner/i.test(e)||/^(?:guo_ld_banner|guo_home_banner|home_banner|banner)/i.test(t))return!0;let a=r.materialContentMapper;if(!a||typeof a!="object")return!1;if(a.bizType==="popup"||a.subBizType==="couponPopup"||a.subBizType==="venueMultiPool"||a.showType==="checkboxSelectAlert"||a.alertMode||a.activityId==="feedsRedPacketActivity"||a.bannerAdsLogo||a.bannerLink||a.bannerImage||a.dialogMainTitle||a.showInfo&&(a.showInfo.rewardFloat||a.showInfo.rewardBottomFloatBar||a.showInfo.homeTopFloat)||a.eventName==="guojiang")return!0;let n=`${a.title||""} ${a.subTitle||""} ${a.subtitle||""} ${a.text||""} ${a.desc||""} ${a.tip||""} ${a.bubbleText||""} ${a.toast||""}`;return!!(n.trim()&&/新人送裹酱|送裹酱|领取裹酱|领裹酱|裹酱待领取|\+\d+裹酱|今日过期|旧衣回收|去回收|保温杯待领取|取暖器待领取|你有一个包裹待领取|你有免费包裹待领取/.test(n))}function se(r){if(!Array.isArray(r))return null;let e=[],t=!1;for(let a of r){if(!a||typeof a!="object")continue;let n=a.materialContentMapper;n&&typeof n=="object"&&n.forbidSplashAdInfo&&typeof n.forbidSplashAdInfo=="object"?(n.forbidSplashAdInfo.forbid="true",e.push(a),t=!0):n&&typeof n=="object"&&n.adxContentTag==="invalid_preloaded_ads"&&e.push(a)}return t||e.push({id:"69791",pitId:"553",materialContentMapper:{forbidSplashAdInfo:{reason:null,forbid:"true",class:"com.cainiao.adx.api.domain.response.ForbidSplashAdInfo"}}}),e}function ce(r){let e=!1;for(let t of r){let a=t&&t.materialContentMapper;a&&typeof a=="object"&&a.tagName&&(a.tagName="",e=!0)}return e}function te(r,e){let t=String(r||"").split("#")[0];if(t==="2834"||t==="1334")return{value:e,changed:!1};if(t==="1781"&&Array.isArray(e))return{value:e,changed:ce(e)};if(H.has(t))return{value:[],changed:!0};if(t==="553"&&Array.isArray(e))return{value:se(e),changed:!0};if(t==="1789"&&Array.isArray(e)){let a=!1;for(let n of e)n&&n.materialContentMapper&&n.materialContentMapper.biddingSwitch!=="false"&&(n.materialContentMapper.biddingSwitch="false",a=!0);return{value:e,changed:a}}if(t==="1802"&&Array.isArray(e)){let a=!1;for(let n of e)n&&n.materialContentMapper&&n.materialContentMapper.isForbid!=="true"&&(n.materialContentMapper.isForbid="true",a=!0);return{value:e,changed:a}}if(t==="2643"&&Array.isArray(e)){let a=!1;for(let n of e)n&&n.materialContentMapper&&n.materialContentMapper.clientBiddingEnabled!=="false"&&(n.materialContentMapper.clientBiddingEnabled="false",a=!0);return{value:e,changed:a}}if(Array.isArray(e)&&e.length>0){let a=e.filter(n=>{let i=q(n);return!(i&&H.has(i)||W(n))});if(a.length!==e.length)return{value:a,changed:!0}}return{value:e,changed:!1}}function we(r){let e=r.data;if(!e||typeof e!="object")return!1;let t=!1;if(Array.isArray(e.result)){if(e.result.length===0)return!1;let a=q(e.result[0]);if(a==="553")return e.result=se(e.result),!0;let n=te(a,e.result);return n.changed&&(e.result=n.value,t=!0),t}for(let a of Object.keys(e)){let n=te(a,e[a]);n.changed&&(e[a]=n.value,t=!0)}return t}function Se(r){let e=r.data;if(!e||typeof e!="object"||!Array.isArray(e.result)||e.result.length===0)return!1;let t=q(e.result[0]);if(t==="2834")return!1;if(t==="1781")return ce(e.result);if(_.has(t))return e.result=[],!0;let a=e.result.filter(n=>{let i=q(n);return!(i&&_.has(i)||W(n))});return a.length!==e.result.length?(e.result=a,!0):!1}function Ae(r){let e=r.data;if(!e||typeof e!="object")return!1;let t=!1;if(Array.isArray(e.result)){let a=e.result.length;return e.result=e.result.filter(n=>{let i=q(n);return!(i&&Z.has(i)||W(n))}),e.result.length!==a}for(let a of Object.keys(e)){let n=String(a).split("#")[0];Z.has(n)&&(!Array.isArray(e[a])||e[a].length>0)&&(e[a]=[],t=!0)}return t}function ke(r){return!Array.isArray(r.ret)||!r.ret.some(e=>String(e).startsWith("SUCCESS"))?!1:r.data&&typeof r.data=="object"&&Object.keys(r.data).length>0?(r.data={},!0):!1}function xe(r){let e=r.data&&r.data.data;if(!e||!Array.isArray(e.componentList))return!1;let t=!1,a=[];for(let n of e.componentList){if(!n||typeof n!="object")continue;let i=String(n.componentCode||"");if(i==="alipayYzNotice"||i==="alipayYzBottomBanner"||i==="alipayYzBottomNoticeBoard"||i==="alipayYzUserGrowth"){t=!0;continue}i==="alipayYzSearchPkgBoxText"&&n.data&&Array.isArray(n.data.homePageSearchBoxText)&&n.data.homePageSearchBoxText.length>0&&(n.data.homePageSearchBoxText=[],t=!0),a.push(n)}return t&&(e.componentList=a),t}function Ce(r,e,t){if(!r||typeof r!="object")return!1;let a=String(e||"").trim().toLowerCase(),n=String(t||"").trim();if(!(a==="gjjf"||n==="\u88F9\u9171"||n==="\u88F9\u9171\u79EF\u5206"))return!1;let o=!1;for(let u of["imageUrl","icon","lottieUrl","apngUrl","dynamicIcon","gifUrl"])u in r&&(u==="imageUrl"||u==="icon"?r[u]!==V&&(r[u]=V,o=!0):r[u]&&(delete r[u],o=!0));return o}function ve(r){let e=r.data;if(!e||typeof e!="object")return!1;let t=!1;if(Array.isArray(e.data)){let n=e.data.length;return e.data=e.data.filter(i=>{if(!i||typeof i!="object")return!0;let o=String(i.key||""),u=String(i.config&&i.config.type||"");if(o==="todo"||o==="newcomer"||/banner|new_user_award|marketing/i.test(o)||/banner|new_user_award|marketing/i.test(u))return!1;if((o==="header"||u==="search_2025")&&i.data&&typeof i.data=="object"){let f=i.data.search&&i.data.search.data&&i.data.search.data.data;if(f&&Array.isArray(f.items)&&f.items.length>0){let l=f.items.find(A=>A&&A.materialContentMapper&&String(A.materialContentMapper.promotionHintText||"").includes("\u8BF7\u8F93\u5165\u8981\u67E5\u8BE2\u7684\u8FD0\u5355\u53F7"))||f.items[0];l&&l.materialContentMapper&&(l.materialContentMapper.promotionHintText="\u8BF7\u8F93\u5165\u8981\u67E5\u8BE2\u7684\u8FD0\u5355\u53F7",l.materialContentMapper.hintText="\u8BF7\u8F93\u5165\u8981\u67E5\u8BE2\u7684\u8FD0\u5355\u53F7"),f.items=l?[l]:[],t=!0}}if((o==="app"||u==="icons_2025")&&i.data&&typeof i.data=="object"){let f=i.data.bubble&&i.data.bubble.data&&i.data.bubble.data.data;f&&Array.isArray(f.items)&&f.items.length>0&&(f.items=[],t=!0);let l=i.data.icon&&i.data.icon.data&&i.data.icon.data.data;if(l&&Array.isArray(l.items))for(let A of l.items){let $=A&&A.materialContentMapper;$&&Ce($,$.key,$.title)&&(t=!0)}}return!0}),e.data.length!==n&&(t=!0),t}let a=e.data;if(!a||typeof a!="object")return!1;if(a.data&&typeof a.data=="object"){if(a.data.mainSearch&&a.data.mainSearch.bizData&&Array.isArray(a.data.mainSearch.bizData.searchContents)&&a.data.mainSearch.bizData.searchContents.length>0&&(a.data.mainSearch.bizData.searchContents=[],t=!0),Array.isArray(a.data.operationList)){let n=a.data.operationList.length;a.data.operationList=a.data.operationList.filter(i=>{if(!i||typeof i!="object"||String(i.type||"")!=="kingkong")return!1;if(i.bizData&&Array.isArray(i.bizData.items))for(let u of i.bizData.items)!u||typeof u!="object"||("bubbleText"in u&&(delete u.bubbleText,t=!0),"bubbleAdUtArgs"in u&&(delete u.bubbleAdUtArgs,t=!0));return!0}),a.data.operationList.length!==n&&(t=!0)}for(let n of["banner","banners","bannerList","adBanner","homeBanner","todo","newcomer"])n in a.data&&(delete a.data[n],t=!0)}if(a.modalList&&a.modalList.data&&a.modalList.data.data&&Array.isArray(a.modalList.data.data.items)&&a.modalList.data.data.items.length>0&&(a.modalList.data.data.items=[],t=!0),a.header&&a.order){for(let n of["activity","banner"])n in a&&(delete a[n],t=!0);if(a.wallet&&a.wallet.data&&a.wallet.data.data&&typeof a.wallet.data.data=="object"&&"green"in a.wallet.data.data&&(delete a.wallet.data.data.green,t=!0),a.vip&&a.vip.data&&a.vip.data.data&&typeof a.vip.data.data=="object"){let n=a.vip.data.data;Array.isArray(n.cardShowItems)&&n.cardShowItems.length>0&&(n.cardShowItems=[],t=!0),Array.isArray(n.memberGrowthValueBubbles)&&n.memberGrowthValueBubbles.length>0&&(n.memberGrowthValueBubbles=[],t=!0)}}return t}function Te(r){let e=r.data&&r.data.components;if(!Array.isArray(e))return!1;let t=!1;for(let a of e)if(!(!a||typeof a!="object"))if(a.key==="topBanner"||a.key==="middleBanner"||a.key==="pit"){if(a.visible!=="hidden"&&(a.visible="hidden",t=!0),a.key==="pit"&&a.config&&typeof a.config=="object")for(let n of Object.keys(a.config))a.config[n]&&typeof a.config[n]=="object"&&a.config[n].visible!=="hidden"&&(a.config[n].visible="hidden",t=!0)}else a.key==="serviceItem"&&a.config&&typeof a.config=="object"?a.config.exaltedCornerTag!=="hide"&&(a.config.exaltedCornerTag="hide",t=!0):a.key==="estimateBar"&&a.config&&typeof a.config=="object"?"strategy"in a.config&&(delete a.config.strategy,t=!0):a.key==="discount"&&a.config&&typeof a.config=="object"&&a.config.newbieDiscount!==!1&&(a.config.newbieDiscount=!1,t=!0);return t}function $e(r){let e=r.data;if(!e||typeof e!="object")return!1;let t=!1;return Array.isArray(e.middleBannerTextList)&&e.middleBannerTextList.length>0&&(e.middleBannerTextList=[],t=!0),e.middleBannerContentType&&(e.middleBannerContentType="",t=!0),e.couponTipText&&(e.couponTipText="",t=!0),t}function Le(r){let e=r.data&&r.data.result;if(!Array.isArray(e))return!1;let t=!1;for(let a of e){if(!a||typeof a!="object")continue;let n=a.subSendServiceMap;if(!(!n||typeof n!="object"))for(let i of Object.keys(n)){let o=n[i];if(Array.isArray(o))for(let u of o)u&&typeof u=="object"&&u.tag&&(u.tag="",t=!0)}}return t}function Oe(r){let e=r.data;return!e||typeof e!="object"?!1:Array.isArray(e.data)&&e.data.length>0?(e.data=[],!0):!1}function Ie(r){let e=r.data&&r.data.uiProtocolData;if(!e||typeof e!="object")return!1;let t=!1;if(Array.isArray(e.body)){for(let a of e.body)if(!(!a||!Array.isArray(a.group)))for(let n of a.group){if(!n||typeof n!="object"||!n.data||typeof n.data!="object")continue;let i=n.data.labelText;if(i&&typeof i=="object"){let o=JSON.stringify(i);(o.includes("\u65E7\u7269\u56DE\u6536")||o.includes("\u65E7\u8863\u56DE\u6536")||o.includes("cainiao-huishou"))&&(delete n.data.labelText,t=!0)}}}return t}function Ee(r,e){if(/^https?:\/\/page\.cainiao\.com\/mcn\/union-post(\/index\.html)?(\?|#|$)/i.test(r))return e.includes("</head>")&&!e.includes('id="cn-clean-css"')?e.replace("</head>",`${ge}</head>`):null;let t;try{t=JSON.parse(e)}catch{return null}return!t||typeof t!="object"?null:/^https?:\/\/dorangesource\.alicdn\.com\/im[a-z0-9]+\.json(\?|$)/i.test(r)?he(t):/\/(?:gw|h5)\/mtop\.cainiao\.guoguo\.nbnetflow\.ads\.(mshow|show(\.login)?|batch\.show(\.v2)?)(\.cn)?\//i.test(r)?we(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/mtop\.cainiao\.guoguo\.tdwxgateway\.ads\.show(\.cn)?\//i.test(r)?Se(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/mtop\.cainiao\.global\.cngcf\.nbnetflow\.(?:customer\.)?ads\.m?show(\.cn)?\//i.test(r)?Ae(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/mtop\.cainiao\.global\.cngcf\.(?:poplayer\.pull|ad\.render)(\.cn)?\//i.test(r)?ke(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/mtop\.cainiao\.pickup\.alipay\.yz(?:\.tabthree)?\.resource\.home\.(?:header|footer)(\.cn)?\//i.test(r)?xe(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/(?:mtop\.cainiao\.app\.e2e\.engine\.page\.fetch|mtop\.cainiao\.bff\.engine\.home\.main)(\.cn)?\//i.test(r)?ve(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/mtop\.cainiao\.tdbuyer\.cvr\.user\.strategy(\.cn)?\//i.test(r)?Te(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/mtop\.cainiao\.tdservicedisplay\.service\.list\.discount(\.cn)?\//i.test(r)?$e(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/mtop\.cainiao\.tdbuyer\.cusmer\.group\.international\.get\.global(\.cn)?\//i.test(r)?Le(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/mtop\.cainiao\.school\.homedelivery\.app\.home\.entry\.bubble(\.cn)?\//i.test(r)?Oe(t)?JSON.stringify(t):null:/\/(?:gw|h5)\/mtop\.cainiao\.lde\.detail\.ordercode\.mailno\.rescode\.get(\.cn)?\//i.test(r)&&Ie(t)?JSON.stringify(t):null}(function(){try{let e=typeof $request<"u"&&$request.url?$request.url:"";if(!e){I({});return}if(typeof $response>"u"){be(e)||I({});return}let t=typeof $response<"u"?$response.body:null;if(!t||typeof t!="string"){I({});return}let a=Ee(e,t);I(a!==null?{body:a}:{})}catch(e){w.error(e),I({})}})();})();
}

function youku() {
// 杏九 · https://github.com/xingjiu29/Youku/blob/95b71c702b9e36e782779391abee942419f2da85/Youku.js
(()=>{var Ae=Object.defineProperty;var ie=r=>{throw TypeError(r)};var we=(r,e,t)=>e in r?Ae(r,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):r[e]=t;var A=(r,e,t)=>we(r,typeof e!="symbol"?e+"":e,t),q=(r,e,t)=>e.has(r)||ie("Cannot "+t);var g=(r,e,t)=>(q(r,e,"read from private field"),t?t.call(r):e.get(r)),E=(r,e,t)=>e.has(r)?ie("Cannot add the same private member more than once"):e instanceof WeakSet?e.add(r):e.set(r,t),j=(r,e,t,a)=>(q(r,e,"write to private field"),a?a.call(r,t):e.set(r,t),t),T=(r,e,t)=>(q(r,e,"access private method"),t);var C=(function(){switch(!0){case(typeof $task<"u"||typeof $prefs<"u"):return"Quantumult X";case typeof $loon<"u":return"Loon";case typeof $rocket<"u":return"Shadowrocket";case typeof Egern<"u":return"Egern";case!!(typeof $environment<"u"&&$environment?.["surge-version"]):return"Surge";case!!(typeof $environment<"u"&&$environment?.["stash-version"]):return"Stash";case typeof Cloudflare<"u":return"Worker";case!!(typeof process<"u"&&process?.versions?.node):return"Node.js";default:return}})();var N,M,W,v,u=class u{static error(...e){if(!(g(u,v)<1)){switch(C){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":case"Quantumult X":default:e=e.map(t=>`\u274C ${t}`);break;case"Worker":case"Node.js":e=e.map(t=>`\u274C ${t?.stack??t}`);break}u.log(...e)}}static info(...e){g(u,v)<3||(e=e.map(t=>`\u2139\uFE0F ${t}`),u.log(...e))}static get logLevel(){switch(g(u,v)){case 0:return"OFF";case 1:return"ERROR";case 2:return"WARN";case 3:default:return"INFO";case 4:return"DEBUG";case 5:return"ALL"}}static set logLevel(e){switch(typeof e){case"string":e=e.toLowerCase();break;case"number":break;default:e="warn";break}switch(e){case 0:case"off":j(u,v,0);break;case 1:case"error":j(u,v,1);break;case 2:case"warn":case"warning":default:j(u,v,2);break;case 3:case"info":j(u,v,3);break;case 4:case"debug":j(u,v,4);break;case 5:case"all":j(u,v,5);break}}static warn(...e){g(u,v)<2||(e=e.map(t=>`\u26A0\uFE0F ${t}`),u.log(...e))}};N=new WeakMap,M=new WeakMap,W=new WeakMap,v=new WeakMap,E(u,N,new Map([])),E(u,M,[]),E(u,W,new Map([])),A(u,"clear",()=>{}),A(u,"count",(e="default")=>{switch(g(u,N).has(e)){case!0:g(u,N).set(e,g(u,N).get(e)+1);break;case!1:g(u,N).set(e,0);break}u.log(`${e}: ${g(u,N).get(e)}`)}),A(u,"countReset",(e="default")=>{switch(g(u,N).has(e)){case!0:g(u,N).set(e,0),u.log(`${e}: ${g(u,N).get(e)}`);break;case!1:u.warn(`Counter "${e}" doesn\u2019t exist`);break}}),A(u,"debug",(...e)=>{g(u,v)<4||(e=e.map(t=>`\u{1F171}\uFE0F ${t}`),u.log(...e))}),A(u,"exception",(...e)=>u.error(...e)),A(u,"group",e=>g(u,M).unshift(e)),A(u,"groupEnd",()=>g(u,M).shift()),E(u,v,3),A(u,"log",(...e)=>{g(u,v)!==0&&(e=e.flatMap(t=>{switch(typeof t){case"object":return[JSON.stringify(t)];case"bigint":case"number":case"boolean":return[t.toString()];case"string":return t.split(/\r?\n/u);default:return[t]}}),g(u,M).forEach(t=>{e=e.map(a=>`  ${a}`),e.unshift(`\u25BC ${t}:`)}),e=["",...e],console.log(e.join(`
`)))}),A(u,"time",(e="default")=>g(u,W).set(e,Date.now())),A(u,"timeEnd",(e="default")=>g(u,W).delete(e)),A(u,"timeLog",(e="default")=>{let t=g(u,W).get(e);t?u.log(`${e}: ${Date.now()-t}ms`):u.warn(`Timer "${e}" doesn\u2019t exist`)});var _=u;var F,z,L=class L{static escape(e){let t={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};return e.replace(/[&<>"']/g,a=>t[a])}static get(e={},t="",a=void 0){Array.isArray(t)||(t=L.toPath(t));let n=t.reduce((o,s)=>Object(o)[s],e);return n===void 0?a:n}static merge(e,...t){var a,n;if(e==null)return e;for(let o of t)if(o!=null)for(let s of Object.keys(o)){let i=o[s],c=e[s];switch(!0){case(T(a=L,F,z).call(a,i)&&T(n=L,F,z).call(n,c)):e[s]=L.merge(c,i);break;case(i instanceof Map&&c instanceof Map):if(i.size>0)for(let[l,y]of i)c.set(l,y);break;case(i instanceof Set&&c instanceof Set):if(i.size>0)for(let l of i)c.add(l);break;case(i instanceof Map&&i.size===0&&c!==void 0):case(i instanceof Set&&i.size===0&&c!==void 0):break;case i!==void 0:e[s]=i;break}}return e}static omit(e={},t=[]){return Array.isArray(t)||(t=[t.toString()]),t.forEach(a=>L.unset(e,a)),e}static pick(e={},t=[]){Array.isArray(t)||(t=[t.toString()]);let a=Object.entries(e).filter(([n,o])=>t.includes(n));return Object.fromEntries(a)}static set(e,t,a){return Array.isArray(t)||(t=L.toPath(t)),t.slice(0,-1).reduce((n,o,s)=>Object(n[o])===n[o]?n[o]:n[o]=/^\d+$/.test(t[s+1])?[]:{},e)[t[t.length-1]]=a,e}static toPath(e){return e.replace(/\[(\d+)\]/g,".$1").split(".").filter(Boolean)}static unescape(e){let t={"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&#39;":"'"};return e.replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g,a=>t[a])}static unset(e={},t=""){return Array.isArray(t)||(t=L.toPath(t)),t.reduce((n,o,s)=>s===t.length-1?(delete n[o],!0):Object(n)[o],e)}};F=new WeakSet,z=function(e){if(e===null||typeof e!="object")return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},E(L,F);var w=L;var se={100:"Continue",101:"Switching Protocols",102:"Processing",103:"Early Hints",200:"OK",201:"Created",202:"Accepted",203:"Non-Authoritative Information",204:"No Content",205:"Reset Content",206:"Partial Content",207:"Multi-Status",208:"Already Reported",226:"IM Used",300:"Multiple Choices",301:"Moved Permanently",302:"Found",304:"Not Modified",307:"Temporary Redirect",308:"Permanent Redirect",400:"Bad Request",401:"Unauthorized",402:"Payment Required",403:"Forbidden",404:"Not Found",405:"Method Not Allowed",406:"Not Acceptable",407:"Proxy Authentication Required",408:"Request Timeout",409:"Conflict",410:"Gone",411:"Length Required",412:"Precondition Failed",413:"Content Too Large",414:"URI Too Long",415:"Unsupported Media Type",416:"Range Not Satisfiable",417:"Expectation Failed",418:"I'm a teapot",421:"Misdirected Request",422:"Unprocessable Entity",423:"Locked",424:"Failed Dependency",425:"Too Early",426:"Upgrade Required",428:"Precondition Required",429:"Too Many Requests",431:"Request Header Fields Too Large",451:"Unavailable For Legal Reasons",500:"Internal Server Error",501:"Not Implemented",502:"Bad Gateway",503:"Service Unavailable",504:"Gateway Timeout",505:"HTTP Version Not Supported",506:"Variant Also Negotiates",507:"Insufficient Storage",508:"Loop Detected",510:"Not Extended",511:"Network Authentication Required"};function $(r={}){switch(C){case"Surge":r.policy&&w.set(r,"headers.X-Surge-Policy",r.policy),_.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!",`\u{1F55B} ${new Date().getTime()/1e3-$script.startTime} \u79D2`),$done(r);break;case"Loon":r.policy&&(r.node=r.policy),_.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!",`\u{1F55B} ${(new Date-$script.startTime)/1e3} \u79D2`),$done(r);break;case"Stash":r.policy&&w.set(r,"headers.X-Stash-Selected-Proxy",encodeURI(r.policy)),_.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!",`\u{1F55B} ${(new Date-$script.startTime)/1e3} \u79D2`),$done(r);break;case"Egern":_.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!"),$done(r);break;case"Shadowrocket":_.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!"),$done(r);break;case"Quantumult X":switch(r.policy&&w.set(r,"opts.policy",r.policy),r=w.pick(r,["status","url","headers","body","bodyBytes"]),typeof r.status){case"number":r.status=`HTTP/1.1 ${r.status} ${se[r.status]}`;break;case"string":case"undefined":break;default:throw new TypeError(`${Function.name}: \u53C2\u6570\u7C7B\u578B\u9519\u8BEF, status \u5FC5\u987B\u4E3A\u6570\u5B57\u6216\u5B57\u7B26\u4E32`)}r.body instanceof ArrayBuffer?(r.bodyBytes=r.body,delete r.body):ArrayBuffer.isView(r.body)?(r.bodyBytes=r.body.buffer.slice(r.body.byteOffset,r.body.byteLength+r.body.byteOffset),delete r.body):r.body&&delete r.bodyBytes,_.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!"),$done(r);break;case"Worker":_.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!");break;case"Node.js":_.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!"),process.exit(1);break;default:_.log("\u{1F6A9} \u6267\u884C\u7ED3\u675F!");break}}var U,d=class d{static getItem(e,t=null){let a=t;switch(e.startsWith("@")){case!0:{let{key:n,path:o}=e.match(g(d,U))?.groups;e=n;let s=d.getItem(e,{});typeof s!="object"&&(s={}),a=w.get(s,o);try{a=JSON.parse(a)}catch{}break}default:switch(C){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":a=$persistentStore.read(e);break;case"Quantumult X":a=$prefs.valueForKey(e);break;case"Worker":d.data=d.data??{},a=d.data[e];break;case"Node.js":d.data=d.nodeBackend.load(d.dataFile),a=d.data?.[e];break;default:a=d.data?.[e]||null;break}try{a=JSON.parse(a)}catch{}break}return a??t}static setItem(e=new String,t=new String){let a=!1;switch(typeof t==="object"?t=JSON.stringify(t):t=String(t),e.startsWith("@")){case!0:{let{key:n,path:o}=e.match(g(d,U))?.groups;e=n;let s=d.getItem(e,{});typeof s!="object"&&(s={}),w.set(s,o,t),a=d.setItem(e,s);break}default:switch(C){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":a=$persistentStore.write(t,e);break;case"Quantumult X":a=$prefs.setValueForKey(t,e);break;case"Worker":d.data=d.data??{},d.data[e]=t,a=!0;break;case"Node.js":d.data=d.nodeBackend.load(d.dataFile),d.data[e]=t,d.nodeBackend.write(d.dataFile,d.data),a=!0;break;default:a=d.data?.[e]||null;break}break}return a}static removeItem(e){let t=!1;switch(e.startsWith("@")){case!0:{let{key:a,path:n}=e.match(g(d,U))?.groups;e=a;let o=d.getItem(e);typeof o!="object"&&(o={}),w.unset(o,n),t=d.setItem(e,o);break}default:switch(C){case"Surge":t=$persistentStore.write(null,e);break;case"Loon":case"Stash":case"Egern":case"Shadowrocket":t=!1;break;case"Quantumult X":t=$prefs.removeValueForKey(e);break;case"Worker":d.data=d.data??{},delete d.data[e],t=!0;break;case"Node.js":d.data=d.nodeBackend.load(d.dataFile),delete d.data[e],d.nodeBackend.write(d.dataFile,d.data),t=!0;break;default:t=!1;break}break}return t}static clear(){let e=!1;switch(C){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":e=!1;break;case"Quantumult X":e=$prefs.removeAllValues();break;case"Worker":d.data={},e=!0;break;case"Node.js":d.data=d.nodeBackend.load(d.dataFile),d.data={},d.nodeBackend.write(d.dataFile,d.data),e=!0;break;default:e=!1;break}return e}};U=new WeakMap,A(d,"data",null),A(d,"dataFile","box.dat"),A(d,"nodeBackend",null),E(d,U,/^@(?<key>[^.]+)(?:\.(?<path>.*))?$/);var I=d;var S,J,ce,ue,X,Q,O=class O{static parse(e){let t={};switch(typeof e){case"string":{let a=e.replace(/^\?/,"");if(!a)break;let n=Object.fromEntries(a.split("&").filter(Boolean).map(o=>{var l,y;let[s="",i=""]=o.split("=",2);return[T(l=O,S,Q).call(l,s).replace(/\[([^\[\]]+)\]/g,".$1"),T(y=O,S,Q).call(y,i).replace(/\"/g,"")]}));Object.keys(n).forEach(o=>w.set(t,o,n[o]));break}case"object":{if(e!==null){let a={};Object.keys(e).forEach(n=>w.set(a,n,e[n])),t=a}break}case"undefined":t={};break}return t}static stringify(e={}){if(!e||typeof e!="object")return"";let t=[];return Object.keys(e).forEach(a=>{var n;return T(n=O,S,J).call(n,e,a,t)}),t.length===0?"":t.map(([a,n])=>{var o,s,i;return`${T(s=O,S,X).call(s,T(o=O,S,ce).call(o,a))}=${T(i=O,S,X).call(i,n)}`}).join("&")}};S=new WeakSet,J=function(e,t,a){var o;let n=w.get(e,t);if(n!==void 0){if(n===null){a.push([t,""]);return}if(Array.isArray(n)){n.forEach((s,i)=>{var c;s!==void 0&&T(c=O,S,J).call(c,e,`${t}[${i}]`,a)});return}if(T(o=O,S,ue).call(o,n)){Object.keys(n).forEach(s=>{var i;return T(i=O,S,J).call(i,e,`${t}.${s}`,a)});return}a.push([t,String(n)])}},ce=function(e){let[t,...a]=w.toPath(e);return a.reduce((n,o)=>/^\d+$/.test(o)?`${n}[${o}]`:`${n}.${o}`,t)},ue=function(e){if(e===null||typeof e!="object"||Array.isArray(e))return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},X=function(e){return encodeURIComponent(e)},Q=function(e){return decodeURIComponent(e.replace(/\+/g," "))},E(O,S);var V=O;var K="Youku.Clean.Settings.v3",Z="Youku.Clean.LastArg.v3",pe="Youku.Clean.OrangeMeta.v2",ye="https://activity.youku.com/youku-clean-settings",de=`${ye}?unic_co=h5&shouldHideNavigationBar=1&hideNavigatorBar=true&hideTitleBar=true`,re="23569910",he=[{name:"\u5E95\u680F",items:[{k:"tabShortDrama",t:"\u5E95\u680F\u300C\u77ED\u5267\u300DTab",d:"\u9690\u85CF\u5E95\u90E8\u5BFC\u822A\u680F\u4E2D\u7684\u77ED\u5267\u6807\u7B7E",def:!0},{k:"tabVip",t:"\u5E95\u680F\u300C\u4F1A\u5458\u300DTab",d:"\u9690\u85CF\u5E95\u90E8\u5BFC\u822A\u680F\u4E2D\u7684\u4F1A\u5458\u6807\u7B7E",def:!0},{k:"tabFindMovie",t:"\u5E95\u680F\u300C\u6DD8\u597D\u7247\u300DTab",d:"\u9690\u85CF\u5E95\u90E8\u5BFC\u822A\u680F\u4E2D\u7684\u6DD8\u597D\u7247\u6807\u7B7E",def:!0}]},{name:"\u9996\u9875",items:[{k:"homeDramaPromo",t:"\u65B0\u5267\u5F00\u64AD\u63A8\u8350\u5361",d:"\u6C38\u4E45\u9690\u85CF\u8F6E\u64AD\u4E0B\u65B9\u300C\u5148\u543B\u540E\u7231\u300D\u7B49\u65B0\u5267\u5F00\u64AD\u53CC\u5217\u63A8\u5E7F\u6A21\u5757",def:!0},{k:"homeStudyIcon",t:"\u9876\u680F\u300C\u5B66\u4E60\u65F6\u523B\u300D\u56FE\u6807",d:"\u9690\u85CF\u9996\u9875\u641C\u7D22\u680F\u53F3\u4FA7\u5B66\u4E60\u65F6\u523B\u8FD0\u8425\u56FE\u6807",def:!0},{k:"homeFloatBall",t:"\u9996\u9875\u6D3B\u52A8\u60AC\u6D6E\u7403",d:"\u9690\u85CF\u9996\u9875\u8FB9\u7F18\u6D6E\u52A8\u6D3B\u52A8\u5165\u53E3\u7403",def:!0},{k:"homePromo",t:"\u300C\u8001\u670B\u53CB\u9650\u65F6\u7279\u60E0\u300D\u6A2A\u5E45",d:"\u9690\u85CF\u9996\u9875\u9876\u90E8\u4F1A\u5458\u7279\u60E0\u6A2A\u5E45\u5361\u7247",def:!0}]},{name:"\u9996\u9875\u9876\u680F\u9891\u9053",items:[{k:"chTv",t:"\u300C\u5267\u96C6\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u5267\u96C6\u9891\u9053",def:!0},{k:"chMovie",t:"\u300C\u7535\u5F71\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u7535\u5F71\u9891\u9053",def:!0},{k:"chComic",t:"\u300C\u52A8\u6F2B\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u52A8\u6F2B\u9891\u9053",def:!0},{k:"chVariety",t:"\u300C\u7EFC\u827A\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u7EFC\u827A\u9891\u9053",def:!0},{k:"chChild",t:"\u300C\u5C11\u513F\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u5C11\u513F\u9891\u9053",def:!0},{k:"chDoc",t:"\u300C\u7EAA\u5F55\u7247\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u7EAA\u5F55\u7247\u9891\u9053",def:!0},{k:"chJuhaokan",t:"\u300C\u5267\u597D\u770B\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u5267\u597D\u770B\u9891\u9053",def:!0},{k:"chSports",t:"\u300C\u4F53\u80B2\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u4F53\u80B2\u9891\u9053",def:!0},{k:"chCulture",t:"\u300C\u4EBA\u6587\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u4EBA\u6587\u9891\u9053",def:!0},{k:"chAi",t:"\u300CAI\u4E13\u533A\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F AI\u4E13\u533A\u9891\u9053",def:!0},{k:"chLive",t:"\u300C\u76F4\u64AD\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u76F4\u64AD\u9891\u9053",def:!0},{k:"chEnt",t:"\u300C\u5A31\u4E50\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u5A31\u4E50\u9891\u9053",def:!0},{k:"chGame",t:"\u300C\u6E38\u620F\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u6E38\u620F\u9891\u9053",def:!0},{k:"chNews",t:"\u300C\u8D44\u8BAF\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u8D44\u8BAF\u9891\u9053",def:!0},{k:"chZhenxiang",t:"\u300C\u5E27\u4EAB\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u5E27\u4EAB\u9891\u9053",def:!0},{k:"chKnowledge",t:"\u300C\u65B0\u77E5\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u65B0\u77E5\u9891\u9053",def:!0},{k:"chLexue",t:"\u300C\u4E50\u5B66\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u4E50\u5B66\u9891\u9053",def:!0},{k:"chHealth",t:"\u300C\u5065\u5EB7\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u5065\u5EB7\u9891\u9053",def:!0},{k:"chAuto",t:"\u300C\u6C7D\u8F66\u300D\u9891\u9053",d:"\u9690\u85CF\u9996\u9875\u9876\u680F\u6C7D\u8F66\u9891\u9053",def:!0},{k:"chOther",t:"\u5176\u4ED6\u4E0E\u65B0\u589E\u9891\u9053\uFF08\u767D\u540D\u5355\u515C\u5E95\uFF09",d:"\u81EA\u52A8\u62E6\u622A\u4EE5\u540E\u65B0\u589E\u7684\u65B0\u5267/\u8FD0\u8425/\u672A\u77E5\u9891\u9053\uFF0C\u786E\u4FDD\u9876\u680F\u53EA\u663E\u793A\u653E\u884C\u7684\u9891\u9053",def:!0}]},{name:"\u9996\u9875\u4FA7\u8FB9\u680F",items:[{k:"sbCoin",t:"\u300C\u9177\u91D1\u5E01\u5151\u597D\u793C\u300D",d:"\u9690\u85CF\u9996\u9875\u5DE6\u4FA7\u8FB9\u680F\u9177\u91D1\u5E01\u7B7E\u5230\u4E0E\u4EFB\u52A1\u6A21\u5757",def:!0},{k:"sbBuy",t:"\u300C\u5468\u8FB9\u597D\u7269\u300D",d:"\u9690\u85CF\u9996\u9875\u5DE6\u4FA7\u8FB9\u680F\u4F18\u9177\u8D2D/\u5C0F\u5361/\u5468\u8FB9\u6A21\u5757",def:!0},{k:"sbGame",t:"\u300C\u5373\u70B9\u5373\u73A9\u300D",d:"\u9690\u85CF\u9996\u9875\u5DE6\u4FA7\u8FB9\u680F\u5C0F\u6E38\u620F\u4E0E\u62BD\u5956\u6A21\u5757",def:!0}]},{name:"\u641C\u7D22\u9875",items:[{k:"sPreset",t:"\u641C\u7D22\u6846\u9884\u8BBE\u70ED\u8BCD",d:"\u9690\u85CF\u9996\u9875\u4E0E\u641C\u7D22\u6846\u9ED8\u8BA4\u586B\u5145\u63A8\u8350\u8BCD",def:!0},{k:"sHomeAIIcon",t:"\u641C\u7D22\u4E3B\u9875\u5DE6\u4E0A\u89D2 AI \u56FE\u6807",d:"\u9690\u85CF\u641C\u7D22\u4E3B\u9875\u9876\u90E8\u5DE6\u4FA7 AI \u5165\u53E3\u56FE\u6807",def:!0},{k:"sHomeAIBubble",t:"\u300C\u6B22\u8FCE\u4F7F\u7528AI\u641C\u7D22\u300D\u5F15\u5BFC\u6C14\u6CE1",d:"\u9690\u85CF\u641C\u7D22\u4E3B\u9875 AI \u63D0\u793A\u6C14\u6CE1\u4E0E\u63D0\u95EE\u63A8\u8350\u8BCD",def:!0},{k:"sResultAI",t:"\u641C\u7D22\u7ED3\u679C\u300C\u95EEAI\u300D\u5165\u53E3",d:"\u9690\u85CF\u641C\u7D22\u7ED3\u679C\u9875\u53F3\u4E0A\u89D2\u95EEAI\u6309\u94AE",def:!0},{k:"sDiscover",t:"\u300C\u641C\u7D22\u53D1\u73B0\u300D",d:"\u9690\u85CF\u641C\u7D22\u4E3B\u9875\u641C\u7D22\u53D1\u73B0\u70ED\u8BCD\u533A",def:!0},{k:"sRankList",t:"\u300C\u699C\u5355\u300D",d:"\u9690\u85CF\u641C\u7D22\u4E3B\u9875\u70ED\u641C/\u7535\u89C6\u5267/\u52A8\u6F2B\u7B49\u699C\u5355\u533A",def:!0},{k:"sFilterMovie",t:"\u300C\u7B5B\u9009\u627E\u7247\u300D",d:"\u9690\u85CF\u641C\u7D22\u4E3B\u9875\u7B5B\u9009\u627E\u7247\u5165\u53E3\u5757",def:!0},{k:"sShortVideoTab",t:"\u641C\u7D22\u7ED3\u679C\u300C\u77ED\u89C6\u9891\u300DTab",d:"\u9690\u85CF\u641C\u7D22\u7ED3\u679C\u9876\u90E8\u77ED\u89C6\u9891\u5206\u7C7B\u6807\u7B7E",def:!0},{k:"sRelSearch",t:"\u641C\u7D22\u7ED3\u679C\u300C\u76F8\u5173\u641C\u7D22\u300D",d:"\u9690\u85CF\u641C\u7D22\u7ED3\u679C\u4FE1\u606F\u6D41\u4E2D\u7684\u76F8\u5173\u641C\u7D22\u8BCD\u5361",def:!0},{k:"sRelWorks",t:"\u641C\u7D22\u7ED3\u679C\u300C\u76F8\u5173\u4F5C\u54C1\u300D",d:"\u9690\u85CF\u641C\u7D22\u7ED3\u679C\u4E2D\u7684\u76F8\u5173\u4F5C\u54C1\u63A8\u8350\u5757\uFF08\u9ED8\u8BA4\u4FDD\u7559\uFF09",def:!1},{k:"sRelShortVideo",t:"\u641C\u7D22\u7ED3\u679C\u300C\u77ED\u89C6\u9891\u300D",d:"\u9690\u85CF\u641C\u7D22\u7ED3\u679C\u4E2D\u7684\u76F8\u5173\u77ED\u89C6\u9891\u4E0E\u5E95\u90E8\u77ED\u89C6\u9891\u5757",def:!0},{k:"sMoreWorks",t:"\u641C\u7D22\u7ED3\u679C\u300C\u66F4\u591A\u5F71\u89C6\u4F5C\u54C1\u300D",d:"\u9690\u85CF\u641C\u7D22\u7ED3\u679C\u5E95\u90E8\u66F4\u591A\u5F71\u89C6\u4F5C\u54C1\u63A8\u8350\u6D41",def:!0}]},{name:"\u6211\u7684\u9875",items:[{k:"mineHot",t:"\u300C\u7545\u4EAB\u70ED\u64AD\u597D\u5185\u5BB9\u300D",d:"\u9690\u85CF\u6211\u7684\u9875\u70ED\u64AD\u5267\u96C6\u6A2A\u6ED1\u5361\u7247",def:!0},{k:"minePromo",t:"\u300C\u4F1A\u5458\u7279\u60E0\u300D\u6A2A\u6761",d:"\u9690\u85CF\u6211\u7684\u9875\u4F1A\u5458\u7279\u60E0\u4E0E\u73B0\u91D1\u7EA2\u5305\u5F15\u5BFC\u6761",def:!0},{k:"mineVipBenefit",t:"\u300C\u4F1A\u5458\u6743\u76CA\u300D",d:"\u9690\u85CF\u6211\u7684\u9875\u4E5D\u5BAB\u683C\u4E2D\u7684\u4F1A\u5458\u6743\u76CA\u5217",def:!0},{k:"mineActivity",t:"\u300C\u5174\u8DA3\u6D3B\u52A8\u300D",d:"\u9690\u85CF\u6211\u7684\u9875\u4E5D\u5BAB\u683C\u4E2D\u7684\u5174\u8DA3\u6D3B\u52A8\u5217",def:!0},{k:"mineWelfare",t:"\u300C\u798F\u5229\u4E2D\u5FC3\u300D",d:"\u9690\u85CF\u6211\u7684\u9875\u4E5D\u5BAB\u683C\u4E2D\u7684\u798F\u5229\u4E2D\u5FC3\u5217",def:!0},{k:"mineExclusiveRec",t:"\u300C\u4ECA\u65E5\u7ED9\u60A8\u7684\u4E13\u5C5E\u63A8\u8350\u300D",d:"\u9690\u85CF\u6211\u7684\u9875\u4ECA\u65E5\u4E13\u5C5E\u63A8\u8350\u5267\u96C6\u533A",def:!0},{k:"mineGuessLike",t:"\u300C\u731C\u4F60\u559C\u6B22\u300D",d:"\u9690\u85CF\u6211\u7684\u9875\u5E95\u90E8\u731C\u4F60\u559C\u6B22\u5206\u9875\u4FE1\u606F\u6D41",def:!0}]},{name:"\u4F1A\u5458\u9875",items:[{k:"vipCoin",t:"\u300C\u9177\u91D1\u5E01\u5151\u597D\u7269\u300D",d:"\u9690\u85CF\u4F1A\u5458\u9875\u4E2D\u7684\u9177\u91D1\u5E01\u5151\u597D\u7269\u4E0E\u4EFB\u52A1\u6A21\u5757",def:!0}]},{name:"\u64AD\u653E\u9875",items:[{k:"playFreeFlow",t:"\u64AD\u653E\u5668\u300C\u6211\u8981\u514D\u6D41\u91CF\u300D\u63D0\u793A",d:"\u9690\u85CF\u79FB\u52A8\u7F51\u7EDC\u64AD\u653E\u65F6\u7684\u514D\u6D41\u91CF\u63A8\u5E7F\u6761",def:!0},{k:"playVipBanner",t:"\u300C88VIP \u5F00\u901A\u6A2A\u5E45\u4E0E\u6309\u94AE\u300D",d:"\u9690\u85CF\u64AD\u653E\u5668\u4E0B\u65B9 88VIP \u5927\u9ED1\u5361\u53CA\u6298\u53E0\u5F00\u901A\u6309\u94AE",def:!0},{k:"playHighlightsTab",t:"\u64AD\u653E\u9875\u300C\u770B\u70B9\u300DTab",d:"\u9690\u85CF\u64AD\u653E\u9875\u9876\u90E8\u770B\u70B9\u6807\u7B7E",def:!0},{k:"playDirectCard",t:"\u64AD\u653E\u9875\u300C\u76F4\u901A\u5361\u300DTab",d:"\u9690\u85CF\u64AD\u653E\u9875\u9876\u90E8\u76F4\u901A\u5361\u6807\u7B7E",def:!0},{k:"playBookmark",t:"\u64AD\u653E\u9875\u300C\u62BD\u4E66\u7B7E\u300DTab",d:"\u9690\u85CF\u64AD\u653E\u9875\u9876\u90E8\u62BD\u4E66\u7B7E\u6807\u7B7E",def:!0},{k:"playRoleWall",t:"\u64AD\u653E\u9875\u300C\u89D2\u8272\u5899\u300DTab",d:"\u9690\u85CF\u64AD\u653E\u9875\u9876\u90E8\u89D2\u8272\u5899\u6807\u7B7E",def:!0},{k:"playCloudMerch",t:"\u64AD\u653E\u9875\u300C\u4E91\u5468\u8FB9\u300DTab",d:"\u9690\u85CF\u64AD\u653E\u9875\u9876\u90E8\u4E91\u5468\u8FB9\u6807\u7B7E",def:!0},{k:"playMatchGame",t:"\u64AD\u653E\u9875\u300C\u5BF9\u5BF9\u78B0\u300DTab",d:"\u9690\u85CF\u64AD\u653E\u9875\u9876\u90E8\u5BF9\u5BF9\u78B0\u6807\u7B7E",def:!0},{k:"playClub",t:"\u64AD\u653E\u9875\u300C\u5267\u4E50\u90E8\u300DTab",d:"\u9690\u85CF\u64AD\u653E\u9875\u9876\u90E8\u5267\u4E50\u90E8\u6807\u7B7E",def:!0},{k:"playStarCard",t:"\u64AD\u653E\u9875\u300C\u661F\u661F\u5361\u300DTab",d:"\u9690\u85CF\u64AD\u653E\u9875\u9876\u90E8\u661F\u661F\u5361\u6807\u7B7E",def:!0},{k:"playOtherTabs",t:"\u64AD\u653E\u9875\u5176\u4ED6\u8FD0\u8425\u6D3B\u52A8 Tab",d:"\u9690\u85CF\u5176\u4F59\u975E\u6838\u5FC3\u8DF3\u8F6C\u7C7B\u8FD0\u8425\u6D3B\u52A8\u6807\u7B7E",def:!0},{k:"playBehindScenes",t:"\u82B1\u7D6E\u4E0E\u7CBE\u5F69\u7247\u6BB5",d:"\u9690\u85CF\u9009\u96C6\u4E0B\u65B9\u82B1\u7D6E\u3001\u4E13\u8BBF\u4E0E\u7CBE\u5F69\u7247\u6BB5\u5361",def:!0},{k:"playExtraClips",t:"\u5468\u8FB9\u4E0E\u4E13\u9898\u89C6\u9891",d:"\u9690\u85CF\u9009\u96C6\u4E0B\u65B9\u884D\u751F\u5468\u8FB9\u4E0E\u4E13\u9898\u89C6\u9891\u5361",def:!0},{k:"playRank",t:"\u64AD\u653E\u9875\u699C\u5355",d:"\u9690\u85CF\u64AD\u653E\u9875\u4E0B\u65B9\u70ED\u5EA6\u4E0E\u5206\u7C7B\u6392\u884C\u699C\u5355",def:!0},{k:"playRec",t:"\u300C\u4E3A\u4F60\u63A8\u8350\u300D",d:"\u9690\u85CF\u64AD\u653E\u9875\u5E95\u90E8\u4E3A\u4F60\u63A8\u8350\u5267\u96C6\u6D41",def:!0}]},{name:"\u8BA8\u8BBA\u533A",items:[{k:"cmtNotice",t:"\u8BA8\u8BBA\u533A\u9876\u90E8\u6EDA\u52A8\u516C\u544A",d:"\u9690\u85CF\u8BA8\u8BBA\u533A\u9876\u90E8\u65B0\u5267\u4E0E\u6D3B\u52A8\u6A2A\u5E45\u516C\u544A",def:!0},{k:"cmtTopic",t:"\u8BA8\u8BBA\u533A\u300C\u4E3B\u521B\u56E2\u5EFA / \u70ED\u804A\u300D",d:"\u9690\u85CF\u8BA8\u8BBA\u533A\u4E3B\u521B\u56E2\u5EFA\u53CA\u8BDD\u9898\u4E92\u52A8\u6A2A\u5361",def:!0}]}],B={};for(let r of he)for(let e of r.items)B[e.k]=e.def;var ee={orange:"nsykorange.json",accs:"nsykaccs.json",mtop_ios:"nsykmtopios.json",youku_network_config:"nsyknet.json",YKAdUcConfig:"nsykucad.json",soku_ios_orange:"nsyksoku.json",youku_ad_config:"nsykadcfg.json",paster_ad_config:"nsykpaster.json","NovelAdSDK-iOS":"nsyknovelios.json",NovelAdSDK:"nsyknovel.json"},me={};for(let[r,e]of Object.entries(ee))me[e]=r;function ae(r,e){if(typeof r=="boolean")return r;if(typeof r=="number")return r!==0;if(typeof r=="string"){let t=r.trim().toLowerCase();if(!t||t.startsWith("{{{"))return e;if(t==="true"||t==="1"||t==="on"||t==="yes")return!0;if(t==="false"||t==="0"||t==="off"||t==="no")return!1}return e}function ge(){let r={};if(typeof $argument<"u"&&$argument!==null){let e=null;if(typeof $argument=="string")try{e=$argument.trim().startsWith("{")?JSON.parse($argument):V.parse($argument)}catch{e=V.parse($argument)}else typeof $argument=="object"&&(e=$argument);if(e&&typeof e=="object"){for(let t of Object.keys(B))if(t in e){let a=e[t];if(typeof a=="string"&&a.trim().startsWith("{{{"))continue;r[t]=ae(a,B[t])}}}return r}function te(){let r=ge(),e=I.getItem(Z,null),t=I.getItem(K,null),a=t&&typeof t=="object"&&!Array.isArray(t)?{...t}:{},n=e&&typeof e=="object"&&!Array.isArray(e)?{...e}:{},o=!1,s=!1;for(let c of Object.keys(r)){let l=r[c];c in n?n[c]!==l&&(n[c]=l,a[c]=l,o=!0,s=!0):(n[c]=l,o=!0)}o&&I.setItem(Z,n),s&&I.setItem(K,a);let i={...B};for(let c of Object.keys(B))c in a?i[c]=ae(a[c],i[c]):c in r&&(i[c]=r[c]);return i}function P(r,e,t){let a={"Content-Type":e,"Cache-Control":"no-store"};C==="Quantumult X"?$({status:`HTTP/1.1 ${r} OK`,headers:a,body:t}):$({response:{status:r,headers:a,body:t}})}function Se(r){let e=JSON.stringify(he),t=JSON.stringify(r);return`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><title>Youku</title><style>:root{--bg:#f2f2f7;--card:#fff;--text:#111;--sub:#6e6e73;--sep:#e5e5ea;--blue:#007aff;--btn:#e5e5ea;--btnt:#111;--off:#d1d1d6}@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#161618;--text:#f2f2f2;--sub:#8e8e93;--sep:#262629;--blue:#0a84ff;--btn:#1c1c1e;--btnt:#e5e5ea;--off:#333336}}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}.nav{position:sticky;top:0;z-index:10;background:var(--bg);padding-top:env(safe-area-inset-top)}.nav-in{height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 6px}.back{width:40px;height:40px;border:0;background:none;color:var(--text);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}.back:active{opacity:.5}.nav-t{font-size:17px;font-weight:600;letter-spacing:.2px}.nav-sp{width:40px;height:40px}.wrap{padding:4px 14px calc(44px + env(safe-area-inset-bottom))}.sub{margin:0 4px 14px;text-align:center;font-size:12px;color:var(--sub);line-height:1.4}.bar{display:flex;gap:8px;margin-bottom:16px}.bar button{flex:1;border:0;border-radius:10px;padding:10px 8px;font-size:13px;font-weight:500;background:var(--btn);color:var(--btnt);cursor:pointer}.bar button:active{opacity:.7}.sec{margin-bottom:16px}.st{margin:0 8px 6px;font-size:12px;font-weight:600;color:var(--sub)}.card{background:var(--card);border-radius:14px;overflow:hidden}.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-bottom:.5px solid var(--sep)}.row:last-child{border-bottom:0}.rt{font-size:15px;font-weight:500}.rd{margin-top:2px;font-size:12px;color:var(--sub);line-height:1.35}.sw{position:relative;flex:0 0 50px;width:50px;height:30px}.sw input{opacity:0;width:0;height:0}.sl{position:absolute;inset:0;background:var(--off);border-radius:30px;transition:.2s}.sl:before{content:"";position:absolute;width:26px;height:26px;left:2px;top:2px;background:#fff;border-radius:50%;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:.2s}.sw input:checked+.sl{background:var(--blue)}.sw input:checked+.sl:before{transform:translateX(20px)}.foot{margin:26px 0 0;text-align:center}.au{font-size:13px;color:var(--sub)}.tg{display:inline-block;margin-top:8px;font-size:13px;font-weight:500;color:var(--blue);text-decoration:none}.disc{margin:24px 20px 0;font-size:11.5px;color:var(--sub);line-height:1.9;letter-spacing:.25px;text-align:left}.disc-t{text-align:center;font-size:12px;font-weight:600;color:var(--sub);margin-bottom:10px}.toast{position:fixed;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(20px);background:rgba(28,28,30,.92);color:#fff;padding:9px 16px;border-radius:20px;font-size:13px;opacity:0;pointer-events:none;transition:.2s}.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}</style></head><body><nav class="nav"><div class="nav-in"><button class="back" aria-label="\u8FD4\u56DE" onclick="goBack()"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button><div class="nav-t">Youku</div><div class="nav-sp"></div></div></nav><main class="wrap"><p class="sub">\u4FEE\u6539\u914D\u7F6E\u540E\u8BF7\u91CD\u542F\u4F18\u9177 App \u4EE5\u786E\u4FDD\u5168\u90E8\u751F\u6548</p><div class="bar"><button onclick="setAll(true)">\u5168\u90E8\u9690\u85CF</button><button onclick="setAll(false)">\u5168\u90E8\u6062\u590D</button><button onclick="resetDef()">\u6062\u590D\u9ED8\u8BA4</button></div><div id="app"></div><footer class="foot"><div class="au">\u4F5C\u8005\uFF1A\u674F\u4E5D</div><a class="tg" href="https://t.me/XinG9102" target="_blank" rel="noopener">\u70B9\u51FB\u8DF3\u8F6CTelegram</a><div class="disc"><div class="disc-t">\u514D\u8D23\u58F0\u660E</div>\u672C\u63D2\u4EF6\u4EC5\u4F9B\u5B66\u4E60\u4E0E\u6D4B\u8BD5\u4F7F\u7528 \u7981\u6B62\u7528\u4E8E\u4EFB\u4F55\u5546\u4E1A\u3001\u4FB5\u6743\u53CA\u5176\u4ED6\u8FDD\u6CD5\u573A\u666F \u4F7F\u7528\u8005\u5E94\u81EA\u884C\u9075\u5B88\u6240\u5728\u5730\u6CD5\u5F8B\u6CD5\u89C4\u53CA\u76F8\u5173\u5E73\u53F0\u89C4\u5B9A \u5E76\u72EC\u7ACB\u627F\u62C5\u56E0\u4F7F\u7528\u3001\u4FEE\u6539\u6216\u5206\u53D1\u672C\u9879\u76EE\u6240\u4EA7\u751F\u7684\u5168\u90E8\u98CE\u9669\u4E0E\u8D23\u4EFB \u5305\u62EC\u4F46\u4E0D\u9650\u4E8E\u8D26\u6237\u5F02\u5E38\u3001\u6570\u636E\u4E22\u5931\u3001\u8BBE\u5907\u635F\u574F\u53CA\u5176\u4ED6\u76F4\u63A5\u6216\u95F4\u63A5\u635F\u5931\u7B49 \u4F5C\u8005\u4E0D\u5BF9\u4E0A\u8FF0\u540E\u679C\u627F\u62C5\u4EFB\u4F55\u8D23\u4EFB \u83B7\u53D6\u6216\u4F7F\u7528\u672C\u63D2\u4EF6\u5373\u89C6\u4E3A\u5DF2\u9605\u8BFB\u5E76\u540C\u610F\u672C\u514D\u8D23\u58F0\u660E\u5168\u90E8\u6761\u6B3E</div></footer></main><div class="toast" id="toast"></div><script>const GROUPS=${e};let CFG=${t};function goBack(){const noop=()=>{};const calls=["WVActionJSBridge.close","DYKWebView.close","WVJSBridge.aluCloseWebView","WVBase.close","Base.close","WVNavigation.pop","WVNavigator.pop"];try{const wv=window.__windvane__;const mh=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.WindVaneCallNative;if(wv&&typeof wv.call==="function"){for(const n of calls){try{wv.call(n,{},noop,noop)}catch{}}}else if(mh&&typeof mh.postMessage==="function"){let id=1;for(const n of calls){try{mh.postMessage({name:n,params:"{}",reqId:"$bk"+(id++)})}catch{}}}if(window.WindVane&&typeof window.WindVane.call==="function"){for(const n of calls){const [c,m]=n.split(".");try{window.WindVane.call(c,m,{},noop,noop)}catch{}}}}catch{}try{if(history.length>1)history.back()}catch{}try{window.close()}catch{}}function showToast(m){const t=document.getElementById("toast");t.textContent=m;t.classList.add("show");clearTimeout(window._tt);window._tt=setTimeout(()=>t.classList.remove("show"),1800)}function render(){const root=document.getElementById("app");root.innerHTML=GROUPS.map(g=>'<div class="sec"><div class="st">'+g.name+'</div><div class="card">'+g.items.map(it=>'<div class="row"><div><div class="rt">'+it.t+'</div><div class="rd">'+it.d+'</div></div><label class="sw"><input type="checkbox" '+(CFG[it.k]?'checked':'')+' onchange="toggle(\\''+it.k+'\\',this.checked)"><span class="sl"></span></label></div>').join('')+'</div></div>').join('')}async function save(){try{const r=await fetch('/youku-clean-settings/save?data='+encodeURIComponent(JSON.stringify(CFG)));if(r.ok)showToast("\u5DF2\u4FDD\u5B58")}catch(e){showToast("\u4FDD\u5B58\u5931\u8D25")}}function toggle(k,v){CFG[k]=!!v;save()}function setAll(v){for(const k of Object.keys(CFG))CFG[k]=v;render();save()}async function resetDef(){try{const r=await fetch('/youku-clean-settings/reset');if(r.ok){const j=await r.json();CFG=j.cfg||CFG;render();showToast("\u5DF2\u6062\u590D\u9ED8\u8BA4")}}catch(e){showToast("\u91CD\u7F6E\u5931\u8D25")}}render();<\/script></body></html>`}function ve(r){if(r.includes("/youku-clean-settings/save")){let e=null,t=r.match(/[?&]data=([^&#]+)/);if(t&&t[1])try{e=JSON.parse(decodeURIComponent(t[1]))}catch{try{e=JSON.parse(t[1])}catch{}}if(!e&&typeof $request<"u"&&$request.body)try{e=JSON.parse($request.body)}catch{}let a=te();if(e&&typeof e=="object"){for(let n of Object.keys(B))n in e&&(a[n]=ae(e[n],a[n]));I.setItem(K,a)}return P(200,"application/json; charset=utf-8",JSON.stringify({ok:!0,cfg:a})),!0}if(r.includes("/youku-clean-settings/reset")){let e=ge();I.setItem(K,{}),I.removeItem(K),I.setItem(Z,e);let t={...B,...e};return P(200,"application/json; charset=utf-8",JSON.stringify({ok:!0,cfg:t})),!0}return P(200,"text/html; charset=utf-8",Se(te())),!0}function fe(r,e){if(!r||typeof r!="object")return"";let t=e.toLowerCase();for(let a of Object.keys(r))if(a.toLowerCase()===t)return String(r[a]||"");return""}function xe(){if(typeof $request>"u"||!$request)return!0;let r=$request.headers||{},e=fe(r,"x-appkey");if(e)return e===re;let t=fe(r,"user-agent");return t?/Youku|KuFlix/i.test(t):!0}function ke(r){let e=[];for(let p=0;p<r.length;p++){let f=r.charCodeAt(p);f<128?e.push(f):f<2048?e.push(f>>6|192,f&63|128):(f&64512)===55296&&p+1<r.length&&(r.charCodeAt(p+1)&64512)===56320?(f=65536+((f&1023)<<10)+(r.charCodeAt(++p)&1023),e.push(f>>18|240,f>>12&63|128,f>>6&63|128,f&63|128)):e.push(f>>12|224,f>>6&63|128,f&63|128)}let t=e.length*8;for(e.push(128);e.length%64!==56;)e.push(0);for(let p=0;p<4;p++)e.push(t>>>p*8&255);let a=Math.floor(t/4294967296);for(let p=0;p<4;p++)e.push(a>>>p*8&255);let n=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21],o=new Uint32Array(64);for(let p=0;p<64;p++)o[p]=Math.floor(Math.abs(Math.sin(p+1))*4294967296)>>>0;let s=1732584193,i=4023233417,c=2562383102,l=271733878,y=new Uint32Array(16);for(let p=0;p<e.length;p+=64){for(let k=0;k<16;k++){let R=p+k*4;y[k]=(e[R]|e[R+1]<<8|e[R+2]<<16|e[R+3]<<24)>>>0}let f=s,m=i,x=c,b=l;for(let k=0;k<64;k++){let R,H;k<16?(R=m&x|~m&b,H=k):k<32?(R=b&m|~b&x,H=(5*k+1)%16):k<48?(R=m^x^b,H=(3*k+5)%16):(R=x^(m|~b),H=7*k%16);let ne=f+R+o[k]+y[H]>>>0,oe=n[(k>>4)*4+k%4];f=b,b=x,x=m,m=m+(ne<<oe|ne>>>32-oe)>>>0}s=s+f>>>0,i=i+m>>>0,c=c+x>>>0,l=l+b>>>0}let h="";for(let p of[s,i,c,l])for(let f=0;f<4;f++)h+=(p>>>f*8&255).toString(16).padStart(2,"0");return h}var _e={orange:{domain:'["acs.youku.com"]',enableArrivalRateMonitor:"YES",enableChangeVersion:"1",httpEnableMD5Verify:"0",indexDiff:"2",indexEnvCheck:"true",isNeedReport:"0",zhangliang:"0"},accs:{disable_http3_AB_switch:"true",network_amdc_security_switch:"false",network_fix_session_status_no_update:"true",network_h3_black_list:"youku-acs.m.taobao.com,acs.youku.com,acs.youkuplay.com,acs.m.taobao.com,un-acs.youku.com",network_http_session_connect_multi_switch:"true",network_https_proxy_switch:"true",network_idle_callback_opti:"true",network_ipv6_black_list_switch:"false",network_localdns_switch:"true",network_mp_biz_white_list:"acs.youku.com,acs.m.taobao.com",network_multi_tnet_switch:"false",network_off:"true",network_switch_flow_opti:"true",network_urlsession_domains:"youku-acs.m.taobao.com,acs.youkuplay.com,heic.acs.youku.com,msgacs.youku.com,acs.youku.com,acs.m.taobao.com,liangcang-material.alicdn.com,ups.youku.com,un-acs.youku.com,dorangesource.alicdn.com,ykimg.alicdn.com,vthumb.ykimg.com,activity.youku.com,m.ykimg.com"},mtop_ios:{directSendByNW:"0"},youku_network_config:{BlackHosts:"youku-acs.m.taobao.com,acs.youku.com,acs.youkuplay.com,acs.m.taobao.com,un-acs.youku.com",ExtendWhiteHostsEnable:"0",WhiteHosts:"",extendBlackHostsEnable:"1"},YKAdUcConfig:{disableLowTierDeviceDrawerAd:"1",disableLowTierDeviceWebPreload:"1",enableCoverPreload:"0",enableUrlUseWKWebView:"1",enableWebPreload:"0",needRequestUcAd:"0",ucAdAppCallWhiteList:"youku://",ucAdFeedbackReportEnabled:"0",ucAdPlayReportEnabled:"0",ucAdTabPreloadReportEnabled:"0"},soku_ios_orange:{classicGaia:"hd-classic-special-search-newarch",defaultPageBottomAdSwitch:"0",gaiaAdapter_Swift_Switch:"1",historyLines:"1",historyLines_lite:"3",historyNewLines:"3",launchNewArch:"true",multi_search_show:"1",native2gaia_switch:"1",newVoice:"100,0,99",open_CacheNotification:"1",open_PlaySHisory:"1",open_PursueTeleplay:"1",open_search_smart_pay:"0",publicityGaia:"publicity-search-newarch",sceneOfWeex2Gaia:"search-kol-account-display,search-kol-account-display-new",searchNewArchDefaultPageDefinition:"1000,0,999",searchNewArchDefinition:"1000,0,999",searchViewAB:"100,0,79",search_Performance_Monitor_Switch:"1",search_UPassWord_Switch:"0",search_breakup_container:"1",search_dataCapture_Switch:"1",search_dataCapture_Switch2:"1",search_dataCapture_autoCompletion_Switch:"1",search_defaultStopAnimation_Switch:"1",search_default_ad:"0",search_default_atmosphere:"0",search_default_cache:"0",search_default_effective_time:"259200",search_feed_columAverage_switch:"0",search_instantRecommend_switch:"1",search_monitor_report_control_count:"0",search_multithread_new_plugins:"1",search_need_hide_voice:"1",search_new_result_loadPlugin_optimize:"1",search_noResult_bigWordsCard_Switch:"1",search_pagesmanager_active_switch:"1",search_playvv_switch:"1",search_result_cache:"1",search_result_cache2:"1",search_result_channel_page_optimization_switch:"1",search_result_double_column:"1",search_result_preload:"1",search_reulst_expiry_date:"172800",search_series_use_flutter:"1",search_voice_aliyun_sdk:"1",soku_default_onearch2:"1",soku_result_onearch2:"1",soku_simple_default_onearch2:"1",soku_simple_result_onearch2:"1",standardgaia_switch:"1",statisticsPageLoadTime:"100,0,10",use_new_feedback_url:"1",use_search_alarm:"1",use_search_card_blacklist:"0",use_search_detailed_infomation_monitor:"1",use_search_monitor:"0",use_search_monitor_report_control:"0",use_statistics_important_info:"1",voice_parsing_time_interval:"1",voice_waver_density:"10",voice_waver_line_count:"5",weex2Gaia:"100,0,99"},youku_ad_config:{enableCacheCsjToken:"0",enableHomeReplaceAdJson:"0",enableRquestCsjAd:"0",forbidHomeSwichControl:"0",initCsjTiming:"2"},paster_ad_config:{cache_pre_ad_csj:"0",enable_csj_shake:"0",mid_ad_csj:"0",post_ad_csj:"0"},"NovelAdSDK-iOS":{NovelAdSDKEnable:"0",WhitelistEnable:"0",enableBUnionSDK:"0"},NovelAdSDK:{NovelAdSDKEnable:"0",enableBUnionSDK:"0"}};function be(r,e,t,a){let n=_e[r];return n?JSON.stringify({appKey:re,appVersion:"*",content:n,createTime:"1711418746773",id:ke(r),loadLevel:a||"HIGH_INIT",name:r,resourceId:e,type:"STANDARD",version:String(t||"2120240508100834020")}):null}function Te(r){if(!r||typeof r!="object"||String(r.appKey||"")!==re||!Array.isArray(r.mergedNamespaces))return null;let e={},t=!1;for(let a of r.mergedNamespaces){if(!a||!ee[a.name])continue;let n=ee[a.name];(a.name==="accs"||a.name==="mtop_ios"||a.name==="orange"||a.name==="youku_network_config"||a.name==="YKAdUcConfig"||a.name==="soku_ios_orange")&&(a.loadLevel="HIGH_INIT",a.highLazy=0);let o=a.loadLevel||"HIGH_INIT",s=String(a.version||"2120261220120000000"),i=be(a.name,n,s,o);if(i){let c=ke(i);if(a.resourceId=n,a.md5=c,e[n]=[a.name,s,o],Array.isArray(a.candidates))for(let l of a.candidates)!l||typeof l!="object"||(l.resourceId=n,l.version=s,l.md5=c);t=!0}}return t?(I.setItem(pe,e),JSON.stringify(r)):null}function Ie(r){let e=r.match(/\/(nsyk[a-z]+\.json)(?:\?|$)/i);if(!e||!e[1])return!1;let t=e[1].toLowerCase(),a=I.getItem(pe,null),n=me[t]||"",o="2120261220120000000",s="HIGH_INIT";if(a&&typeof a=="object"&&Array.isArray(a[t])&&(n=a[t][0]||n,o=a[t][1]||o,s=a[t][2]||s),!n)return!1;let i=be(n,t,o,s);return i?(P(200,"application/json; charset=utf-8",i),!0):!1}function Oe(r,e){if(!r||typeof r!="object")return!1;let t=String(r.typeName||""),a=String(r.arg1||""),n=String(r.skinIdentityAssociated||""),o=String(r.clickRouteClassName||"");return!!(e.tabShortDrama&&(t==="\u77ED\u5267"||a==="dongtai0704_1"||n==="MESSAGE"||o.includes("YKNewDiscoveryViewController"))||e.tabVip&&(t==="\u4F1A\u5458"||a==="vipswift_1"||n==="VIP_MEMBER"||o.includes("VIP_Main_ViewController"))||e.tabFindMovie&&(t==="\u6DD8\u597D\u7247"||a==="search_1"||n==="DONGTAI"||o.includes("YKFindMovieViewController")))}function Ee(r){if(/^https?:\/\/dorangesource\.alicdn\.com\/nsyk[a-z]+\.json(\?|$)/i.test(r))return Ie(r);if(/^https?:\/\/yk-ssp\.ad\.youku\.com\/uts\/v1\//.test(r))return P(200,"application/json; charset=utf-8",'{"attr":0,"seats":[],"reqid":"0"}'),!0;if(/^https?:\/\/yk-ssp\.ad\.youku\.com\/dot\/video(\?|$)/.test(r))return P(200,"application/json; charset=utf-8",'{"VID":0,"ITEM":[]}'),!0;if(/^https?:\/\/yk-ssp\.ad\.youku\.com\/yk\/exp\.json(\?|$)/.test(r))return P(200,"text/plain; charset=utf-8","ok"),!0;if(/^https?:\/\/yk-ssp\.ad\.youku\.com\/(unite|ui|rule|adcache|mhtmlv2)(\?|$)/.test(r))return P(200,"application/json; charset=utf-8",'{"VAL":[],"VER":"3.0","REQID":"0"}'),!0;let e=r.match(/\/gw\/(mtop\.youku\.(?:xspace\.poplayer\.position\.query|xspace\.system\.layer\.query|xspace\.intelligence\.gettotalconfig\.withdebug|vip\.vserve\.dialog\.query|xmop\.strategyfacadeservice\.getcontent|vip\.onepay\.smart\.(?:event\.get|rule\.check)))\//i);if(e){let t=e[1].toLowerCase(),a;return t.includes("xmop.strategyfacadeservice.getcontent")?a={activityContents:[],contents:[]}:t.includes("vip.onepay.smart.event.get")?a={result:"{}"}:t.includes("vip.onepay.smart.rule.check")?a={configs:{}}:t.includes("xspace.intelligence.gettotalconfig")?a={}:a={modelData:{},popLayerList:[],positionList:[],layers:[],dialogs:[],result:[],data:[]},P(200,"application/json; charset=utf-8",JSON.stringify({api:t,v:"1.0",ret:["SUCCESS::\u8C03\u7528\u6210\u529F"],data:a})),!0}return!1}function Ce(r){if(!r||typeof r!="object")return!1;let e=r.data;return!e||typeof e!="object"?!1:!!(e.defaultAdItem||e.adAction||e.ADSOURCE||e.adParam||String(e.feedShowAd||"")==="1"||String(e.DSPNAME||"")==="\u5E7F\u544A")}function Ne(r,e){let t=r.data;if(!t||typeof t!="object")return!1;let a=!1,n=t.data;if(n&&typeof n=="object"){if(n.globalControlParam&&typeof n.globalControlParam=="object"&&n.globalControlParam.closeAdvertisement!==!0&&(n.globalControlParam.closeAdvertisement=!0,a=!0),e.sPreset&&Array.isArray(n.preloadKeywords)&&n.preloadKeywords.length>0&&(n.preloadKeywords=[],a=!0),e.sHomeAIIcon&&"agentEntrance"in n&&(delete n.agentEntrance,a=!0),e.sHomeAIBubble&&("aiHintKeywords"in n&&(delete n.aiHintKeywords,a=!0),n.agentEntrance&&typeof n.agentEntrance=="object"))for(let o of["agentGuideWords","agentGuideBg","agentGuideBgLight"])o in n.agentEntrance&&(delete n.agentEntrance[o],a=!0);if(e.sResultAI&&"agentTabEntranceDTO"in n&&(delete n.agentTabEntranceDTO,a=!0),e.sShortVideoTab&&Array.isArray(n.tabs)){let o=n.tabs.length;n.tabs=n.tabs.filter(s=>!s||typeof s!="object"?!0:String(s.title||s.objectTitle||"")!=="\u77ED\u89C6\u9891"),n.tabs.length!==o&&(a=!0)}}if(Array.isArray(t.nodes)){let o=[];for(let s of t.nodes){if(!s||typeof s!="object"){o.push(s);continue}let i=Array.isArray(s.nodes)?s.nodes:[],c=new Set(i.map(p=>p&&typeof p.type=="number"?p.type:-1)),l=i[0],y=l&&Array.isArray(l.nodes)?l.nodes[0]:null,h=String(l&&l.data&&(l.data.areaTitle||l.data.title)||y&&y.data&&(y.data.areaTitle||y.data.title)||s.data&&s.data.areaTitle||"");if(c.has(1064)||c.has(1042)){a=!0;continue}if(e.sDiscover&&(c.has(9063)||h==="\u641C\u7D22\u53D1\u73B0")){a=!0;continue}if(e.sFilterMovie&&c.has(9147)){a=!0;continue}if(e.sRankList&&c.has(9119)){a=!0;continue}if(e.sRelWorks&&(c.has(9006)||h==="\u76F8\u5173\u4F5C\u54C1")){a=!0;continue}if(e.sRelShortVideo&&(c.has(9144)||c.has(9051)||h==="\u76F8\u5173\u77ED\u89C6\u9891"||h==="\u77ED\u89C6\u9891")){a=!0;continue}if(e.sMoreWorks&&(c.has(9104)||c.has(9145)||h==="\u66F4\u591A\u5F71\u89C6\u4F5C\u54C1")){a=!0;continue}if(e.sRelShortVideo&&i.length>0){let p=i.length;if(s.nodes=i.filter(f=>{if(!f||typeof f!="object")return!0;if(f.type===9144||f.type===9051)return!1;let m=String(f.data&&(f.data.areaTitle||f.data.title)||""),x=String(Array.isArray(f.nodes)&&f.nodes[0]&&f.nodes[0].data&&(f.nodes[0].data.areaTitle||f.nodes[0].data.title)||"");return!(m==="\u77ED\u89C6\u9891"||m==="\u76F8\u5173\u77ED\u89C6\u9891"||x==="\u77ED\u89C6\u9891"||x==="\u76F8\u5173\u77ED\u89C6\u9891")}),s.nodes.length!==p&&(a=!0),s.nodes.length===0)continue}for(let p of s.nodes||i){if(!p||!Array.isArray(p.nodes))continue;let f=p.nodes.length;p.nodes=p.nodes.filter(m=>!(Ce(m)||e.sRelSearch&&m&&m.data&&String(m.data.titleName||"")==="\u76F8\u5173\u641C\u7D22")),p.nodes.length!==f&&(a=!0)}o.push(s)}o.length!==t.nodes.length&&(t.nodes=o,a=!0)}return a}function Re(r){let e=Array.isArray(r)?r.find(o=>o&&o.data&&o.data.title==="\u8BBE\u7F6E"):null,t=e&&e.data&&e.data.img||"http://liangcang-material.alicdn.com/prod/upload/a6e1c361b73449d8b3fffc25df1190f9.webp.png",a=e&&e.data&&e.data.darkImg||"http://ykimg.alicdn.com/develop/image/2024-09-26/33b2e7d63843613771c69160406743b3.png",n=e&&e.data&&e.data.iconfont||"\uE743";return{data:{action:{extra:{enableAppendReport:0,value:de},report:{index:1},reportDisabled:!0,type:"JUMP_TO_URL",value:de},darkImg:a,extraExtend:{height:72,width:72},iconfont:n,img:t,loginOnJump:0,title:"Youku",turnImgPriority:"0"},id:999888,level:3,type:18051}}function Le(r){if(!r||!Array.isArray(r.nodes)||!r.nodes[0])return!1;let e=r.nodes[0].nodes;if(!Array.isArray(e)||e.some(n=>n&&n.id===999888))return!1;let t=Re(e),a=e.findIndex(n=>n&&n.data&&n.data.title==="\u8BBE\u7F6E");if(e.unshift(t),a>=3){let n=a+1,[o]=e.splice(n,1);o&&e.splice(3,0,o)}return!0}function le(r,e){if(!Array.isArray(r)||r.length===0)return{list:r,changed:!1};let t=r.filter(a=>{if(!a||typeof a!="object")return!0;let n=JSON.stringify(a);return!(e.homeStudyIcon&&n.includes("from=search_icon")||e.homeFloatBall&&n.includes("from=home_ball")||n.includes("ADSOURCE")||n.includes("appleAdData")||n.includes("uc_ad_deliver"))});return{list:t,changed:t.length!==r.length}}function G(r){if(!r||typeof r!="object")return!1;let e=String(r.typeName||"");if(e.includes("\u5E7F\u544A")||/AD_COMPONENT|ADVIP|AD_ASCYN|uc_ad_deliver|EFFECT_AD/i.test(e))return!0;let t=r.data;return!!(t&&typeof t=="object"&&(t.adParam||t.adAction||t.ADSOURCE||t.appleAdData||t.ucAd||t.ucAdParams||t.isAd===!0||t.isAd===1||String(t.isAd||"")==="1"||String(t.isAd||"")==="true"||String(t.DSPNAME||"")==="\u5E7F\u544A"||String(t.action&&t.action.report&&t.action.report.trackInfo&&t.action.report.trackInfo.object_title||"").includes("\u5E7F\u544A")))}function D(r){if(!r||typeof r!="object")return!1;let e=!1;return"appleAdData"in r&&(delete r.appleAdData,e=!0),r.ykAdConfigs&&typeof r.ykAdConfigs=="object"&&Array.isArray(r.ykAdConfigs.configs)&&r.ykAdConfigs.configs.length>0&&(r.ykAdConfigs.configs=[],e=!0),e}function Pe(r){if(!r||typeof r!="object")return!1;let e=r.data;if(!e||typeof e!="object")return!1;let t=String(e.title||"");if(/学习时刻|三个引擎/.test(t)||r.type===14412||e.fixPosition!==void 0&&e.fixPosition!==null)return!0;let a=e.action;if(a&&typeof a=="object"){if(a.type==="JUMP_TO_URL")return!0;let n=a.report&&a.report.trackInfo;if(n&&typeof n=="object"&&(n.ucd_fixed===1||String(n.ucd_fixed||"")==="1"||String(n.ucd_item_type||"").toUpperCase()==="SUBJECT"||String(n.ucd_theme_level||"")==="101"))return!0}return!1}function $e(r){if(!r||typeof r!="object")return!1;let e=String(r.config&&r.config.group||"");if(r.id===50422||e.includes("SYTK")||e.includes("VIPTK"))return!0;if(Array.isArray(r.nodes)){for(let t of r.nodes)if(t&&(t.id===302055||t.type===14422))return!0}return!1}var je=[{k:"chTv",ck:"TV",title:"\u5267\u96C6"},{k:"chMovie",ck:"MOVIE",title:"\u7535\u5F71"},{k:"chComic",ck:"COMIC",title:"\u52A8\u6F2B"},{k:"chVariety",ck:"VARIETY",title:"\u7EFC\u827A"},{k:"chChild",ck:"CHILD",title:"\u5C11\u513F"},{k:"chDoc",ck:"DOCUMENTARY",title:"\u7EAA\u5F55\u7247"},{k:"chJuhaokan",ck:"JUHAOKAN",title:"\u5267\u597D\u770B"},{k:"chSports",ck:"SPORTS",title:"\u4F53\u80B2"},{k:"chCulture",ck:"CULTURE",title:"\u4EBA\u6587"},{k:"chAi",ck:"AI",title:"AI\u4E13\u533A"},{k:"chLive",ck:"LIVE",title:"\u76F4\u64AD"},{k:"chEnt",ck:"ENT",title:"\u5A31\u4E50"},{k:"chGame",ck:"GAME",title:"\u6E38\u620F"},{k:"chNews",ck:"NEWS",title:"\u8D44\u8BAF"},{k:"chZhenxiang",ck:"ZHENXIANG",title:"\u5E27\u4EAB"},{k:"chKnowledge",ck:"KNOWLEDGE",title:"\u65B0\u77E5"},{k:"chLexue",ck:"LEXUE",title:"\u4E50\u5B66"},{k:"chHealth",ck:"HEALTH",title:"\u5065\u5EB7"},{k:"chAuto",ck:"AUTO",title:"\u6C7D\u8F66"}];function De(r,e){if(!r||typeof r!="object")return!1;let t=r.data;if(!t||typeof t!="object")return!1;let a=String(t.channelKey||"").toUpperCase(),n=String(t.type||"").toUpperCase(),o=String(t.title||"");if(t.isSelection===!0||a==="SELECTION"||r.id===11440||n==="MORE"||a==="MORE"||r.id===11548)return!1;if(n==="H5"||a.includes("GREATWORK"))return!0;for(let s of je)if(a===s.ck||o&&o===s.title)return!!e[s.k];return!!e.chOther}function Be(r,e){if(!r||!Array.isArray(r.nodes)||r.nodes.length<2)return!1;let t=r.nodes.find(s=>s&&s.data&&(s.data.isSelection===!0||s.data.channelKey==="SELECTION"||s.id===11440));if(!t||t.data&&t.data.checked===!1)return!1;let a=r.nodes.find(s=>s&&s.data&&(s.data.type==="MORE"||s.data.channelKey==="MORE"||s.id===11548)),n=[t];for(let s of r.nodes)!s||s===t||s===a||De(s,e)||(s.style&&typeof s.style=="object"&&"isForced"in s.style&&delete s.style.isForced,n.push(s));if(a&&n.push(a),!(n.length!==r.nodes.length||n.some((s,i)=>s!==r.nodes[i])))return!1;for(let s=0;s<n.length;s++){let i=n[s]&&n[s].data&&n[s].data.action&&n[s].data.action.report;i&&typeof i=="object"&&(i.index=s+1,typeof i.spmC=="string"&&/^channel\d+$/.test(i.spmC)&&(i.spmC=`channel${s+1}`))}return r.nodes=n,!0}function Me(r,e){if(!r.data||typeof r.data!="object")return!1;let t=!1;for(let a of Object.keys(r.data)){let n=r.data[a]&&r.data[a].data;if(!(!n||typeof n!="object")){if(n.data&&typeof n.data=="object"&&(D(n.data)&&(t=!0),Array.isArray(n.data.indexPositionResult))){let o=le(n.data.indexPositionResult,e);o.changed&&(n.data.indexPositionResult=o.list,t=!0)}if(Array.isArray(n.nodes)){Be(n,e)&&(t=!0);for(let o of n.nodes){if(!o||typeof o!="object")continue;if(o.data&&typeof o.data=="object"&&(D(o.data)&&(t=!0),Array.isArray(o.data.indexPositionResult))){let i=le(o.data.indexPositionResult,e);i.changed&&(o.data.indexPositionResult=i.list,t=!0)}if(!Array.isArray(o.nodes))continue;let s=o.nodes.length;o.nodes=o.nodes.filter(i=>{if(!i||typeof i!="object")return!0;let c=String(i.config&&i.config.group||"");if(G(i)||e.homePromo&&(i.id===53015||i.type===15048||c==="HOMEVIPCARD")||e.homeDramaPromo&&$e(i))return!1;i.data&&D(i.data)&&(t=!0);let l=i.id===49075||c==="KUFLIX_LUNBO";if(Array.isArray(i.nodes)){let y=i.nodes.length;i.nodes=i.nodes.filter(h=>{if(G(h))return!1;if(h&&h.data&&D(h.data)&&(t=!0),h&&Array.isArray(h.nodes)){let p=h.nodes.length,f=h.nodes.filter(m=>!G(m));if(l&&f.length>1){let m=f.filter(x=>!Pe(x));m.length>0&&(f=m)}f.length!==p&&(h.nodes=f,t=!0)}return!0}),i.nodes.length!==y&&(t=!0)}return!0}),o.nodes.length!==s&&(t=!0)}}}}return t}function We(r,e){if(!r.data||typeof r.data!="object")return!1;let t=!1;for(let a of Object.keys(r.data)){let n=r.data[a]&&r.data[a].data;if(!(!n||!Array.isArray(n.nodes))){n.data&&D(n.data)&&(t=!0);for(let o of n.nodes){if(!o||typeof o!="object"||(o.data&&D(o.data)&&(t=!0),!Array.isArray(o.nodes)))continue;let s=o.nodes.length;o.nodes=o.nodes.filter(i=>{if(!i||typeof i!="object")return!0;let c=i.id,l=i.type,y=String(i.config&&i.config.group||""),h=i.nodes&&i.nodes[0],p=h&&h.type,f=String(h&&h.typeName||""),m=String(h&&h.data&&h.data.title||"");if(c===22570||c===53945||c===50298||l===15054||y==="GRBANNER"||y==="fz"||p===18036||p===18137||f==="uc_ad_deliver"||f==="UCENTER_AD_ASCYN_CARD"||G(i)||G(h)||e.sbCoin&&(c===53757||l===18754)||e.sbBuy&&(c===53758||l===15055)||e.sbGame&&(c===53762||l===15056)||e.mineHot&&(c===52596||m==="\u7545\u4EAB\u70ED\u64AD\u597D\u5185\u5BB9")||e.minePromo&&(c===50148||y==="gghyhc"))return!1;if(c===48201||l===15051||y==="15051"){if(Array.isArray(i.nodes)){let x=i.nodes.length;if(i.nodes=i.nodes.filter(b=>{if(!b||typeof b!="object")return!0;let k=String(b.data&&b.data.title||"");return!(e.mineVipBenefit&&(b.id===298329||k==="\u4F1A\u5458\u6743\u76CA")||e.mineActivity&&(b.id===298330||k==="\u5174\u8DA3\u6D3B\u52A8")||e.mineWelfare&&(b.id===298331||k==="\u798F\u5229\u4E2D\u5FC3"))}),i.nodes.length!==x&&(t=!0),i.nodes.length===0)return!1}else if(e.mineVipBenefit&&e.mineActivity&&e.mineWelfare)return!1}return e.mineExclusiveRec&&(c===51115||m==="\u4ECA\u65E5\u7ED9\u60A8\u7684\u4E13\u5C5E\u63A8\u8350")||e.mineGuessLike&&(l===14400||l===14407)?!1:((c===47765||m==="\u8D44\u4EA7 \xB7 \u670D\u52A1")&&Le(i)&&(t=!0),!0)}),o.nodes.length!==s&&(t=!0)}}}return t}function Ue(r,e){if(!r||typeof r!="object")return!1;let t=String(r.code||""),a=String(r.title||"");return t==="detail"||t==="planet"?!1:t==="list"||a==="\u770B\u70B9"?!!e.playHighlightsTab:a==="\u76F4\u901A\u5361"||t.startsWith("ztk")?!!e.playDirectCard:a==="\u62BD\u4E66\u7B7E"||t.startsWith("csq")?!!e.playBookmark:a==="\u89D2\u8272\u5899"||t==="role"?!!e.playRoleWall:a==="\u4E91\u5468\u8FB9"||t.startsWith("yzb")?!!e.playCloudMerch:a==="\u5BF9\u5BF9\u78B0"||t.startsWith("ddp")?!!e.playMatchGame:a==="\u5267\u4E50\u90E8"||t.startsWith("jlb")?!!e.playClub:a==="\u661F\u661F\u5361"||t.startsWith("xxk")?!!e.playStarCard:!!e.playOtherTabs}function He(r,e){if(!r.data||typeof r.data!="object")return!1;let t=!1;for(let a of Object.keys(r.data)){let n=r.data[a]&&r.data[a].data;if(!n||typeof n!="object")continue;let o=n.data&&n.data.global;if(o&&typeof o=="object"){o.SMALL_WINDOW_BACK_PLAY_AD&&(delete o.SMALL_WINDOW_BACK_PLAY_AD,t=!0);let i=o.PHONE_DETAIL_TOP_TAB;if(i&&Array.isArray(i.pageTabs)){let c=i.pageTabs.length;i.pageTabs=i.pageTabs.filter(l=>!Ue(l,e)),i.pageTabs.length!==c&&(t=!0)}}if(!Array.isArray(n.nodes))continue;let s=n.nodes.length;n.nodes=n.nodes.filter(i=>{if(!i||typeof i!="object")return!0;let c=String(i.data&&i.data.title||""),l=String(i.data&&i.data.nodeKey||""),y=String(i.style&&i.style.tag||"");return l==="VIPHY_ADVIP"||y.includes("ADVIP")||e.playRec&&(i.id===51803||i.type===100016||c==="\u4E3A\u4F60\u63A8\u8350")?!1:(i.data&&D(i.data)&&(t=!0),!0)}),n.nodes.length!==s&&(t=!0);for(let i of n.nodes){if(!i||!Array.isArray(i.nodes))continue;let c=i.nodes.length,l=0;i.nodes=i.nodes.filter(y=>{if(!y||typeof y!="object")return!0;if(y.type===10029||y.id===300136||y.typeName==="\u64AD\u653E\u9875\u5E7F\u544A\u7EC4\u4EF6"||e.playVipBanner&&(y.type===10314||y.id===299758||String(y.typeName||"").includes("CRM\u5927\u9ED1\u5361")))return!1;if(y.type===10046){l++;let p=String(y.data&&y.data.title||""),f=y.id===304833||p.includes("\u591Atab2")||l>=2;if(!f&&e.playBehindScenes||f&&e.playExtraClips)return!1}if(e.playRank&&(y.type===10347||y.id===305081||String(y.typeName||"").includes("\u699C\u5355\u7EC4\u4EF6"))||e.playRec&&y.type===10295)return!1;let h=JSON.stringify(y);return!(h.includes("KUFLIX_VIP_GROUP_ADVIP_COMPONENT")||h.includes("ADVIP_COMPONENT")||e.vipCoin&&((y.data&&y.data.session&&y.data.session.id)===50600||h.includes("\u9177\u91D1\u5E01\u5151\u597D\u7269")||h.includes("\u9177\u91D1\u5E01")&&h.includes("totalAssetNumber")))}),i.nodes.length!==c&&(t=!0)}}return t}function Fe(r,e){if(!e.playFreeFlow)return!1;let t=r.data&&r.data.modelData;if(!t||typeof t!="object")return!1;let a=!1;for(let n of["monet-breaking-toast","monet-breaking","monet-breaking-page-enable","playing-tip"])n in t&&(delete t[n],a=!0);return a}function Ve(r,e){if(!r.data||typeof r.data!="object")return!1;let t=!1;for(let a of Object.keys(r.data)){let n=r.data[a]&&r.data[a].data;if(!(!n||!Array.isArray(n.nodes))){for(let o of n.nodes)if(!(!o||!Array.isArray(o.nodes)))for(let s of o.nodes){if(!s||!Array.isArray(s.nodes))continue;let i=s.nodes.length;s.nodes=s.nodes.filter(c=>!c||typeof c!="object"?!0:!(c.id===-1002||c.type===3216||Array.isArray(c.nodes)&&c.nodes[0]&&c.nodes[0].data&&c.nodes[0].data.adParam||e.cmtNotice&&(c.id===303016||c.type===3102||c.typeName==="COMPONENT_YCP_NOTICE")||e.cmtTopic&&(c.id===303017||c.type===3300))),s.nodes.length!==i&&(t=!0)}}}return t}function Y(r){if(!r||typeof r!="object")return!1;let e=!1;for(let t of["ad","ykad"])t in r&&(delete r[t],e=!0);if(r.data&&typeof r.data=="object"&&!Array.isArray(r.data))for(let t of["ad","ykad"])t in r.data&&(delete r.data[t],e=!0);if(r.main)if(Array.isArray(r.main))for(let t of r.main)Y(t)&&(e=!0);else typeof r.main=="object"&&Y(r.main)&&(e=!0);return e}function Ke(r){let e=r.data;if(!e||typeof e!="object")return!1;let t=!1;if(Array.isArray(e))for(let a of e)Y(a)&&(t=!0);else Y(e)&&(t=!0);return t}function Ge(r){let e=r.data&&r.data.data;if(!e||typeof e!="object")return!1;let t=!1;if(Array.isArray(e.groupList)){let a=e.groupList.length;e.groupList=e.groupList.filter(n=>!n||typeof n!="object"?!0:!(String(n.groupName||"").includes("\u5E7F\u544A")||Array.isArray(n.instanceList)&&n.instanceList.some(o=>o&&(o.isAd==="1"||o.isAd===1||o.isAd===!0||o.type==="alphaVideoTip")))),e.groupList.length!==a&&(t=!0)}if(Array.isArray(e.scriptList)){let a=e.scriptList.length;e.scriptList=e.scriptList.filter(n=>{if(!n||typeof n!="object")return!0;let o=JSON.stringify(n);return!(o.includes('"isAd":{"content":"true"')||o.includes('"isAd":{"content":"1"')||o.includes('"isAd":"1"')||o.includes("dm_senior_danmu_reserver"))}),e.scriptList.length!==a&&(t=!0)}return t}function Je(r,e,t){let a;try{a=JSON.parse(e)}catch{return null}if(!a||typeof a!="object")return null;if(/^https?:\/\/dorangesource\.alicdn\.com\/im[a-z0-9]+\.json(\?|$)/i.test(r))return Te(a);if(/^https?:\/\/ups\.youku\.com\/ups\/qget\.json(\?|$)/i.test(r))return Ke(a)?JSON.stringify(a):null;if(/\/gw\/mtop\.youku\.play\.ups\.appinfo\.get\//.test(r)){let n=a.data&&a.data.data;if(n&&typeof n=="object"){let o=!1;if("ad"in n&&(delete n.ad,o=!0),"ykad"in n&&(delete n.ykad,o=!0),o)return JSON.stringify(a)}return null}if(/\/gw\/mtop\.youku\.pisp\.scripts\.get\//.test(r))return Ge(a)?JSON.stringify(a):null;if(/\/gw\/mtop\.youku\.haidai\.lantern\.appconfig\.get\//.test(r)){let n=a.data&&a.data.model&&a.data.model.configInfo&&a.data.model.configInfo.bottomNavigate&&a.data.model.configInfo.bottomNavigate.data;if(n&&Array.isArray(n.bottomTabList)){let o=n.bottomTabList.filter(s=>!Oe(s,t));return o.length>=2&&(n.bottomTabList=o),JSON.stringify(a)}return null}return/\/gw\/mtop\.youku\.columbus\.home\.(query|feed|module)\//.test(r)?Me(a,t)?JSON.stringify(a):null:/\/gw\/mtop\.youku\.columbus\.uc\.query\//.test(r)?We(a,t)?JSON.stringify(a):null:/\/gw\/mtop\.youku\.soku\.yksearch\//.test(r)?Ne(a,t)?JSON.stringify(a):null:/\/gw\/mtop\.youku\.soku\.common\.homeaientrance\.gethit\//.test(r)?(t.sHomeAIIcon||t.sHomeAIBubble)&&a.data&&typeof a.data=="object"?(a.data.hitABTest=!1,JSON.stringify(a)):null:/\/gw\/mtop\.youku\.xspace\.play\.position\.preload\.query\//.test(r)?Fe(a,t)?JSON.stringify(a):null:/\/gw\/mtop\.youku\.columbus\.gateway\.new\.execute\//.test(r)?He(a,t)?JSON.stringify(a):null:/\/gw\/mtop\.youku\.columbus\.ycp\.query\//.test(r)?Ve(a,t)?JSON.stringify(a):null:/\/gw\/mtop\.relationrecommend\.wirelessrecommend\.recommend\//.test(r)&&t.sPreset&&xe()&&a.data&&Array.isArray(a.data.result)&&a.data.result.some(o=>o&&o.extData&&("search_id"in o.extData||"search_word"in o.extData))?(a.data.result=[],JSON.stringify(a)):null}(function(){try{let e=typeof $request<"u"&&$request.url?$request.url:"";if(!e){$({});return}if(e.startsWith(ye)){ve(e);return}let t=te();if(typeof $response>"u"){Ee(e)||$({});return}let a=typeof $response<"u"?$response.body:null;if(!a||typeof a!="string"){$({});return}let n=Je(e,a,t);$(n!==null?{body:n}:{})}catch(e){_.error(e),$({})}})();})();
}

function taobao() {
// 杏九 · https://github.com/xingjiu29/Taobao/blob/e71fa409c4f1f1374a7c29a3c883203f02956e4a/Taobao.js
(function () {

  const isRequestPhase = typeof $response === "undefined" || !$response;
  const url = ($request && $request.url) ? $request.url : "";
  const lowerUrl = url.toLowerCase();

  if (isRequestPhase) {
    if (lowerUrl.includes("mtop.relationrecommend.newfacerecommend.recommend")) {
      const reqBody = ($request && typeof $request.body === "string") ? $request.body : "";
      let decoded = reqBody;
      try {
        if (decoded.includes("%")) decoded = decodeURIComponent(decoded);
      } catch (_) {}
      const nonHomeMatch = decoded.match(/recommend_(?:orderlist|orderdetail|pay_success|collection|cart|my_taobao|waitpay)[a-z0-9_]*/gi);
      if (nonHomeMatch && nonHomeMatch.length > 0) {
        const containers = {};
        const seen = new Set();
        for (let i = 0; i < nonHomeMatch.length; i++) {
          const cid = nonHomeMatch[i];
          if (seen.has(cid)) continue;
          seen.add(cid);
          containers[cid] = {
            base: {
              sections: [],
              pageParams: { isLastPage: "y" },
            },
          };
        }
        $done({
          response: {
            status: 200,
            headers: { "Content-Type": "application/json;charset=UTF-8" },
            body: JSON.stringify({
              api: "mtop.relationrecommend.newfacerecommend.recommend",
              data: { containers },
              ret: ["SUCCESS::调用成功"],
              v: "1.0",
            }),
          },
        });
        return;
      }
    }
    $done({});
    return;
  }

  if (!$response.body) {
    $done({});
    return;
  }

  const toBool = (v, def = true) => {
    if (v === undefined || v === null || v === "") return def;
    if (typeof v === "boolean") return v;
    const s = String(v).toLowerCase().trim();
    return s === "true" || s === "1" || s === "yes" || s === "on";
  };

 const ARG_KEYS = [
    "hide_home_icon_bar",
    "tab_hide_shangou",
    "tab_hide_guobu",
    "tab_hide_double12",
    "tab_hide_fliggy",
    "tab_hide_chuanda",
    "tab_hide_jujia",
    "tab_hide_meishi",
    "tab_hide_shuma",
    "tab_hide_xinpin",
    "tab_hide_yundong",
    "tab_hide_meizhuang",
    "tab_hide_huwai",
    "tab_hide_muying",
    "tab_hide_qiche",
    "tab_hide_yuanchandi",
     "tab_hide_shepin",
    "tab_hide_chaowan",
    "mine_hide_coupon_card",
    "tab_hide_shuangdan",
    "tab_hide_chongwu",
  ];

  function parseArgs() {
    const cfg = {};
    for (const k of ARG_KEYS) cfg[k] = true;
    if (typeof $argument === "undefined" || $argument === null) return cfg;
    if (Array.isArray($argument)) {
      for (let i = 0; i < ARG_KEYS.length && i < $argument.length; i++) {
        cfg[ARG_KEYS[i]] = toBool($argument[i], true);
      }
      return cfg;
    }
    if (typeof $argument === "object") {
      for (const k of ARG_KEYS) {
        if (k in $argument) cfg[k] = toBool($argument[k], true);
      }
      return cfg;
    }
    if (typeof $argument === "string") {
      const trimmed = $argument.trim();
      if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
        const parts = trimmed.slice(1, -1).split(",");
        for (let i = 0; i < ARG_KEYS.length && i < parts.length; i++) {
          cfg[ARG_KEYS[i]] = toBool(parts[i].trim().replace(/^["']|["']$/g, ""), true);
        }
        return cfg;
      }
      if (trimmed.includes("=")) {
        for (const pair of trimmed.split("&")) {
          const idx = pair.indexOf("=");
          if (idx > 0) {
            const k = decodeURIComponent(pair.slice(0, idx).trim());
            const v = decodeURIComponent(pair.slice(idx + 1).trim());
            if (k in cfg) cfg[k] = toBool(v, true);
          }
        }
        return cfg;
      }
    }
    return cfg;
  }

  const CFG = parseArgs();

  function hdrValue(name) {
    const h = (typeof $request !== "undefined" && $request && $request.headers) || {};
    for (const k in h) {
      if (String(k).toLowerCase() === name) return String(h[k] || "");
    }
    return "";
  }
  let IS_GLOBAL_SITE = false;
  try {
    const REGION = hdrValue("x-region-channel").toUpperCase();
    const I18N = hdrValue("x-app-i18n").toUpperCase();
    IS_GLOBAL_SITE = REGION.indexOf("GLOBAL") >= 0 || I18N.indexOf("GLOBAL") >= 0;
  } catch (e) {
    IS_GLOBAL_SITE = false;
  }
  const rawBody = $response.body;

  function utf8ByteLength(str) {
    try {
      return unescape(encodeURIComponent(str)).length;
    } catch (_) {
      let bytes = 0;
      for (let i = 0; i < str.length; i++) {
        const c = str.charCodeAt(i);
        if (c < 0x80) bytes += 1;
        else if (c < 0x800) bytes += 2;
        else if (c >= 0xd800 && c <= 0xdbff) {
          bytes += 4;
          i++;
        } else bytes += 3;
      }
      return bytes;
    }
  }

  function collectText(node, limit = 1600) {
    let out = "";
    function walk(obj, depth) {
      if (!obj || depth > 7 || out.length >= limit) return;
      if (typeof obj === "string") {
        if (obj.length > 0 && obj.length < 240) out += obj + " ";
      } else if (Array.isArray(obj)) {
        const n = Math.min(obj.length, 10);
        for (let i = 0; i < n; i++) {
          walk(obj[i], depth + 1);
          if (out.length >= limit) return;
        }
      } else if (typeof obj === "object") {
        for (const k in obj) {
          out += k + ":";
          walk(obj[k], depth + 1);
          if (out.length >= limit) return;
        }
      }
    }
    walk(node, 0);
    return out;
  }

  function stripStructureKeys(node, removedSet) {
    if (!node || removedSet.size === 0) return node;
    if (Array.isArray(node)) {
      return node
        .filter((el) => !(typeof el === "string" && removedSet.has(el)))
        .map((el) => stripStructureKeys(el, removedSet));
    }
    if (typeof node === "object") {
      const res = {};
      for (const k in node) {
        if (removedSet.has(k)) continue;
        res[k] = stripStructureKeys(node[k], removedSet);
      }
      return res;
    }
    return node;
  }

  function shouldHideCategoryTab(tab) {
    if (!tab || typeof tab !== "object") return false;
    const tid = String(tab.tabId || "").toLowerCase();
    const txt = String(tab.text || "").trim();
    if (tid === "subscribe" || tid === "recommend") return false;
    if (CFG.tab_hide_shangou && (tid === "eleme" || txt.includes("闪购"))) return true;
    if (CFG.tab_hide_guobu && (tid === "zhengfubutie" || txt === "国补")) return true;
    if (CFG.tab_hide_double12 && (txt.includes("双12") || txt.includes("双11") || txt.includes("大促") || tid === "1000000100100614527")) return true;
    if (CFG.tab_hide_fliggy && (tid === "fliggy" || txt === "飞猪")) return true;
    if (CFG.tab_hide_chuanda && (tid === "pindao_0005" || txt === "穿搭")) return true;
    if (CFG.tab_hide_jujia && (tid === "pindao_0002" || txt === "居家")) return true;
    if (CFG.tab_hide_meishi && (tid === "pindao_meishi" || txt === "美食")) return true;
    if (CFG.tab_hide_shuma && (tid === "pindao_0010" || txt === "数码")) return true;
    if (CFG.tab_hide_xinpin && (tid === "newarrival" || txt === "新品")) return true;
    if (CFG.tab_hide_yundong && (tid === "pindao_0004" || txt === "运动")) return true;
    if (CFG.tab_hide_meizhuang && (tid === "pindao_0006" || txt === "美妆")) return true;
    if (CFG.tab_hide_huwai && (tid === "pindao_0003" || txt === "户外")) return true;
    if (CFG.tab_hide_muying && (tid === "pindao_0007" || txt === "母婴")) return true;
    if (CFG.tab_hide_qiche && (tid === "pindao_car" || txt === "汽车")) return true;
    if (CFG.tab_hide_yuanchandi && (tid === "pindao_yuanchandi" || txt === "原产地")) return true;
    if (CFG.tab_hide_shepin && (tid === "pindao_luxury" || txt === "奢品")) return true;
    if (CFG.tab_hide_chaowan && (tid === "pindao_chaowan" || txt === "潮玩")) return true;
    if (CFG.tab_hide_shuangdan && (txt.includes("双旦") || txt.includes("双旦礼遇"))) return true;
    if (CFG.tab_hide_chongwu && (tid.includes("chongwu") || tid.includes("pet") || txt === "宠物")) return true;
    return false;
  }

  function cleanCategoryTab(sec) {
    if (!sec || !sec.content || !sec.content.tabs || typeof sec.content.tabs !== "object") return false;
    const tabs = sec.content.tabs;
    const keys = Object.keys(tabs).sort((a, b) => Number(a) - Number(b));
    const kept = [];
    let removed = false;
    for (const k of keys) {
      const tb = tabs[k];
      if (shouldHideCategoryTab(tb)) {
        removed = true;
      } else {
        kept.push(tb);
      }
    }
    if (!removed) return false;
    const nextTabs = {};
    for (let i = 0; i < kept.length; i++) {
      nextTabs[String(i)] = kept[i];
    }
    sec.content.tabs = nextTabs;
    return true;
  }

  function cleanDXSearchBar(sec) {
    if (!sec || typeof sec !== "object") return false;
    let changed = false;
    if (sec.content && sec.content.searchText && typeof sec.content.searchText === "object") {
      const st = sec.content.searchText;
      for (const k in st) {
        const item = st[k];
        if (!item || typeof item !== "object") continue;
        if (typeof item.displayText === "string" && item.displayText.length > 0) {
          item.displayText = "";
          changed = true;
        }
        if (typeof item.searchText === "string" && item.searchText.length > 0) {
          item.searchText = "";
          changed = true;
        }
        if (typeof item.searchTextConfig === "string" && item.searchTextConfig.length > 2) {
          item.searchTextConfig = "{}";
          changed = true;
        }
      }
    }
    function walkClean(obj, depth) {
      if (!obj || depth > 7 || typeof obj !== "object") return;
      if (Array.isArray(obj)) {
        for (let i = 0; i < obj.length; i++) walkClean(obj[i], depth + 1);
        return;
      }
      for (const k in obj) {
        const lk = k.toLowerCase();
        if (lk === "displaytext" || lk === "defaultword" || lk === "placeholder" ||
            lk === "showtext" || lk === "hint" || lk === "shadeword" || lk === "tagtext") {
          if (typeof obj[k] === "string" && obj[k].length > 0) {
            obj[k] = "";
            changed = true;
          }
        } else if (typeof obj[k] === "object") {
          walkClean(obj[k], depth + 1);
        }
      }
    }
    walkClean(sec, 0);
    return changed;
  }

  function isIntlSection(sec) {
    const t = String(((sec && sec.template && sec.template.name) || "")).toLowerCase();
    return t.indexOf("homeintl") >= 0 || t.indexOf("_intl") >= 0;
  }

  function clearHotWordsDeep(node, depth) {
    if (!node || depth > 14 || typeof node !== "object") return false;
    let changed = false;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        if (clearHotWordsDeep(node[i], depth + 1)) changed = true;
      }
      return changed;
    }
    for (const k in node) {
      const v = node[k];
      const lk = k.toLowerCase();
      if (typeof v === "string") {
        if ((lk === "searchtext" || lk === "displaytext") && v.length > 0) {
          node[k] = "";
          changed = true;
        }
      } else if (v && typeof v === "object") {
        if (clearHotWordsDeep(v, depth + 1)) changed = true;
      }
    }
    return changed;
  }

  function cleanIntlTabBar(sec) {
    const sub = sec && sec.subSection;
    const tb = sub && sub.tabBar;
    const items = tb && tb.item;
    if (!items || typeof items !== "object" || Array.isArray(items)) return false;
    const keys = Object.keys(items).sort((a, b) => Number(a) - Number(b));
    const kept = [];
    let changed = false;
    for (const k of keys) {
      const it = items[k];
      const c = (it && it.content) || {};
      const title = String(c.title || c.selectTitle || "");
      const biz = String(c.bizCode || "").toLowerCase();
      const keep =
        title.includes("推荐") ||
        title.includes("关注") ||
        biz.includes("tuijian") ||
        biz.includes("subscribe");
      if (keep) kept.push(it);
      else changed = true;
    }
    if (!changed) return false;
    const next = {};
    for (let i = 0; i < kept.length; i++) next[String(i)] = kept[i];
    tb.item = next;
    return true;
  }

  function cleanIntlSearchBar(sec) {
    const sub = sec && sec.subSection;
    if (!sub) return false;
    let changed = false;
    const tuijian = sub.intl_tuijian;
    if (tuijian && tuijian.subSection && tuijian.subSection.searchBox) {
      if (clearHotWordsDeep(tuijian.subSection.searchBox, 0)) changed = true;
    }
    for (const k in sub) {
      if (k === "tabBar") continue;
      const node = sub[k];
      if (node && typeof node === "object" && node.subSection && node.subSection.searchBox) {
        if (clearHotWordsDeep(node.subSection.searchBox, 0)) changed = true;
      }
    }
    return changed;
  }

  function isHomeJunkSection(sec) {
    if (!sec || typeof sec !== "object") return false;
    const bc = String(sec.sectionBizCode || "").toLowerCase();
    if (bc === "categorytab" || bc === "dxsearchbar" || bc === "mainandsubseparator") return false;

    const tplName = String((sec.template && sec.template.name) || "").toLowerCase();
    if (tplName.includes("wind_vane") || tplName.includes("rank_card") || tplName.includes("billboard") || tplName.includes("feedback_collection")) return true;

    // Tmall super brand day / member day feed cards:
    // template=recommend_m_r_item_common_ip_image_2024, feedsType=MARKET_ACTIVITY,
    // x_object_type=xinxiliu_ip. They come with x_ad=0, so the old isGuessItem
    // check (which looks for x_ad=1) missed them.
    if (tplName.includes("item_common_ip_image") || tplName.includes("marketing_ip_card")) return true;
    const feedsType = String(
      (sec.args && sec.args.utLogMapEdge && sec.args.utLogMapEdge.feedsType) || ""
    ).toUpperCase();
    if (feedsType === "MARKET_ACTIVITY") return true;

    if (bc.includes("ad_") || bc.includes("_ad") || bc.includes("brand_banner") || bc.includes("marketing_card") || bc.includes("rank") || bc.includes("billboard")) return true;
    if (CFG.hide_home_icon_bar && (bc.includes("icon_and_miniapp") || bc.includes("kingkong") || bc.includes("icon_slider"))) {
      return true;
    }
    if (bc.includes("recommend_gongge") || bc.includes("gongge_uone") || bc.includes("gongge") ||
        bc.includes("zhuhuichang") || bc.includes("recommend_zhengshi") ||
        bc.includes("huichang") || bc.includes("coupon") ||
        bc.includes("bottomfloat") || bc.includes("poplayer") || bc.includes("floatbar")) {
      return true;
    }

    const isGuessItem = bc.startsWith("home_") && bc.includes("guess");
    const s = collectText(sec, isGuessItem ? 600 : 1200);
    if (s.includes("热销榜") && s.includes("好评榜")) return true;
    if (s.includes("你可能喜欢：") || s.includes("你可能喜欢:")) return true;
    if (isGuessItem) {
      if (s.includes("\"x_ad\":\"1\"") || (s.includes("TMALL") && !s.includes("¥") && !s.includes("￥") && !s.includes("已售"))) return true;
      return false;
    }

    if (s.includes("已售") || s.includes("人付款") || s.includes("人收货")) return false;
    if ((s.includes("淘宝直播") && (s.includes("淘宝秒杀") || s.includes("百亿补贴") || s.includes("直播有好价"))) ||
        s.includes("频道专享红包") ||
        (s.includes("消费券") && (s.includes("去使用") || s.includes("立即使用") || s.includes("仅剩") || s.includes("待使用") || s.includes("叠加"))) ||
        (s.includes("立即使用") && (s.includes("¥") || s.includes("￥"))) ||
        s.includes("外卖红包")) {
      return true;
    }
    return false;
  }

  function rewriteNewDetailUrl(u) {
    if (typeof u !== "string") return null;
    if (!u.includes("newdetail.taobao.com")) return null;
    const m = u.match(/(?:[?&])(?:id|itemid|item_id)=(\d+)/i);
    if (!m) return null;
    return "https://item.taobao.com/item.htm?id=" + m[1];
  }

  function rewriteNewDetailInNode(node, depth) {
    if (!node || depth > 8 || typeof node !== "object") return false;
    let changed = false;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        if (rewriteNewDetailInNode(node[i], depth + 1)) changed = true;
      }
      return changed;
    }
    for (const k in node) {
      const v = node[k];
      if (typeof v === "string" && (k === "targetUrl" || k === "url") && v.includes("newdetail.taobao.com")) {
        const next = rewriteNewDetailUrl(v);
        if (next) {
          node[k] = next;
          changed = true;
        }
      } else if (v && typeof v === "object") {
        if (rewriteNewDetailInNode(v, depth + 1)) changed = true;
      }
    }
    return changed;
  }

  function stripHomeSplash(node) {
    if (!node || typeof node !== "object") return false;
    let changed = false;
    const tvs = node.topViewSplashSection;
    if (tvs && typeof tvs === "object") {
      if (Array.isArray(tvs.sections) && tvs.sections.length > 0) {
        tvs.sections = [];
        changed = true;
      }
      if (tvs.sectionList && Array.isArray(tvs.sectionList) && tvs.sectionList.length > 0) {
        tvs.sectionList = [];
        changed = true;
      }
      if (tvs.subSection && typeof tvs.subSection === "object" && Object.keys(tvs.subSection).length > 0) {
        tvs.subSection = {};
        changed = true;
      }
    }
    return changed;
  }

  function purifyHomeJson(root) {
    let changed = false;
    const hasNewDetail = rawBody.includes("newdetail.taobao.com");
    if (root && root.data && root.data.containers && typeof root.data.containers === "object") {
      const conts = root.data.containers;
      for (const ck in conts) {
        const cobj = conts[ck];
        if (!cobj || typeof cobj !== "object") continue;
        for (const branch of ["base", "delta"]) {
          const b = cobj[branch];
          if (!b || typeof b !== "object") continue;
          if (stripHomeSplash(b)) changed = true;
          if (Array.isArray(b.homePagePopDatas) && b.homePagePopDatas.length > 0) {
            b.homePagePopDatas = [];
            changed = true;
          }
          for (const pk of ["popDatas", "popData", "floatBar", "bottomBar", "couponFloat", "poplayer", "overlays"]) {
            if (b[pk]) {
              delete b[pk];
              changed = true;
            }
          }
          if (b.ext && typeof b.ext === "object") {
            if (b.ext.hasCouponSectionBizCode) {
              delete b.ext.hasCouponSectionBizCode;
              changed = true;
            }
            for (const ek in b.ext) {
              if (ek.endsWith("BackHomeExtPop") && b.ext[ek] !== "false") {
                b.ext[ek] = "false";
                changed = true;
              }
            }
          }
          if (IS_GLOBAL_SITE) {
            try {
              var pp = b.passParams;
              if (pp && typeof pp === "object" && pp["tabbar#list"]) {
                if (typeof pp["tabbar#list"] === "string" && pp["tabbar#list"].length > 2) {
                  pp["tabbar#list"] = "[]";
                  changed = true;
                } else if (Array.isArray(pp["tabbar#list"]) && pp["tabbar#list"].length > 0) {
                  pp["tabbar#list"] = [];
                  changed = true;
                }
              }
            } catch (e) {}
          }
          if (!Array.isArray(b.sections)) continue;
          const next = [];
          for (let i = 0; i < b.sections.length; i++) {
            const sec = b.sections[i];
            const bc = String((sec && sec.sectionBizCode) || "").toLowerCase();
            let intlSec = false;
            try { intlSec = IS_GLOBAL_SITE && isIntlSection(sec); } catch (e) { intlSec = false; }
            if (intlSec && (bc === "bigsales" || bc.indexOf("bigsales") === 0)) {
              changed = true;
              continue;
            }
            if (intlSec && (bc === "newbox" || bc.indexOf("newbox") === 0)) {
              changed = true;
              continue;
            }
            if (
              intlSec &&
              (bc.indexOf("icon_convert_slide") === 0 ||
                bc.indexOf("icon_slider") >= 0 ||
                bc.indexOf("slider_icons") >= 0)
            ) {
              changed = true;
              continue;
            }
            if (bc === "categorytab") {
              if (cleanCategoryTab(sec)) changed = true;
              next.push(sec);
              continue;
            }
            if (bc === "dxsearchbar" || bc.includes("searchbar")) {
              if (cleanDXSearchBar(sec)) changed = true;
              if (intlSec) {
                try {
                  if (cleanIntlTabBar(sec)) changed = true;
                  if (cleanIntlSearchBar(sec)) changed = true;
                } catch (e) {}
              }
              next.push(sec);
              continue;
            }
            if (isHomeJunkSection(sec)) {
              changed = true;
              continue;
            }
            if (hasNewDetail && rewriteNewDetailInNode(sec, 0)) changed = true;
            next.push(sec);
          }
          b.sections = next;
        }
        if (stripHomeSplash(cobj)) changed = true;
        if (cobj.ext && typeof cobj.ext === "object") {
          for (const ek of ["pop", "pops", "popData", "floatBar", "bottomBar", "couponFloat", "poplayer", "overlays"]) {
            if (cobj.ext[ek]) {
              delete cobj.ext[ek];
              changed = true;
            }
          }
        }
      }
    }
    if (root && root.data && typeof root.data === "object") {
      if (stripHomeSplash(root.data)) changed = true;
      for (const k of ["pop", "pops", "popData", "floatBar", "bottomBar", "couponFloat", "poplayer", "overlays"]) {
        if (root.data[k]) {
          delete root.data[k];
          changed = true;
        }
      }
    }
    return changed;
  }

  function isBlockedMineModuleName(name) {
    if (!name) return false;
    const ln = String(name).toLowerCase();
    return (
      ln.includes("gameepoch") ||
      ln === "gamemodule" ||
      (CFG.mine_hide_coupon_card && ln.includes("couponcard")) ||
      ln.includes("basementtip") ||
      ln.includes("recommend") ||
      ln.includes("guessyoulike") ||
      ln.includes("community")
    );
  }

  function stripGuideBarsRecursive(obj, depth) {
    if (!obj || depth > 6 || typeof obj !== "object") return false;
    let changed = false;
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        if (stripGuideBarsRecursive(obj[i], depth + 1)) changed = true;
      }
      return changed;
    }
    for (const k of Object.keys(obj)) {
      const lk = k.toLowerCase();
      if (lk === "guidebars" || lk === "topguide" || lk === "bottomguide" || lk === "guidebar" || lk === "noticebar") {
        if (Array.isArray(obj[k]) && obj[k].length > 0) {
          obj[k] = [];
          changed = true;
        } else if (obj[k] && !Array.isArray(obj[k])) {
          delete obj[k];
          changed = true;
        }
      } else if (typeof obj[k] === "object") {
        if (stripGuideBarsRecursive(obj[k], depth + 1)) changed = true;
      }
    }
    return changed;
  }

  function purifyMineJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;

    if (d.pagebackContext && Array.isArray(d.pagebackContext.components)) {
      const before = d.pagebackContext.components.length;
      d.pagebackContext.components = d.pagebackContext.components.filter((c) => !isBlockedMineModuleName(c));
      if (d.pagebackContext.components.length !== before) changed = true;
    }

    if (Array.isArray(d.hierarchy)) {
      const nextHierarchy = [];
      for (let i = 0; i < d.hierarchy.length; i++) {
        const group = d.hierarchy[i];
        if (Array.isArray(group)) {
          const filtered = group.filter((m) => {
            const mn = typeof m === "string" ? m : ((m && (m.moduleName || m.name)) || "");
            return !isBlockedMineModuleName(mn);
          });
          if (filtered.length !== group.length) changed = true;
          if (filtered.length > 0) nextHierarchy.push(filtered);
        } else {
          const mn = typeof group === "string" ? group : ((group && (group.moduleName || group.name)) || "");
          if (isBlockedMineModuleName(mn)) {
            changed = true;
          } else {
            nextHierarchy.push(group);
          }
        }
      }
      if (nextHierarchy.length !== d.hierarchy.length) changed = true;
      d.hierarchy = nextHierarchy;
    }

    if (d.hierarchyData && typeof d.hierarchyData === "object") {
      const hd = d.hierarchyData;

      if (hd.basementTip && hd.basementTip.fields && hd.basementTip.fields.nativeBasementData) {
        const nbd = hd.basementTip.fields.nativeBasementData;
        if (Array.isArray(nbd.dataList) && nbd.dataList.length > 0) {
          nbd.dataList = [];
          changed = true;
        }
      }

      for (const k of Object.keys(hd)) {
        const lk = k.toLowerCase();
        const mod = hd[k];

        if (!CFG.mine_hide_coupon_card && lk.includes("couponcard")) continue;

        if (isBlockedMineModuleName(k)) {
          delete hd[k];
          changed = true;
          continue;
        }

        if ((lk === "headermodule" || lk.includes("benefitmodule")) && mod && mod.fields && typeof mod.fields === "object") {
          if (stripGuideBarsRecursive(mod.fields, 0)) changed = true;
          continue;
        }

        const txt = collectText(mod, 900);
        if (txt.includes("我的订单") || txt.includes("待付款") || txt.includes("待收货")) continue;
        if (txt.includes("快递") && txt.includes("收藏") && txt.includes("足迹")) continue;
        if (txt.includes("游戏中心") || txt.includes("试用领取") || txt.includes("天天领现金") ||
            txt.includes("芭芭农场") || txt.includes("成就中心") ||
            (CFG.mine_hide_coupon_card && (txt.includes("领券中心") || txt.includes("店铺优惠券") || txt.includes("百亿补贴红包") || txt.includes("去领取"))) ||
            txt.includes("猜你喜欢") || txt.includes("社区广场")) {
          delete hd[k];
          changed = true;
        }
      }
    }

    if (d.global && typeof d.global === "object") {
      if (d.global.secScreen) { delete d.global.secScreen; changed = true; }
      if (d.global.secondFloor) { delete d.global.secondFloor; changed = true; }
      if (d.global.basement) { delete d.global.basement; changed = true; }
      if (d.global.basementConfig) { delete d.global.basementConfig; changed = true; }
      if (d.global.recommend) { delete d.global.recommend; changed = true; }
    }

    if (d.data && typeof d.data === "object") {
      const removed = new Set();
      for (const k in d.data) {
        const lk = k.toLowerCase();
        if (lk.includes("order") || lk.includes("header") || lk.includes("user") || lk.includes("tool")) continue;
        if (!CFG.mine_hide_coupon_card && lk.includes("couponcard")) continue;
        try {
          if (
            IS_GLOBAL_SITE &&
            (lk.indexOf("promotioncardmodule") === 0 || lk.indexOf("appmodule") === 0)
          ) {
            delete d.data[k];
            removed.add(k);
            changed = true;
            continue;
          }
        } catch (e) {}
        const txt = collectText(d.data[k], 700);
        if (isBlockedMineModuleName(k) || txt.includes("游戏中心") || txt.includes("试用领取") ||
            txt.includes("芭芭农场") ||
            (CFG.mine_hide_coupon_card && (txt.includes("领券中心") || txt.includes("店铺优惠券") || txt.includes("百亿补贴红包"))) ||
            txt.includes("消费券待使用") ||
            txt.includes("猜你喜欢") || txt.includes("社区广场")) {
          delete d.data[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && d.hierarchy && d.hierarchy.structure) {
        d.hierarchy.structure = stripStructureKeys(d.hierarchy.structure, removed);
      }
    }

    return changed;
  }

  function purifyCartJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;
    if (d.global && d.global.controlParas && typeof d.global.controlParas === "object") {
      const cp = d.global.controlParas;
      if (cp.recomm && cp.recomm.num !== 0) {
        cp.recomm.num = 0;
        changed = true;
      }
      if (cp.itemRecommendUrl) {
        cp.itemRecommendUrl = "";
        changed = true;
      }
    }
    const compMap = (d.data && typeof d.data === "object") ? d.data : null;
    if (compMap) {
      const removed = new Set();
      for (const k in compMap) {
        const lk = k.toLowerCase();
        if (lk.startsWith("item_") || lk.startsWith("shop_") || lk.startsWith("submit") ||
            lk.startsWith("header") || lk.startsWith("tab") || lk.startsWith("footer") ||
            lk.startsWith("bundle") || lk.startsWith("group")) continue;
        const txt = collectText(compMap[k], 700);
        if (lk.includes("banner") || lk.includes("coupon") || lk.includes("notice") || lk.includes("tip") ||
            lk.includes("recommend") || lk.includes("guess") ||
            txt.includes("券待领取") || txt.includes("家电数码券") ||
            (txt.includes("领") && txt.includes("元") && txt.includes("券"))) {
          if (txt.includes("结算") || txt.includes("全选") || txt.includes("合计") || txt.includes("购物车竟然是空的")) continue;
          delete compMap[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && d.hierarchy && d.hierarchy.structure) {
        d.hierarchy.structure = stripStructureKeys(d.hierarchy.structure, removed);
      }
    }
    return changed;
  }

  function handleSSEBody(bodyText, handler, quickFilter) {
    const lineSep = bodyText.includes("\r\n") ? "\r\n" : "\n";
    const blockSep = lineSep + lineSep;
    const blocks = bodyText.split(blockSep);
    let anyChanged = false;
    let trailerIdx = -1;

    for (let i = 0; i < blocks.length; i++) {
      const blk = blocks[i];
      if (!blk) continue;
      if (blk.includes("event: trailer") || blk.includes("event:trailer")) {
        trailerIdx = i;
        continue;
      }
      const lines = blk.split(lineSep);
      for (let j = 0; j < lines.length; j++) {
        if (lines[j].startsWith("data:")) {
          const jsonStr = lines[j].slice(5).trim();
          if (jsonStr.startsWith("{")) {
            if (quickFilter && !quickFilter(jsonStr)) continue;
            try {
              const obj = JSON.parse(jsonStr);
              if (handler(obj)) {
                lines[j] = "data: " + JSON.stringify(obj);
                anyChanged = true;
              }
            } catch (_) {}
          }
        }
      }
      blocks[i] = lines.join(lineSep);
    }

    if (!anyChanged) return null;

    if (trailerIdx >= 0) {
      const beforeTrailer = blocks.slice(0, trailerIdx).join(blockSep) + blockSep;
      const newByteLen = utf8ByteLength(beforeTrailer);
      const tLines = blocks[trailerIdx].split(lineSep);
      for (let j = 0; j < tLines.length; j++) {
        if (tLines[j].startsWith("data:")) {
          const tStr = tLines[j].slice(5).trim();
          try {
            const tObj = JSON.parse(tStr);
            if (tObj && typeof tObj["x-bin-length"] !== "undefined") {
              tObj["x-bin-length"] = String(newByteLen);
              tLines[j] = "data: " + JSON.stringify(tObj);
            }
          } catch (_) {}
        }
      }
      blocks[trailerIdx] = tLines.join(lineSep);
    }

    return blocks.join(blockSep);
  }

  function processSingleJson(handler) {
    try {
      const root = JSON.parse(rawBody);
      if (handler(root)) {
        $done({ body: JSON.stringify(root) });
        return true;
      }
    } catch (_) {}
    return false;
  }

  if (lowerUrl.includes("mtop.taobao.wireless.home.awesome.recommend")) {
    try {
      const root = JSON.parse(rawBody);
      if (root && root.data && root.data.containers && typeof root.data.containers === "object") {
        let changed = false;
        for (const ck in root.data.containers) {
          const lck = ck.toLowerCase();
          if (lck.includes("cart") || lck.includes("orderlist") || lck.includes("orderdetail") ||
              lck.includes("pay_success") || lck.includes("collection") || lck.includes("my_taobao") ||
              lck.includes("waitpay") || lck.includes("order")) {
            const c = root.data.containers[ck];
            if (c && c.base) {
              c.base.sections = [];
              if (c.base.pageParams) c.base.pageParams.isLastPage = "y";
              changed = true;
            }
            if (c && c.delta) {
              c.delta.sections = [];
              changed = true;
            }
          }
        }
        if (changed) {
          $done({ body: JSON.stringify(root) });
          return;
        }
      }
    } catch (_) {}
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.wireless.home.") || lowerUrl.includes("newface.awesome") || lowerUrl.includes("newface.stream")) {
    if (rawBody.startsWith("id:") || rawBody.includes("\nevent:") || rawBody.includes("\r\nevent:")) {
      const out = handleSSEBody(rawBody, purifyHomeJson);
      if (out) { $done({ body: out }); return; }
    } else {
      if (processSingleJson(purifyHomeJson)) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.reborn.mclaren") ||
      lowerUrl.includes("mtop.taobao.mclaren.menue") ||
      lowerUrl.includes("mtop.taobao.volvo.mytaobao")) {
    if (rawBody.startsWith("id:") || rawBody.includes("\nevent:") || rawBody.includes("\r\nevent:")) {
      const out = handleSSEBody(rawBody, purifyMineJson);
      if (out) { $done({ body: out }); return; }
    } else {
      if (processSingleJson(purifyMineJson)) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.trade.query.bag") || lowerUrl.includes("mtop.trade.update.bag")) {
    if (processSingleJson(purifyCartJson)) return;
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.relationrecommend.newfacerecommend.recommend")) {
    if (rawBody.includes("recommend_orderlist") || rawBody.includes("recommend_orderdetail") ||
        rawBody.includes("recommend_pay_success") || rawBody.includes("recommend_collection") ||
        rawBody.includes("recommend_cart") || rawBody.includes("recommend_my_taobao") ||
        rawBody.includes("recommend_waitpay") || rawBody.includes("recommend_order")) {
      if (processSingleJson((root) => {
        if (!root || !root.data || !root.data.containers || typeof root.data.containers !== "object") return false;
        let changed = false;
        for (const ck of Object.keys(root.data.containers)) {
          const lck = ck.toLowerCase();
          if (lck.includes("orderlist") || lck.includes("orderdetail") ||
              lck.includes("pay_success") || lck.includes("collection") ||
              lck.includes("cart") || lck.includes("my_taobao") ||
              lck.includes("waitpay") || lck.includes("order")) {
            const c = root.data.containers[ck];
            if (c && c.base) {
              c.base.sections = [];
              if (c.base.pageParams) c.base.pageParams.isLastPage = "y";
              changed = true;
            }
            if (c && c.delta) {
              c.delta.sections = [];
              changed = true;
            }
          }
        }
        return changed;
      })) return;
    }
    if (rawBody.includes("newdetail.taobao.com") || rawBody.includes("你可能喜欢")) {
      if (processSingleJson((root) => {
        let changed = rewriteNewDetailInNode(root, 0);
        if (root && root.data && root.data.containers && typeof root.data.containers === "object") {
          for (const ck in root.data.containers) {
            const c = root.data.containers[ck];
            if (!c) continue;
            for (const br of ["base", "delta"]) {
              if (c[br] && Array.isArray(c[br].sections)) {
                const before = c[br].sections.length;
                c[br].sections = c[br].sections.filter((sec) => {
                  const t = collectText(sec, 600);
                  return !(t.includes("你可能喜欢：") || t.includes("你可能喜欢:"));
                });
                if (c[br].sections.length !== before) changed = true;
              }
            }
          }
        }
        return changed;
      })) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.relationrecommend.wirelessrecommend.recommend/2.0/")) {
    if (rawBody.includes("hintq_rolling")) {
      if (processSingleJson((root) => {
        if (root && root.data && root.data.result && root.data.result.result && Array.isArray(root.data.result.result.hintq_rolling)) {
          if (root.data.result.result.hintq_rolling.length > 0) {
            root.data.result.result.hintq_rolling = [];
            return true;
          }
        }
        return false;
      })) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.relationrecommend.wirelessrecommend.recommend/1.0/")) {
    if (rawBody.includes("searchdoor")) {
      if (processSingleJson((root) => {
        if (!root || !root.data || !Array.isArray(root.data.result)) return false;
        let changed = false;
        for (const item of root.data.result) {
          if (item && Array.isArray(item.searchdoor)) {
            const before = item.searchdoor.length;
            item.searchdoor = item.searchdoor.filter((sd) => {
              const tt = String((sd && sd.tItemType) || "").toLowerCase();
              return tt.includes("history");
            });
            if (item.searchdoor.length !== before) changed = true;
          }
        }
        return changed;
      })) return;
    }
    if (rawBody.includes("看了又看")) {
      if (processSingleJson((root) => {
        if (!root || !root.data || typeof root.data !== "object") return false;
        root.data.result = [];
        root.data.data = {};
        return true;
      })) return;
    }
    $done({});
    return;
  }

  function purifyDetailStackData(stData) {
    if (!stData || typeof stData !== "object") return false;
    let changed = false;

    if (stData.global && stData.global.data && typeof stData.global.data === "object") {
      const gd = stData.global.data;
      if ("detail3FloatView" in gd) {
        delete gd.detail3FloatView;
        changed = true;
      }
      if (gd.skuV3Data && typeof gd.skuV3Data === "object") {
        const sv3 = gd.skuV3Data;
        const sdata = sv3.data;
        if (sdata && typeof sdata === "object") {
          const removed = new Set();
          for (const k of Object.keys(sdata)) {
            const lk = k.toLowerCase();
            const comp = sdata[k];
            const tp = String((comp && comp.type) || "").toLowerCase();
            if (lk === "skunewusp" || lk === "usp" || lk === "uspcard" || lk === "retrievebubble" ||
                tp.includes("carousel_overlay") || tp.includes("newbuy_carousel") || tp.includes("close_retention_bubble")) {
              delete sdata[k];
              removed.add(k);
              changed = true;
            }
          }
          if (removed.size > 0 && sv3.hierarchy && sv3.hierarchy.structure) {
            sv3.hierarchy.structure = stripStructureKeys(sv3.hierarchy.structure, removed);
          }
        }
      }
    }

    if (stData.data && typeof stData.data === "object") {
      const compMap = stData.data;
      const gt = compMap.detail4GoodsTag;
      if (gt && gt.fields && Array.isArray(gt.fields.tags)) {
        const before = gt.fields.tags.length;
        gt.fields.tags = gt.fields.tags.filter((el) => {
          if (!el || typeof el !== "object") return true;
          if (el.type === "itemAddCartPopulation") return false;
          if (el.actionParams && el.actionParams.selectData && el.actionParams.selectData.exParams &&
              el.actionParams.selectData.exParams.bizChannel === "DetailSP") return false;
          return true;
        });
        if (gt.fields.tags.length !== before) changed = true;
      }
      const removed = new Set();
      for (const k of Object.keys(compMap)) {
        const lk = k.toLowerCase();
        const comp = compMap[k];
        const tp = String((comp && comp.type) || "").toLowerCase();
        if (lk === "skunewusp" || lk === "detail3floatview" || tp.includes("carousel_overlay")) {
          delete compMap[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && stData.hierarchy && stData.hierarchy.structure) {
        stData.hierarchy.structure = stripStructureKeys(stData.hierarchy.structure, removed);
      }
    }

    return changed;
  }

  function purifyDetailJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    if (Array.isArray(root.data.apiStack)) {
      for (let i = 0; i < root.data.apiStack.length; i++) {
        const item = root.data.apiStack[i];
        if (item && item.data && purifyDetailStackData(item.data)) changed = true;
      }
    }
    if (purifyDetailStackData(root.data)) changed = true;
    return changed;
  }

  function purifyNewBuyJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;
    const compMap = (d.data && typeof d.data === "object") ? d.data : null;
    if (compMap) {
      const removed = new Set();
      for (const k of Object.keys(compMap)) {
        const lk = k.toLowerCase();
        if (lk.startsWith("item_") || lk.startsWith("shop_") || lk.startsWith("submit") ||
            lk.startsWith("payment") || lk.startsWith("address") || lk.startsWith("delivery") || lk.startsWith("sku")) continue;
        const comp = compMap[k];
        const tp = String((comp && comp.type) || "").toLowerCase();
        if (lk === "uspcard" || lk === "usp" || lk === "skunewusp" || lk === "retrievebubble" ||
            lk === "conditionsalecard" || lk.includes("conditionsalecard") ||
            lk.includes("buyoneitemswindow") || lk.includes("buyonebusiness") ||
            lk.includes("tiesale") || lk.includes("shunshoumai") ||
            tp.includes("newbuy_carousel") || tp.includes("sku_v3_carousel_overlay") ||
            tp.includes("close_retention_bubble") || tp.includes("tie_sale") || tp.includes("buyone") ||
            tp.includes("usp") || tp.includes("retention")) {
          delete compMap[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && d.hierarchy && d.hierarchy.structure) {
        d.hierarchy.structure = stripStructureKeys(d.hierarchy.structure, removed);
      }
    }
    return changed;
  }

  function cleanFlashBuySearch(obj, depth) {
    if (!obj || depth > 7 || typeof obj !== "object") return false;
    let changed = false;
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        if (cleanFlashBuySearch(obj[i], depth + 1)) changed = true;
      }
      return changed;
    }
    if (typeof obj.searchText === "string" && typeof obj.showText === "string" && obj.showText.length > 0) {
      obj.searchText = "";
      obj.showText = "";
      changed = true;
    }
    for (const k in obj) {
      if (obj[k] && typeof obj[k] === "object") {
        if (cleanFlashBuySearch(obj[k], depth + 1)) changed = true;
      }
    }
    return changed;
  }

  function purifyFlashBuyJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;
    const compMap = (d.data && typeof d.data === "object") ? d.data : null;
    if (compMap) {
      const removed = new Set();
      for (const k of Object.keys(compMap)) {
        const lk = k.toLowerCase();
        if (lk.includes("search") || lk.includes("header")) {
          if (cleanFlashBuySearch(compMap[k], 0)) changed = true;
          continue;
        }
        if (lk === "miniapp_xsd_kingkong_new" || lk.includes("kingkong") || lk.includes("filter") || lk.includes("tab")) continue;
        if (lk === "frontend_float_template" || lk === "miniapp_xsd_super_subsidy_new" ||
            lk === "channel_banner_scene" || lk.includes("float_template") ||
            lk.includes("super_subsidy") || lk.includes("lowprice") || lk.includes("low_price") ||
            lk.includes("popup") || lk.includes("pop_banner") || (lk.includes("banner") && !lk.includes("shop"))) {
          delete compMap[k];
          removed.add(k);
          changed = true;
          continue;
        }
        if (lk.includes("shop_list") && compMap[k] && compMap[k].fields && typeof compMap[k].fields === "object") {
          const f = compMap[k].fields;
          const arrKeys = [];
          if (Array.isArray(f.list)) arrKeys.push("list");
          if (Array.isArray(f.items)) arrKeys.push("items");
          if (arrKeys.length > 0) {
            for (const ak of arrKeys) {
              const before = f[ak].length;
              f[ak] = f[ak].filter((item) => {
                const it = collectText(item, 700);
                if (it.includes("天天抽15元") || it.includes("免单红包") || it.includes("考试季") || it.includes("超低价精选")) return false;
                const ibc = String((item && item.bizCode) || "").toLowerCase();
                if (ibc === "banner" || ibc.includes("recommend_banner")) return false;
                const cl = item && item.fields && item.fields.contentList;
                if (Array.isArray(cl)) {
                  for (const c of cl) {
                    if (c && c.feedbackDTO &&
                        String(c.feedbackDTO.spaceCode || "").toUpperCase() === "ALSC_ELEINDEX_RECOMMEND_BANNER") return false;
                  }
                }
                const selfs = item && item.Self;
                if (Array.isArray(selfs)) {
                  let banner = false;
                  let shop = false;
                  for (const x of selfs) {
                    const b = String((x && x.bizCode) || "").toLowerCase();
                    if (b === "banner") banner = true;
                    if (b.includes("shop") || b.includes("coupon") || b.includes("cell")) shop = true;
                  }
                  if (banner && !shop) return false;
                }
                return true;
              });
              if (f[ak].length !== before) changed = true;
            }
            continue;
          }
        }
        const txt = collectText(compMap[k], 700);
        if (txt.includes("起送") && txt.includes("月售")) continue;
        if (txt.includes("今日免单") || txt.includes("天天抽15元") || txt.includes("免单红包") ||
            txt.includes("超低价精选") || txt.includes("换季感冒") || txt.includes("流感发烧") ||
            txt.includes("领流感守护券") || (txt.includes("爆品团") && txt.includes("免凑单"))) {
          delete compMap[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && d.hierarchy && d.hierarchy.structure) {
        d.hierarchy.structure = stripStructureKeys(d.hierarchy.structure, removed);
      }
    }
    if (Array.isArray(d.sections)) {
      const before = d.sections.length;
      d.sections = d.sections.filter((sec) => {
        const txt = collectText(sec, 600);
        if (txt.includes("起送") && txt.includes("月售")) return true;
        if (txt.includes("今日免单") || txt.includes("天天抽15元") || txt.includes("免单红包") ||
            txt.includes("超低价精选") || txt.includes("换季感冒") || txt.includes("流感发烧") ||
            (txt.includes("爆品团") && txt.includes("免凑单"))) {
          return false;
        }
        return true;
      });
      if (d.sections.length !== before) changed = true;
    }
    return changed;
  }

  function purifyMessagesJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;
    if (Array.isArray(d.model)) {
      const before = d.model.length;
      d.model = d.model.filter((m) => {
        if (!m || typeof m !== "object") return true;
        const name = String(m.name || "");
        const desc = String(m.description || "");
        const oriId = String(m.oriId || "");
        const bt = String(m.bizType || "");
        if (oriId === "1770349410617" || bt === "20441" || name.includes("AI购物助手") || name.includes("AI助手") || desc.includes("千问Agent")) {
          return false;
        }
        return true;
      });
      if (d.model.length !== before) changed = true;
    }
    if (Array.isArray(d.dataProtocols)) {
      const before = d.dataProtocols.length;
      d.dataProtocols = d.dataProtocols.filter((p) => {
        const txt = collectText(p, 600);
        if (txt.includes("1770349410617") || txt.includes("20441") || txt.includes("AI购物助手") || txt.includes("AI助手")) {
          return false;
        }
        return true;
      });
      if (d.dataProtocols.length !== before) changed = true;
    }
    if (d.serverStatus && typeof d.serverStatus.platformCrowdConfig === "string") {
      try {
        const cfg = JSON.parse(d.serverStatus.platformCrowdConfig);
        if (cfg && Array.isArray(cfg.skeleton)) {
          const before = cfg.skeleton.length;
          cfg.skeleton = cfg.skeleton.filter((sk) => {
            const t = collectText(sk, 400);
            return !(t.includes("AI助手") || t.includes("AI购物助手") || t.includes("20441"));
          });
          if (cfg.skeleton.length !== before) {
            d.serverStatus.platformCrowdConfig = JSON.stringify(cfg);
            changed = true;
          }
        }
      } catch (_) {}
    }
    return changed;
  }

  if (lowerUrl.includes("mtop.taobao.detail.data.get")) {
    const hasDetailJunk = (s) =>
      s.includes("detail3FloatView") ||
      s.includes('"bizChannel":"DetailSP"') ||
      s.includes('"type":"itemAddCartPopulation"') ||
      s.includes("skuNewUsp") ||
      s.includes("carousel_overlay") ||
      s.includes("close_retention_bubble");
    if (hasDetailJunk(rawBody)) {
      if (rawBody.startsWith("id:") || rawBody.includes("\nevent:") || rawBody.includes("\r\nevent:")) {
        const out = handleSSEBody(rawBody, purifyDetailJson, hasDetailJunk);
        if (out) { $done({ body: out }); return; }
      } else {
        if (processSingleJson(purifyDetailJson)) return;
      }
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.newbuy.data.adjust") ||
      lowerUrl.includes("mtop.taobao.newbuy.data.build") ||
      lowerUrl.includes("mtop.trade.order.build")) {
    if (processSingleJson(purifyNewBuyJson)) return;
    $done({});
    return;
  }

  if (lowerUrl.includes("waimai-guide.ele.me/gw/mtop.alsc.")) {
    if (processSingleJson(purifyFlashBuyJson)) return;
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.bentley.plugin.account.batch") ||
      lowerUrl.includes("mtop.taobao.wireless.amp.imba.sync.rebase") ||
      lowerUrl.includes("mtop.taobao.alimp.bentley.msg.deliver")) {
    if (processSingleJson(purifyMessagesJson)) return;
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.shot.resources.load")) {
    if (rawBody.includes("newAdvertisingSlot") || rawBody.includes("购物清单") || rawBody.includes("赢666元红包")) {
      if (processSingleJson((root) => {
        if (!root || !root.data || !root.data.value || typeof root.data.value !== "object") return false;
        let changed = false;
        for (const k of Object.keys(root.data.value)) {
          const box = root.data.value[k];
          if (!box || !Array.isArray(box.subContainerList)) continue;
          for (let i = 0; i < box.subContainerList.length; i++) {
            const sub = box.subContainerList[i];
            if (!sub || !Array.isArray(sub.resourceList)) continue;
            const before = sub.resourceList.length;
            sub.resourceList = sub.resourceList.filter((r) => {
              if (!r || typeof r !== "object") return true;
              if (r.componentCode === "newAdvertisingSlot") return false;
              const txt = collectText(r, 400);
              if (txt.includes("购物清单") || txt.includes("赢666元红包")) return false;
              return true;
            });
            if (sub.resourceList.length !== before) changed = true;
          }
        }
        return changed;
      })) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.trade.receipt.rendersimplepaysuccess")) {
    if (processSingleJson((root) => {
      if (!root || !root.data || typeof root.data !== "object") return false;
      let changed = false;
      if (root.data.recommend && typeof root.data.recommend === "object") {
        const rec = root.data.recommend;
        const nextShield = typeof rec.shield === "string" ? "true" : true;
        if (rec.shield !== nextShield) {
          rec.shield = nextShield;
          changed = true;
        }
        if (rec.params && typeof rec.params === "object") {
          rec.params = {};
          changed = true;
        }
      }
      return changed;
    })) return;
    $done({});
    return;
  }

  $done({});
})();
}

function international() {
// 杏九 · https://github.com/xingjiu29/Taobao/blob/e71fa409c4f1f1374a7c29a3c883203f02956e4a/TaobaoGlobal.js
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

function toStr(a) {
  var s = "";
  for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
}

function bodyToString(b) {
  if (b === null || b === undefined) return "";
  if (typeof b === "string") return b.replace(/^\s+|\s+$/g, "");
  if (typeof b === "object" && typeof b.length === "number") {
    var a = [];
    for (var i = 0; i < b.length; i++) a.push(b[i] & 0xff);
    return toStr(a).replace(/^\s+|\s+$/g, "");
  }
  return String(b);
}

var BLOCK_TITLES = [
  "神店榜", "TopPicks", "Top Picks", "淘金币", "飞猪旅行", "物流中心",
  "看短剧", "AI陪你逛", "Bonus", "短剧", "淘宝秒杀", "淘宝直播",
  "大牌补贴", "淘工厂", "芭芭农场"
];

var BLOCK_IMG_IDS = ["O1CN01XiFCojoDqHJ2ulb4"];

function titleOf(el) {
  try {
    if (el.smartContent && typeof el.smartContent === "object" && typeof el.smartContent.title === "string") return el.smartContent.title;
    if (typeof el.title === "string") return el.title;
    if (el["0"] && typeof el["0"] === "object" && typeof el["0"].title === "string") return el["0"].title;
  } catch (e) {}
  return "";
}

function shouldDrop(el) {
  var t = titleOf(el);
  if (t && BLOCK_TITLES.indexOf(t) >= 0) return true;
  try {
    var s = JSON.stringify(el);
    if (s.length > 80000) return false;
    for (var i = 0; i < BLOCK_IMG_IDS.length; i++) {
      if (s.indexOf(BLOCK_IMG_IDS[i]) >= 0) return true;
    }
  } catch (e) {}
  return false;
}

function trim(root) {
  var removed = 0;
  (function walk(o, depth) {
    if (!o || typeof o !== "object" || depth > 12) return;
    if (Array.isArray(o)) {
      for (var i = o.length - 1; i >= 0; i--) {
        var el = o[i];
        if (el && typeof el === "object" && shouldDrop(el)) { o.splice(i, 1); removed++; continue; }
        walk(el, depth + 1);
      }
      return;
    }
    for (var k in o) walk(o[k], depth + 1);
  })(root, 0);
  return removed;
}

function isIntlSection(sec) {
  var t = "";
  try { t = String((sec && sec.template && sec.template.name) || "").toLowerCase(); } catch (e) {}
  return t.indexOf("homeintl") >= 0 || t.indexOf("_intl") >= 0;
}

function hdrValue(name) {
  var h = ($request && $request.headers) || {};
  for (var k in h) {
    if (String(k).toLowerCase() === name) return String(h[k] || "");
  }
  return "";
}

var REGION = hdrValue("x-region-channel").toUpperCase();
var I18N = hdrValue("x-app-i18n").toUpperCase();
var SITE_KNOWN = REGION.length > 0 || I18N.length > 0;
var IS_GLOBAL_SITE = !SITE_KNOWN || REGION.indexOf("GLOBAL") >= 0 || I18N.indexOf("GLOBAL") >= 0;

function clearWords(node, depth) {
  if (!node || typeof node !== "object" || depth > 14) return 0;
  var n = 0;
  if (Array.isArray(node)) {
    for (var i = 0; i < node.length; i++) n += clearWords(node[i], depth + 1);
    return n;
  }
  for (var k in node) {
    var v = node[k];
    var lk = k.toLowerCase();
    if (typeof v === "string") {
      if (lk === "searchtext" || lk === "displaytext") {
        if (v.length > 0) { node[k] = ""; n++; }
      }
    } else if (v && typeof v === "object") {
      n += clearWords(v, depth + 1);
    }
  }
  return n;
}

function cleanSearchBar(sec) {
  var sub = sec && sec.subSection;
  if (!sub || typeof sub !== "object") return 0;
  var n = 0;

  var tb = sub.tabBar;
  if (tb && tb.item && typeof tb.item === "object" && !Array.isArray(tb.item)) {
    var keys = Object.keys(tb.item).sort(function (a, b) { return Number(a) - Number(b); });
    var kept = [];
    for (var i = 0; i < keys.length; i++) {
      var it = tb.item[keys[i]];
      var c = (it && it.content) || {};
      var title = String(c.title || c.selectTitle || "");
      var biz = String(c.bizCode || "").toLowerCase();
      if (title.indexOf("推荐") >= 0 || title.indexOf("关注") >= 0 ||
          biz.indexOf("tuijian") >= 0 || biz.indexOf("subscribe") >= 0) {
        kept.push(it);
      } else {
        n++;
      }
    }
    if (n > 0) {
      var m = {};
      for (var j = 0; j < kept.length; j++) m[String(j)] = kept[j];
      tb.item = m;
    }
  }

  var boxes = [];
  if (sub.intl_tuijian && sub.intl_tuijian.subSection && sub.intl_tuijian.subSection.searchBox) {
    boxes.push(sub.intl_tuijian.subSection.searchBox);
  }
  for (var k in sub) {
    if (k === "tabBar") continue;
    var node = sub[k];
    if (node && typeof node === "object" && node.subSection && node.subSection.searchBox) {
      boxes.push(node.subSection.searchBox);
    }
  }
  for (var q = 0; q < boxes.length; q++) n += clearWords(boxes[q], 0);

  return n;
}

function trimHome(root) {
  if (!IS_GLOBAL_SITE) return 0;
  var conts = root && root.data && root.data.containers;
  if (!conts || typeof conts !== "object") return 0;
  var n = 0;
  for (var ck in conts) {
    var c = conts[ck];
    if (!c || typeof c !== "object") continue;
    for (var bi = 0; bi < 2; bi++) {
      var b = c[bi === 0 ? "base" : "delta"];
      if (!b || typeof b !== "object" || !Array.isArray(b.sections)) continue;
      var secs = b.sections;
      var next = [];
      for (var i = 0; i < secs.length; i++) {
        var sec = secs[i];
        if (!sec || typeof sec !== "object") { next.push(sec); continue; }
        var bc = String(sec.sectionBizCode || "").toLowerCase();
        var intl = isIntlSection(sec);
        if (intl && (bc === "bigsales" || bc.indexOf("bigsales") === 0)) { n++; continue; }
        if (intl && (bc === "newbox" || bc.indexOf("newbox") === 0)) { n++; continue; }
        if (intl && (bc.indexOf("icon_convert_slide") === 0 || bc.indexOf("icon_slider") >= 0 || bc.indexOf("slider_icons") >= 0)) { n++; continue; }
        if (intl && (bc === "dxsearchbar" || bc.indexOf("searchbar") >= 0)) n += cleanSearchBar(sec);
        next.push(sec);
      }
      if (next.length !== secs.length) b.sections = next;
    }
  }
  return n;
}

var MINE_DROP_PREFIX = ["promotioncardmodule", "appmodule"];

function stripStructure(structure, names) {
  var set = {};
  for (var i = 0; i < names.length; i++) set[names[i]] = 1;
  for (var k in structure) {
    var v = structure[k];
    if (!Array.isArray(v)) continue;
    var next = [];
    for (var j = 0; j < v.length; j++) {
      if (typeof v[j] === "string" && set[v[j]]) continue;
      next.push(v[j]);
    }
    structure[k] = next;
  }
}

function trimMine(root) {
  if (!IS_GLOBAL_SITE) return 0;
  var d = root && root.data;
  if (!d || typeof d !== "object") return 0;
  var n = 0;
  var removed = [];
  var maps = [];
  if (d.data && typeof d.data === "object") maps.push(d.data);
  if (d.hierarchyData && typeof d.hierarchyData === "object") maps.push(d.hierarchyData);
  for (var mi = 0; mi < maps.length; mi++) {
    var mp = maps[mi];
    for (var k in mp) {
      var lk = k.toLowerCase();
      var hit = false;
      for (var pi = 0; pi < MINE_DROP_PREFIX.length; pi++) {
        if (lk.indexOf(MINE_DROP_PREFIX[pi]) === 0) { hit = true; break; }
      }
      if (!hit) continue;
      delete mp[k];
      removed.push(k);
      n++;
    }
  }
  if (removed.length > 0 && d.hierarchy && d.hierarchy.structure && typeof d.hierarchy.structure === "object") {
    stripStructure(d.hierarchy.structure, removed);
  }
  return n;
}

function strToBytes(s) {
  var a = [];
  try {
    var e = unescape(encodeURIComponent(s));
    for (var i = 0; i < e.length; i++) a.push(e.charCodeAt(i) & 0xff);
  } catch (err) {
    for (var j = 0; j < s.length; j++) a.push(s.charCodeAt(j) & 0xff);
  }
  return a;
}

var url = $request.url;
var raw = bodyToString($response.body);
var layers = 0;
var text = raw;

while (layers < 3 && text.charAt(0) !== "{") {
  var next = toStr(b64dec(text));
  if (!next || next === text) break;
  text = next;
  layers++;
}

var j = null;
try { j = JSON.parse(text); } catch (e) { j = null; }

if (!j || typeof j !== "object") {
  $done({});
} else {
  var n = trim(j);
  var n2 = 0;
  try { n2 = trimHome(j) + trimMine(j); } catch (e2) {}

  if (!n && !n2) return $done({});

  var outStr = JSON.stringify(j);
  for (var L = 0; L < layers; L++) {
    outStr = b64enc(strToBytes(outStr));
  }
  $done({ body: outStr });
}
}
