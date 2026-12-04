# pi-tinyfish 执行进度与当前状态

> 本文件是 pi-tinyfish 的**当前执行状态与接续位置**唯一正文。顶部写当前状态，历史阶段向下累积，不从旧阶段表倒推现状。工具与配置见 [README.md](README.md)／[README-zh.md](README-zh.md)，源码与字段契约见 [src/README.md](src/README.md) 与 [src/tools/README.md](src/tools/README.md)，决策与来源见 [doc/README.md](doc/README.md)。

## 当前状态（2026-12-04）

**版本**：`0.2.5` 已发布（tag `v0.2.5`，`2026-12-04`，`tinyfish_run_cancel` 取消请求后回读远端运行状态，只有服务确认 `CANCELLED` 才提示已取消）；`package.json` 与中英两份 CHANGELOG 一致，npm 现网最新版本为 `0.2.5`。上一版本 `0.2.4` 已发布于 `2026-12-04`（开发与验证基线对齐 Pi `1.8.0`，`peerDependencies` 按 Pi 官方约定声明为 `"*"`）。

**已落地**：6 个同步工具（`tinyfish_search`、`tinyfish_fetch`、`tinyfish_agent_run`、`tinyfish_run_get`、`tinyfish_run_list`、`tinyfish_run_cancel`）、`/tinyfish-login` 与 `/tinyfish-status` 命令、三层结果模型（`content` / `details` / `renderResult`）及中英双语文档。

**验证现状**：仓库内常规检查为 `npm test`（`vitest run`）；真实 TinyFish 联网烟测按 `AGENTS.md` 需使用授权凭据单独验证。

**待办**：无进行中的代码阻塞；下一次发布前按授权核对 `npm pack --dry-run --ignore-scripts --json`、打 `vX.Y.Z` 标签、推送与 `npm publish`。

## 接续位置

1. 先读 `README.md` / `README-zh.md`、本文件、`AGENTS.md` 与 `doc/README.md`。
2. 改动工具契约时同步 `src/tools/README.md`、两版 README 与 `skills/tinyfish/SKILL.md`，并运行 `npm test`。
