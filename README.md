# 代理模块与分流规则

[模块](模块)按客户端存放 Surge 模块和 Loon 插件。[规则](规则)按客户端存放分流规则。下面的订阅链接跟随 `main` 分支更新。

## Surge 分流规则

| 匹配顺序 | 订阅地址 | 推荐策略 |
| --- | --- | --- |
| 1 | [AI.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E8%A7%84%E5%88%99/Surge/AI.list) | 人工智能 |
| 2 | [Global.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E8%A7%84%E5%88%99/Surge/Global.list) | 普通代理 |
| 3 | [China.list](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E8%A7%84%E5%88%99/Surge/China.list) | DIRECT |

把示例中的「人工智能」和「我的节点」换成配置里已有的策略组名称。保留原有局域网规则，将下面三行放在 `GEOIP` 和 `FINAL` 之前。

```ini
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E8%A7%84%E5%88%99/Surge/AI.list,人工智能,extended-matching
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E8%A7%84%E5%88%99/Surge/Global.list,我的节点
RULE-SET,https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E8%A7%84%E5%88%99/Surge/China.list,DIRECT
```

Surge 采用第一条命中的规则。为代理域名下的个别服务增加直连时，先在 Global.list 排除对应主机或子域，再将相同范围加入 China.list。

## Surge 模块

| 模块 | 订阅地址 |
| --- | --- |
| 各软件去广告合集 | [App_remove_ads.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E6%A8%A1%E5%9D%97/Surge/App_remove_ads.sgmodule) |
| 哔哩哔哩去广告 | [Bilibili_remove_ads.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E6%A8%A1%E5%9D%97/Surge/Bilibili_remove_ads.sgmodule) |
| YouTube 去广告 | [YouTube_remove_ads.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E6%A8%A1%E5%9D%97/Surge/YouTube_remove_ads.sgmodule) |
| 可莉广告过滤器 | [Remove_ads_by_keli.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E6%A8%A1%E5%9D%97/Surge/Remove_ads_by_keli.sgmodule) |
| 广告平台拦截器 | [BlockAdvertisers.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E6%A8%A1%E5%9D%97/Surge/BlockAdvertisers.sgmodule) |
| HTTPDNS 拦截器 | [Block_HTTPDNS.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E6%A8%A1%E5%9D%97/Surge/Block_HTTPDNS.sgmodule) |
| DNS 增强 | [DNS_Enhanced.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E6%A8%A1%E5%9D%97/Surge/DNS_Enhanced.sgmodule) |
| [节点 IP 质量检测](模块/Surge/IPQuality/README.md) | [IPQuality.sgmodule](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E6%A8%A1%E5%9D%97/Surge/IPQuality.sgmodule) |

## Loon 插件

| 插件 | 订阅地址 |
| --- | --- |
| 各软件去广告合集 | [App_remove_ads.lpx](https://raw.githubusercontent.com/KatyaSilva/proxy-config/main/%E6%A8%A1%E5%9D%97/Loon/App_remove_ads.lpx) |

## 本地验证

在仓库根目录运行以下命令。模块测试使用 Node.js 和 jq。

```sh
node --test 模块/Surge/Scripts/tests/*.test.cjs 模块/Surge/IPQuality/tests/runtime.test.mjs 规则/Surge/tests/*.test.cjs
```
