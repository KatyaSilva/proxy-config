# 分流规则与 Surge 模块

## 规则订阅

| 用途 | Surge | Loon | Clash / Mihomo | 示例策略 |
| --- | --- | --- | --- | --- |
| AI 服务 | [AI.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/AI.list) | [AI.lsr](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/AI.lsr) | [AI.yaml](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/AI.yaml) | 人工智能 |
| 其他代理流量 | [Global.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/Global.list) | [Global.lsr](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/Global.lsr) | [Global.yaml](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/Global.yaml) | 我的节点 |
| 国内直连 | [China.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/China.list) | [China.lsr](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/China.lsr) | [China.yaml](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/China.yaml) | `DIRECT` |

按 **AI → Global → China** 的顺序添加规则。将示例中的「人工智能」和「我的节点」替换为已有的策略组名。

<details>
<summary>Surge 配置</summary>

将以下三行加入 `[Rule]`，放在局域网规则之后、`GEOIP` 和 `FINAL` 之前。

```ini
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/AI.list,人工智能,extended-matching
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/Global.list,我的节点
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/China.list,DIRECT
```

</details>

<details>
<summary>Loon 配置</summary>

将以下三行加入 `[Remote Rule]`。AI 规则中的 `DOMAIN-WILDCARD` 需要 Loon build 1008 或更高版本。

```ini
https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/AI.lsr, policy=人工智能, tag=AI, enabled=true
https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/Global.lsr, policy=我的节点, tag=Global, enabled=true
https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Loon/China.lsr, policy=DIRECT, tag=China, enabled=true
```

</details>

<details>
<summary>Clash / Mihomo 配置</summary>

合并到已有的 `rule-providers` 和 `rules` 中。三份规则通过「我的节点」下载，每 24 小时更新一次。将 `RULE-SET` 放在局域网规则之后、`GEOIP` 和 `MATCH` 之前。

```yaml
rule-providers:
  AI:
    type: http
    proxy: 我的节点
    behavior: classical
    format: yaml
    url: https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/AI.yaml
    path: ./rules/proxy-config/AI.yaml
    interval: 86400
  Global:
    type: http
    proxy: 我的节点
    behavior: classical
    format: yaml
    url: https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/Global.yaml
    path: ./rules/proxy-config/Global.yaml
    interval: 86400
  China:
    type: http
    proxy: 我的节点
    behavior: classical
    format: yaml
    url: https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Clash/China.yaml
    path: ./rules/proxy-config/China.yaml
    interval: 86400

rules:
  - RULE-SET,AI,人工智能
  - RULE-SET,Global,我的节点
  - RULE-SET,China,DIRECT
```

</details>

## Surge 模块

复制模块名称的链接，在 Surge 中通过 URL 安装。旧版合集用户请先更新合集，再按需单独订阅小红书、微博、淘宝和优酷。

淘宝和优酷由杏九维护。两份原版在搜索推荐接口上有重叠，同时启用时请留意搜索推荐的过滤效果。

| 模块订阅 | 功能与设置 |
| --- | --- |
| [广告平台拦截器](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/BlockAdvertisers.sgmodule) | 拦截第三方广告平台，放在去广告模块最上方。 |
| [各软件去广告合集](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/App_remove_ads.sgmodule) | 过滤 23 款 App 的开屏、弹窗和信息流广告，保留 Soul 私聊限制处理。 |
| [小红书增强](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/RedPaper_remove_ads.sgmodule) | 过滤广告、直播和带货卡片，隐藏热搜与推荐关注，开放图片、视频及实况照片下载和去水印。 |
| [微博去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Weibo_remove_ads.sgmodule) | 清理信息流、评论、视频和搜索广告，精简标签、个人页、超话和消息，隐藏投票并关闭视频自动连播。 |
| [淘宝去广告](https://raw.githubusercontent.com/xingjiu29/Taobao/main/Taobao.sgmodule) | 杏九维护。清理广告和底栏视频角标，可自定义首页频道。 |
| [优酷去广告](https://raw.githubusercontent.com/xingjiu29/Youku/main/Youku.sgmodule) | 杏九维护。过滤贴片、暂停和信息流广告，可调整频道和界面。 |
| [微信外部链接解锁](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/WeChat_Redirect.sgmodule) | 默认跳过微信普通外链确认页。设 `forceRedirect=false` 可改为通知打开。 |
| [哔哩哔哩去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Bilibili_remove_ads.sgmodule) | 过滤开屏、首页推荐、热门、动态、搜索结果、播放页、评论区和直播广告。 |
| [YouTube 去广告](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/YouTube_remove_ads.sgmodule) | 适用于 YouTube 和 YouTube Music，支持字幕及歌词翻译。 |
| [可莉广告过滤器](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Remove_ads_by_keli.sgmodule) | 补充拦截广告域名、开屏广告和推广接口。 |
| [HTTPDNS 拦截器](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Block_HTTPDNS.sgmodule) | 拦截常见的 HTTPDNS 请求，让 Surge 处理域名解析。 |
| [节点 IP 质量检测](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/IPQuality.sgmodule) | 检测节点或策略组的出口 IP、风险与流媒体解锁情况。[使用说明](Modules/Surge/IPQuality/README.md) |
