# ARG 轻量进度统计

状态：已部署到 https://arg-progress.wangchangheng.workers.dev ，游戏上报地址已配置。查看口令只保存在本机项目根目录的「统计后台访问口令.txt」，不在 Git 仓库中。

## 统计口径

- 仅保存随机匿名浏览器编号、步骤编号、该步骤首次到达时间。没有姓名、游戏账号、密码、短信、IP、完整 URL 或录屏字段。
- 累计匿名玩家 = 至少上报过一步的不同编号数量。
- 每步人数 = 到达该步骤的不同编号数；数据库主键去重，同一步重复上报也只算一次。
- 访问类与解谜/剧情类分开；没有把访问锁定页视为解锁。分支不要求顺序，比例不是严格漏斗转化率。
- 浏览器清缓存、无痕浏览或换设备会产生新编号；拦截脚本/断网会漏记。公开采集端不能防止所有伪造数据，不是审计或反作弊系统。
- 只统计启用后的操作。已存档玩家直接继续时，之前没被记录的步骤不会被凭空补齐。
- 不影响原游戏进度。游戏“重置一切记录”保留统计编号，避免同一玩家重玩被算作新人。

## 排除测试

本地 file 页面完全不采集。在线上用 `https://toddyyy.github.io/arg/?arg_test=1` 打开一次，该浏览器以后不计入。
点击已有带“测试”的按钮也会停止后续上报。排除前已收集的数据不会自动删除。
要恢复统计，在浏览器存储中删除 `arg.analytics.excluded`。同一浏览器多标签共享匿名编号。

## 免费部署（需要 Cloudflare 免费账号）

使用 Workers Free + D1 Free，保持免费计划，不开通 Workers Paid。官方额度：https://developers.cloudflare.com/d1/platform/pricing/ 。额度用尽时统计可能暂停，不影响游戏。

在本目录安装/使用 Cloudflare 官方 Wrangler 部署工具；生产代码无第三方运行依赖。

1. `npx wrangler login`
2. `npx wrangler d1 create arg-progress`，把返回的 database_id 填进 wrangler.jsonc 的 DB 绑定。
3. `npx wrangler d1 execute arg-progress --remote --file=schema.sql`
4. 设置后台查看口令，执行 `npx wrangler secret put ADMIN_TOKEN` 后交互输入。不要把口令写入 Git、客户端文件或链接。
5. `npx wrangler deploy`
6. 将发布的 HTTPS Worker 地址填入 `assets/arg-progress.js` 的 endpoint（不带末尾斜杠），同步本地 `/Users/toddywang/Documents/arg/arg-progress.js`，再发布 GitHub Pages。
7. 打开 Worker 根网址，用口令查看统计；API 也要求口令。公共网页源码中不含口令。
8. 做一次线上验证，确认新玩家+1、重复访问不增加、成功解锁才增加对应步骤、无口令无法获取统计。

无需自购域名。尚未在真实账号确认免费计划和实际发布前，不应宣称统计已上线。

## 检查

Node 24：`node --test analytics.test.mjs`（从本目录执行）。使用 Node 内置 SQLite 检查去重/统计 SQL、接口鉴权与输入校验，VM 检查前端去重/重试/本地排除。部署前还需在 Cloudflare 上验证实际 D1 绑定及跨域请求。

最近游玩人数：以 player_activity.last_seen 统计滚动 1 小时、24 小时、7 天内的匿名玩家。页面打开和前台操作更新活动时间，操作上报间隔至少 60 秒。现有部署先执行 activity-migration.sql，再部署 Worker；历史活动以已有进度的最后时间补入，无法还原未采集的回访。
