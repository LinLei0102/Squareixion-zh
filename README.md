Squareixion. 简体中文名：**方块大作战**
Made by Troxi. Original game: https://www.roblox.com/games/12991163528/The-Cub1xion-v0-2-4#!/game-instances

---

## 在线试玩 / Play Online

GitHub Pages：**https://linlei0102.github.io/Squareixion-zh/**

残局存档（全解锁，直接看后期内容）：**https://linlei0102.github.io/Squareixion-zh/save/import.html**

| 主领域 | 坍缩领域 |
|---|---|
| ![主领域](docs/img/02-主领域-中文.png) | ![坍缩领域](docs/img/03-坍缩领域-中文.png) |

## 简体中文汉化 / Simplified Chinese Localization

本仓库是 [Squareixion](https://github.com/troxi54/Squareixion)（The Cubixion 的网页复刻版）的简体中文汉化版。
原作者的玩法、代码、素材、许可全部保留；本项目只新增了一层独立的汉化层，不改动任何游戏逻辑与存档格式。

### 上游与版本

| 项 | 值 |
|---|---|
| 上游仓库 | https://github.com/troxi54/Squareixion |
| 对齐分支 / commit | `master` / `b6a0aa4267ba`（2024-12-16） |
| 游戏版本 | 0.5.2（The Unique Place update） |
| 汉化路线 | 路线 O（运行时覆盖层）的字符串级实现：字典 + 短语表 + 规则表，单点注入 `fs.update()` |
| 汉化本体 | `js/i18n.js`（引擎，9.5 KB）、`js/i18n-data.js`（数据，28 KB）、`css/zh.css`（中文排版微调） |

### 怎么玩

无需安装、无需构建，双击 `index.html` 即可（也可以扔进任意静态服务器）。

1. 打开 `index.html`，点「有声」或「无声」开始（中文模式下游戏名显示为「**方块大作战**」，标签页标题同步；切回英文会变回 Squareixion）。
2. 默认就是简体中文。
3. 左下角齿轮 → 设置面板顶部 **`语言：中文`** 按钮，一键切回英文原文对照（标签变为 `Language: English`）；再点一次回到中文。
   语言选择存在浏览器 `localStorage`（键 `sq_lang`），不影响游戏存档。

### 汉化覆盖范围

- 全部界面文案：层名、按钮、设置项、解锁提示、错误提示、确认对话框、更新日志、开场页。
- 全部升级 / 里程碑描述（含随数值变化的动态句子，例如「使你的声望点每级大师等级提高 5 倍……」）。
- 全部方块名（含 `-` / `+` / `++` 后缀与罗马数字阶级，例如「光明战士++」「水之神 V」）。
- 数值、单位后缀（K / M / B / Qd / Qn …）、数学式（`log10(...)`）、歌曲名、品牌名保持原样，详见 `docs/术语表.md`。

### 残局存档（直接看后期内容）

- `save/endgame-0.5.2.txt`：全解锁残局存档（阶段 1.00e14,600 / 重铸阶级 500 / 全升级满级）。
- `save/import.html`：免安装导入页，双击打开 → 先「备份当前存档」→ 再「导入残局存档」→ 「进入游戏」。

导入只写入 localStorage 键 `Squareixion`（游戏原生存档位），不会碰别的数据。
想恢复自己的进度：设置面板 →「文本导入 / 文件导入」，把备份文件导回去即可。

### 跟版（上游更新后怎么维护）

1. 先做原文 diff：`git diff` 对比上游 `index.html` / `js/*.js` 里被翻译的字符串。
2. 新增或改写的英文句子会**自动回退英文显示**（不会出现 `undefined` 或裸 key），因此可以先跑起来再补译。
3. 补译只需往 `js/i18n-data.js` 里加词条：
   - 整段文案 → 加进 `I18N_ZH`；
   - 数字夹在英文中间的复合句 → 加进 `I18N_PHRASES`（按长度自动降序匹配）；
   - 形如 `标签: ON`、`Cost: 12 PP` 的固定句式 → 加进 `I18N_RULES`。
4. 改完跑一次 `node scan.mjs`（见 `docs/汉化验收报告.md`）确认漏译计数仍为 0。

### 已知限制

- `log10(...)`、`1 + log10(stage) * 0.25` 这类数学表达式原样保留（属于公式，不是文案）。
- 歌曲名（`Cosmic Dream` 等）保留英文原名，属专名。
- 更新日志里的 `FPS`、`bug`、`Shift` 等通用专有词保留英文。
- 汉化只在**显示层**生效：导出的存档、内部键名、CSS 类名与上游完全一致，中英存档可互相导入。

### 许可与致谢

- 游戏与素材版权归 **Troxi** 所有，原始许可见 `LICENSE.txt`（允许修改与分发，需保留本许可文件与署名）。
- 本汉化版保留原作者署名与许可文件，未改动任何美术、音频素材。
- 汉化层由社区制作，仅供中文玩家阅读便利；如遇原文歧义，请以「Language: English」模式下的原文为准。
