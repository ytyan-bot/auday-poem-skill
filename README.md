# Auday Poem Skill

基于 Auday 每日记录的 Codex skill 与本地卡片界面。支持哲言、歌词、古诗，输出单句或一联，并导出 PNG。

A Codex skill and local card UI that turn Auday daily records into a short reflection, lyric, or classical Chinese verse.

## 架构 / Architecture

```text
Local UI → Python HTTP server → codex queue → current conversation
                                      ↑          ↓
                              JSON task ← Agent bridge
```

- 数据：读取本机 Auday 每日回顾与时段记录，不修改源记录。
- 创作：由绑定的当前 Codex 对话处理，通过 JSON 文件回写；不启动额外模型进程。
- 渲染：HTML/CSS/Canvas、Microsoft Fluent Emoji；粉／蓝／黑三种配色，默认单元素。
- 导出：html2canvas 渲染当前卡片；macOS 使用 Swift/AppKit 原生另存为窗口。

Data stays in the local Auday library. Tasks are queued to the bound Codex conversation and results return through a JSON bridge. Rendering uses HTML/CSS/Canvas and Fluent Emoji; PNG export uses html2canvas and a native macOS save panel.

## 依赖 / Requirements

- Python 3.10+
- Codex CLI，支持 `queue --thread` / with `queue --thread` support
- [auday-skill](https://github.com/666ghj/auday-skill) 与已同步记录 / synced Auday records
- macOS 原生保存需要 Xcode Command Line Tools (`swiftc`)
- 必须由安装者自己正在使用的 Codex 会话启动；不要将 `CODEX_HOME` 指向空目录，队列需要访问当前对话的会话库。

## 运行 / Run

由当前 Codex 对话执行 / Run from the current Codex conversation:

```sh
python3 assets/app/launch.py --check
python3 assets/app/launch.py
```

打开 / Open: `http://127.0.0.1:8766/design-preview.html`

启动器使用 `CODEX_THREAD_ID` 生成本机绑定。缺少环境变量时，由宿主传入真实当前对话 ID：

The launcher binds to `CODEX_THREAD_ID`. If unavailable, pass the actual current conversation ID:

```sh
python3 assets/app/launch.py --thread <current-thread-id>
```

可选 / Optional: `--manual` 使用文件交接，不自动唤醒 Agent。`AUDAY_POEM_PORT` 可修改默认端口 `8766`；`AUDAY_LIBRARY` 可覆盖默认资料库 `~/Auday/default/library`。

## 范围 / Scope

- 已接入 Codex；Claude、WorkBuddy 的自动投递未实现。
- 本机 macOS 保存流程已验证；Windows 原生保存未实现，已从 GitHub 全新目录进行隔离资料库测试；尚未进行第二台物理机器验收。
- 不附带用户记录、生成作品、连接信息或 `agent-binding.local.json`。

Codex is integrated. Automatic Claude/WorkBuddy dispatch and native Windows saving are not implemented. macOS saving has been tested locally; a fresh GitHub checkout has been tested with an isolated data library; a second physical machine has not been tested. No user records, generated works, credentials, or conversation bindings are included.

## 文档与许可 / Docs & licenses

[Skill](SKILL.md) · [创作协议](assets/app/CREATION-RULES.md) · [Prompt](assets/app/三种体裁Prompt.md) · [验收记录](VALIDATION.md)

项目代码采用 MIT；Fluent Emoji 与其他第三方素材保留各自许可证，见 `assets/app/assets/fluent/`。本项目非 Auday 官方产品。

Code: MIT. Third-party assets retain their licenses. This is an independent project, not an official Auday product.
