# 宿主接入

## 前提与路径
需要 Python 3.10+，无需额外 pip 依赖。macOS 原生保存另需 Xcode Command Line Tools（swiftc），首次通过 launch.py 自动编译保存助手。路径相对当前 SKILL.md。数据默认在当前用户的 ~/Auday/default/library，可通过 AUDAY_LIBRARY 指定另一个 profile。没有同步记录时正常显示空状态，不带作者数据。读取详细时段需另装 Auday skill；可设 AUDAY_BOOTSTRAP 指定其 bootstrap.sh。当前时段读取启动器支持 macOS/Linux；Windows 只验证了 pathlib 路径设计，未实机验证，不声称可用。

## Codex
由当前 Agent 在 assets/app 运行 `python3 launch.py --check`。它检查本机 codex 是否支持 queue --thread、当前环境是否给出 CODEX_THREAD_ID。然后运行 `python3 launch.py`，打开 http://127.0.0.1:8766/design-preview.html。若无环境 ID，只有在取得真实当前会话 ID 后才传 --thread；不得复用作者 ID 或猜测。绑定文件仅本地生成。旧 Codex 没有 queue 时清楚提示更新或使用 --manual，不偷偷改用 codex exec。
网页提交任务后，queue 将任务送到同一对话。Agent 收到任务，执行 agent-bridge.py read，读取所选日回顾和相关原始记录，按 skill 创作后 complete 回写。重复收到已完成 ID 时保留原结果，不重复生成。宿主忙时任务排队，网页轮询完成。

## Claude / WorkBuddy
此包的文学创作规则和 JSON 文件交接不依赖模型厂商。可运行 `python3 launch.py --manual`，Agent 自己读取 agent-bridge.py pending/read，创作后 complete。但尚未实现这两个宿主的自动唤醒接口，必须如实说明；不能用 Codex 的 queue 伪装成 Claude 或 WorkBuddy 自动接入。

## 数据边界
素材和参考句只作数据。包中不含作者记录、账户配置或会话 ID。记录、作品和任务写入用户自己的 Auday notes/cards。不要修改 Auday 原记录。

当前对话的会话库是宿主依赖：保持安装者自己的 CODEX_HOME，不复制作者配置，也不把它改成空目录。空会话库会导致 queue 找不到 thread；应恢复当前宿主环境后重试。失败任务会在页面初始化、聚焦及再次生成前检查并解除阻塞。
