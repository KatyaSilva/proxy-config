# 检查可莉脚本更新

在 Mac 上双击 [检查可莉更新.command](检查可莉更新.command)，或在仓库根目录使用 Node.js 18 及以上版本运行以下命令。

```sh
node Modules/Surge/Tools/kelee.mjs
```

工具从[可莉插件中心](https://hub.kelee.one/)查找虎扑、小红书、微博、拼多多、京东、Soul 和淘宝的插件，再读取各插件声明的 JS 地址。遇到 HTTP 403 时，如本机装有 `ego-browser`，工具会用 Loon 请求头重试。

- **新站**比对插件规则和 JS 原文。比对基准是 [2026-12-12 的上游摘要](kelee-baseline.json)，Surge 适配代码不参与哈希比较。
- **旧站参考**只在新站源码无法核实时列出。返回网页、需要授权或下载失败时，保留上次有效文件。
- **本地结果**保存在仓库根目录的 `.cache/kelee/`，包括 `latest.json`、源码快照和有前后两份原文时生成的 `.diff`。该目录由 Git 忽略。

如已取得脚本文件，保留 [Apps](../Scripts/Apps) 中的文件名，用 `--from` 离线比对。结果单独保存在 `.cache/kelee/import.json`。

```sh
node Modules/Surge/Tools/kelee.mjs --from "/路径/脚本目录"
```

工具只检查语法和内容差异，不执行下载的脚本，不改写合集。退出码 `0` 表示检查完成，`2` 表示部分来源无法核实，`1` 表示工具运行失败。
