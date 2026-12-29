# Surge 模块与自定义规则

## 自定义源规则（可单独订阅，亦已合并至下方 `global`）

纯域名后缀规则（无 IP 规则，避免落入 `LAN` / `GEOIP,CN` 触发慢速本地 DNS 解析）。

| 用途 | 订阅链接 | 建议策略 |
| --- | --- | --- |
| 美国券商（IBKR / 嘉信 / 富达 / 第一证券 / Webull / Robinhood / Moomoo / 老虎等） | [us_brokers.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/us_brokers.list) | 我的节点（或专用美区节点组） |

## 合并规则订阅（Surge / Loon / Clash 三端，每日自动同步）

基于 [SukkaW/Surge](https://github.com/SukkaW/Surge) 与可莉 `AI.lsr` 每日自动拉取并按最终策略合并（每天北京时间 04:30 通过 GitHub Actions 自动同步更新）：
- **三端输出**：`Rules/Surge/*.list`（保留 Surge 完整语法）、`Rules/Loon/*.lsr`（自动过滤 Loon 不支持的 `PROCESS-NAME`）与 `Rules/Clash/*.yaml`（Mihomo `behavior: classical` + `format: yaml`，自动过滤 Clash 不支持的 `USER-AGENT` / `URL-REGEX`）。
- **IP 零 DNS 触发**：已合并配套 `List/ip/` 规则，所有 `IP-CIDR` / `IP-CIDR6` / `IP-ASN` 统一补齐 `no-resolve`，纯 IP 连接直接命中，域名请求不触发额外本地 DNS 解析。
- **防误伤处理**：`ai` 中已剔除 `AI.lsr` 误收的 `developer.amd.com.cn` 并自动去重；`global` 中已剔除 `stream.conf` 与国内共用的 `cache.video.iqiyi.com`、`apm-misaka.biliapi.net`，避免爱奇艺与 B 站被误判海外。

| 顺序 | 用途与合并来源 | Surge 订阅 | Loon 订阅 | Clash / Mihomo 订阅 | 建议策略 |
| --- | --- | --- | --- | --- | --- |
| 1 | AI 合集（可莉 `AI.lsr` + `apple_intelligence` + `ip/ai`） | [ai.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/ai.list) | [ai.lsr](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/ai.lsr) | [ai.yaml](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/ai.yaml) | 人工智能 |
| 2 | Apple 直连（`apple_cdn` + `apple_cn` + 公共 Wi-Fi 认证/局域网缓存） | [apple_direct.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/apple_direct.list) | [apple_direct.lsr](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/apple_direct.lsr) | [apple_direct.yaml](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/apple_direct.yaml) | `DIRECT` |
| 3 | Apple 代理（`apple_services` + `ip/apple_services`） | [apple_proxy.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/apple_proxy.list) | [apple_proxy.lsr](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/apple_proxy.lsr) | [apple_proxy.yaml](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/apple_proxy.yaml) | 我的节点 |
| 4 | 国内直连合集（`direct` + `microsoft_cdn` + `domestic` + `ip/domestic`） | [direct.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/direct.list) | [direct.lsr](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/direct.lsr) | [direct.yaml](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/direct.yaml) | `DIRECT` |
| 5 | 海外代理合集（`stream` + `telegram` + `us_brokers` + `microsoft` + `cdn` + `global` 及对应 `ip/`） | [global.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/global.list) | [global.lsr](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/global.lsr) | [global.yaml](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/global.yaml) | 我的节点 |

<details>
<summary>Surge [Rule] 配置参考</summary>

```ini
AND,((PROTOCOL,UDP), (DEST-PORT,123)),DIRECT
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/ai.list,人工智能,no-resolve,extended-matching
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/apple_direct.list,DIRECT
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/apple_proxy.list,我的节点,no-resolve,extended-matching
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/direct.list,DIRECT,no-resolve
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/global.list,我的节点,no-resolve,extended-matching
RULE-SET,LAN,DIRECT
IP-CIDR,198.18.0.255/32,REJECT-DROP,no-resolve
GEOIP,CN,DIRECT
FINAL,我的节点,dns-failed
```

</details>

<details>
<summary>Loon [Remote Rule] 配置参考</summary>

按以下顺序添加到 Loon 的 `[Remote Rule]`（位于局域网 IP / `GEOIP,CN` 之前；其中 `DOMAIN-WILDCARD` 需 Loon 3.5.3 / build 1008+）：

```ini
https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/ai.lsr, policy=人工智能, tag=AI, enabled=true
https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/apple_direct.lsr, policy=DIRECT, tag=Apple Direct, enabled=true
https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/apple_proxy.lsr, policy=我的节点, tag=Apple Proxy, enabled=true
https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/direct.lsr, policy=DIRECT, tag=Direct, enabled=true
https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/global.lsr, policy=我的节点, tag=Global, enabled=true
```

</details>

<details>
<summary>Clash / Mihomo 配置参考</summary>

```yaml
rule-providers:
  ai:
    type: http
    behavior: classical
    format: yaml
    interval: 43200
    url: "https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/ai.yaml"
    path: "./RuleSet/proxy-config/ai.yaml"
  apple_direct:
    type: http
    behavior: classical
    format: yaml
    interval: 43200
    url: "https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/apple_direct.yaml"
    path: "./RuleSet/proxy-config/apple_direct.yaml"
  apple_proxy:
    type: http
    behavior: classical
    format: yaml
    interval: 43200
    url: "https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/apple_proxy.yaml"
    path: "./RuleSet/proxy-config/apple_proxy.yaml"
  direct:
    type: http
    behavior: classical
    format: yaml
    interval: 43200
    url: "https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/direct.yaml"
    path: "./RuleSet/proxy-config/direct.yaml"
  global:
    type: http
    behavior: classical
    format: yaml
    interval: 43200
    url: "https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/global.yaml"
    path: "./RuleSet/proxy-config/global.yaml"

rules:
  - AND,((NETWORK,UDP),(DST-PORT,123)),DIRECT
  - RULE-SET,ai,人工智能
  - RULE-SET,apple_direct,DIRECT
  - RULE-SET,apple_proxy,我的节点
  - RULE-SET,direct,DIRECT
  - RULE-SET,global,我的节点
  - RULE-SET,lan_ip,DIRECT
  - GEOIP,CN,DIRECT
  - MATCH,我的节点
```

</details>

## Surge 模块

复制模块名称的链接，在 Surge 中通过 URL 安装。所有去广告模块均已拆分为独立模块并统一归类至 `#!category=去广告`，按需订阅即可（原 `各软件去广告合集` 已下线）。

淘宝和优酷由杏九维护。两份原版在搜索推荐接口上有重叠，同时启用时请留意搜索推荐的过滤效果。

### 基础与工具模块

| 模块订阅 | 功能与设置 |
| --- | --- |
| [通用增强配置](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/General_Enhanced.sgmodule) | Mac / iOS 双端通用增强：跳过局域网与敏感网银代理、为 NTP / 游戏联机 / 运营商一键登录 / 常用音乐返回真实 IP、保护证书锁定域名不被 MITM 打断。 |
| [微信外部链接解锁](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/WeChat_Redirect.sgmodule) | 默认跳过微信普通外链确认页。设 `forceRedirect=false` 可改为通知打开。 |
| [节点 IP 质量检测](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/IPQuality.sgmodule) | 检测节点或策略组的出口 IP、风险与流媒体解锁情况。[使用说明](Modules/Surge/IPQuality/README.md) |

### 去广告模块（`#!category=去广告`）

| 模块订阅 | 功能与设置 |
| --- | --- |
| [广告平台拦截器](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/BlockAdvertisers.sgmodule) | 拦截第三方广告平台，放在去广告模块最上方。 |
| [HTTPDNS 拦截器](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Block_HTTPDNS.sgmodule) | 拦截常见的 HTTPDNS 请求，让 Surge 处理域名解析。 |
| [可莉广告过滤器](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Remove_ads_by_keli.sgmodule) | 补充拦截广告域名、开屏广告和推广接口。 |
| [小红书增强](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/RedPaper_remove_ads.sgmodule) | 过滤广告、直播和带货卡片，隐藏热搜与推荐关注，开放图片、视频及实况照片下载和去水印。 |
| [微博去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Weibo_remove_ads.sgmodule) | 清理信息流、评论、视频和搜索广告，精简标签、个人页、超话和消息，隐藏投票并关闭视频自动连播。 |
| [哔哩哔哩去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Bilibili_remove_ads.sgmodule) | 过滤开屏、首页推荐、热门、动态、搜索结果、播放页、评论区和直播广告。 |
| [YouTube 去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/YouTube_remove_ads.sgmodule) | 适用于 YouTube 和 YouTube Music，支持字幕及歌词翻译。 |
| [高德地图去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Amap_remove_ads.sgmodule) | 移除开屏、首页横幅/推荐、搜索填充词、打车弹窗与地点货架广告，精简工具栏、消息列表和我的页面。 |
| [闲鱼去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/FleaMarket_remove_ads.sgmodule) | 移除开屏、首页/本地/搜索信息流广告、关注推荐、签到悬浮广告与行情热点，精简我的页面与订单详情。 |
| [爱奇艺去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/iQiYi_remove_ads.sgmodule) | 移除开屏、播放、焦点图、瀑布流、搜索、评论区广告与青少年弹窗，精简底栏、顶栏和我的页面。 |
| [滴滴去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/DiDi_remove_ads.sgmodule) | 移除开屏、弹窗、横幅、目的地填充及代驾/顺风车/青桔/送货促销，精简首页标签、功能区和我的页面。 |
| [百度网盘去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/BaiduNetDisk_remove_ads.sgmodule) | 移除开屏、首页/传输页广告、弹窗及热搜推荐，精简工具栏入口。 |
| [Soul 去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Soul_remove_ads.sgmodule) | 移除开屏、热 Soul 话题、评论区礼物榜、更新与青少年弹窗、星球游戏推广，精简广场标签并解除私聊限制。 |
| [Reddit 去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Reddit_remove_ads.sgmodule) | 过滤信息流与评论区推广内容，移除 NSFW 确认弹窗提示。 |
| [虎扑去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Hupu_remove_ads.sgmodule) | 移除开屏、首页顶部推广、热搜推荐、红点提示、我的页面多余模块与 VIP 推广。 |
| [航旅纵横去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Umetrip_remove_ads.sgmodule) | 拦截开屏与统计上报，精简首页推广卡片和我的页面会员/腰部模块。 |
| [得物去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Dewu_remove_ads.sgmodule) | 移除开屏、弹窗与横幅广告，精简我的页、探索页、顶部频道、搜索热词及订单页推荐。 |
| [微信公众号去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/WeChat_Official_Accounts_remove_ads.sgmodule) | 移除公众号文章广告、返佣商品推广、底部推荐阅读及底栏「都在搜」。 |
| [网易邮箱大师去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/MailMaster_remove_ads.sgmodule) | 移除开屏、签到任务与扩容推广，精简侧拉抽屉和我的页面。 |
| [拼多多去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/PinDuoDuo_remove_ads.sgmodule) | 移除开屏、底栏多多视频、会场与各类推荐广告及扫码取件推广，精简首页、个人中心和订单页。 |
| [夸克去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Quark_remove_ads.sgmodule) | 移除夸克浏览器与网盘阅读广告、开屏与首页运营位、会员/活动弹窗及横幅，精简我的页面与小说推广。 |
| [京东去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/JD_remove_ads.sgmodule) | 移除开屏、搜索推荐、首页悬浮与下拉二楼、新品页推广、物流横幅及我的页面营销卡片，精简底部工具栏。 |
| [12306 去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/12306_remove_ads.sgmodule) | 移除开屏、首页头图广告、活动横幅、热门资讯、商品信息流及支付后商业推广。 |
| [Keep 去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Keep_remove_ads.sgmodule) | 移除开屏、搜索榜单与热词、弹窗、关注与文章推荐及课程推广，精简底栏和首页顶部标签。 |
| [QQ 音乐去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/QQMusic_remove_ads.sgmodule) | 拦截 QQ 音乐及腾讯音乐广告与统计域名。 |
| [同花顺去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/TongHuaShun_remove_ads.sgmodule) | 拦截同花顺广告与统计域名，过滤发现页推荐流广告并保留分页信息。 |
| [永辉线上超市去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/YongHui_remove_ads.sgmodule) | 拦截开屏大图、首页及活动弹窗与上报，保留促销日历等正常活动数据。 |
| [大麦去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Damai_remove_ads.sgmodule) | 移除开屏、弹窗与更新提示，精简首页/场馆/我的/搜索页，支持参数自定义首页模块（转换自杏九）。 |
| [山姆去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/SamsClub_remove_ads.sgmodule) | 移除弹窗与购物车推荐，精简首页、发现页、我的页与搜索页（转换自杏九）。 |
| [淘宝去广告](https://raw.githubusercontent.com/xingjiu29/Taobao/main/Taobao.sgmodule) | 杏九维护。清理广告和底栏视频角标，可自定义首页频道。 |
| [优酷去广告](https://raw.githubusercontent.com/xingjiu29/Youku/main/Youku.sgmodule) | 杏九维护。过滤贴片、暂停和信息流广告，可调整频道和界面。 |
