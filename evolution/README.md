# 副业进化 · Sidepath Atlas

一个中文、静态、可独立部署的副业机会研究网站。以 24 个方向为入口，连接成长逻辑、能力路线、最小实验、适用的 GitHub 项目与全球原始参考。

**网站：** https://wulinjun007.github.io/sidework-atlas/evolution/

## 可以完成的事

- 搜索全部 24 个方向，按方向类型、起步方式筛选。
- 打开每个方向的完整详情：买方、成长条件、核心能力、三步练习、小实验、继续证据与隐性投入。
- 浏览去重后的开源项目库和全球参考库；资源与方向双向关联。
- 最多比较三个方向，收藏感兴趣的方向，导出选择。
- 查看研究日期、GitHub 前 20 候选池、查询和排序方式，以及资料边界。

收藏与对照保存在当前浏览器的 localStorage，不上传服务器，不提供跨设备同步。无账号、广告、追踪或付费模型调用。

## 本地运行

需要 Python 3，页面本身不需要安装 npm 依赖：

```sh
python3 -m http.server 8824 --bind 127.0.0.1
```

打开 `http://127.0.0.1:8824/`。也可直接打开 `index.html`；HTTP 是推荐的浏览器验收方式。

## 内容维护

- `research/baseline.json`：从原 49 项整合而来的 24 个比较方向，仅保留公开内容字段。
- `research/assessments.json`：成长类型、起步方式与判断条件。
- `research/segment-a.json`、`segment-b.json`：能力、项目、全球参考与核验记录。
- `research/benchmark-*.json`：本任务的新鲜候选榜快照。
- `scripts/build_data.py`：合并公开研究数据。
- `atlas.json`：可独立读取的完整数据。
- `data.js`：供静态页面直接加载的同一份数据。
- `qa/acceptance.md`：任务约定、对标与验收记录。

修改研究文件后执行：

```sh
python3 scripts/build_data.py
python3 scripts/verify_data.py
node --check app.js
node qa/review-checks.cjs
```

更新脚本不会自动重新搜索、核验链接或更新日期。维护者必须实际复核后再修改相应 `checkedAt`。本目录随宿主仓库 `sidework-atlas` 的 `main` 分支发布，公开路径为 `/sidework-atlas/evolution/`。路由使用 hash，不依赖服务器重写。

## 判断与来源的边界

成长潜力属于条件性定性判断，无法据此预测收入或成功率。工具的存在和行业规模不等于个人盈利；Star 是关注度，不是质量分数。外部仓库的当前许可、版本和运行要求应在采用前复核。全球规范和平台规则不能自动替代所在地的专业服务条件。

页面代码、图标路径和首页插图为本项目原创实现。视觉参考 Apple 的信息层级、排版和留白，未使用其商标或产品图片，不表示与 Apple 存在官方关系。外部项目、机构及链接各自保留原有权利。

代码以 MIT 许可发布。第三方项目不受本项目 MIT 许可覆盖。

发布说明：新建独立仓库时触发GitHub创建限流，本成品改为在相关现有仓库内增加独立evolution目录；保留原站文件。
