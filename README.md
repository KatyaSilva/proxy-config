# 代理模块与分流规则

[Modules](Modules)按客户端存放 Surge 模块和 Loon 插件。[Rules](Rules)按客户端存放分流规则。下面的订阅链接跟随 `main` 分支更新。

## Surge 分流规则

| 匹配顺序 | 订阅地址 | 推荐策略 |
| --- | --- | --- |
| 1 | [AI.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/AI.list) | 人工智能 |
| 2 | [Global.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/Global.list) | 普通代理 |
| 3 | [China.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/China.list) | DIRECT |

把示例中的「人工智能」和「我的节点」换成配置里已有的策略组名称。保留原有局域网规则，将下面三行放在 `GEOIP` 和 `FINAL` 之前。

```ini
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/AI.list,人工智能,extended-matching
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/Global.list,我的节点
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Rules/Surge/China.list,DIRECT
```

Surge 采用第一条命中的规则。为代理域名下的个别服务增加直连时，先在 Global.list 排除对应主机或子域，再将相同范围加入 China.list。

## Surge 模块

| 模块 | 订阅地址 |
| --- | --- |
| 各软件去广告合集 | [App_remove_ads.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/App_remove_ads.sgmodule) |
| 哔哩哔哩去广告 | [Bilibili_remove_ads.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Bilibili_remove_ads.sgmodule) |
| YouTube 去广告 | [YouTube_remove_ads.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/YouTube_remove_ads.sgmodule) |
| 可莉广告过滤器 | [Remove_ads_by_keli.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Remove_ads_by_keli.sgmodule) |
| 广告平台拦截器 | [BlockAdvertisers.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/BlockAdvertisers.sgmodule) |
| HTTPDNS 拦截器 | [Block_HTTPDNS.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/Block_HTTPDNS.sgmodule) |
| DNS 增强 | [DNS_Enhanced.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/DNS_Enhanced.sgmodule) |
| [节点 IP 质量检测](Modules/Surge/IPQuality/README.md) | [IPQuality.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Surge/IPQuality.sgmodule) |

Surge 的「各软件去广告合集」从本仓库加载[应用脚本](Modules/Surge/Scripts/Apps)。虎扑、小红书、微博、拼多多、京东、Soul 和淘宝的脚本以 2026-12-12 核对的可莉版本为基础，独立维护。拼多多保留原站的前端脚本，只过滤取件页的推广内容。

## Loon 插件

| 插件 | 订阅地址 |
| --- | --- |
| 各软件去广告合集 | [App_remove_ads.lpx](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/Modules/Loon/App_remove_ads.lpx) |

## 本地验证

在仓库根目录运行以下命令。模块测试使用 Node.js 和 jq。

```sh
node --test Modules/Surge/Scripts/tests/*.test.cjs Modules/Surge/IPQuality/tests/runtime.test.mjs Rules/Surge/tests/*.test.cjs
```
