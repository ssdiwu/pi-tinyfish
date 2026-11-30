# pi-tinyfish 执行进度与当前状态

> 本文件是 pi-tinyfish 的**当前执行状态与接续位置**唯一正文。顶部写当前状态，历史阶段向下累积，不从旧阶段表倒推现状。工具与配置见 [README.md](README.md)／[README-zh.md](README-zh.md)，源码与字段契约见 [src/README.md](src/README.md) 与 [src/tools/README.md](src/tools/README.md)，决策与来源见 [doc/README.md](doc/README.md)。

## 当前状态（2026-11-30）

**版本**：`package.json` 与中英两份 CHANGELOG 已准备 `0.2.3`（`2026-11-25`，适配 Pi `1.6.0` 加载并支持 `tinyfish_fetch` 透传 `imageLinks`）；最新已打 Git 标签为 `v0.2.2`（`1445383`）。

**已落地**：6 个同步工具（`tinyfish_search`、`tinyfish_fetch`、`tinyfish_agent_run`、`tinyfish_run_get`、`tinyfish_run_list`、`tinyfish_run_cancel`）、`/tinyfish-login` 与 `/tinyfish-status` 命令、三层结果模型（`content` / `details` / `renderResult`）及中英双语文档。

**验证现状**：仓库内常规检查为 `npm test`（`vitest run`）；真实 TinyFish 联网烟测按 `AGENTS.md` 需使用授权凭据单独验证。

**待办**：无进行中的代码阻塞；若正式发布 `0.2.3`，需按授权核对 `npm pack --dry-run --ignore-scripts --json`、打 `v0.2.3` 标签、推送与 `npm publish`。

## 接续位置

1. 先读 `README.md` / `README-zh.md`、本文件、`AGENTS.md` 与 `doc/README.md`。
2. 改动工具契约时同步 `src/tools/README.md`、两版 README 与 `skills/tinyfish/SKILL.md`，并运行 `npm test`。
