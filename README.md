<div align="center">

# c-sharp-learn

**面向零基础到独立工程实践的 C# 闯关式学习平台 —— 浏览器内直接运行 C#，无需安装环境**

`40 关` · `6 大阶段` · `13 章` · `在线体验：` [pursuing-coding.github.io/c-sharp-learn](https://pursuing-coding.github.io/c-sharp-learn/)

</div>

<br>

<p align="center">
  <samp>边读 · 边写 · 边运行 —— 每一关都有即时反馈</samp>
</p>

---

## ✨ 特性一览

| 特性 | 说明 |
| :-- | :-- |
| 🎯 **闯关式学习** | 40 关 · 6 阶段 · 13 章，每关均配备核心讲解、对比/轨迹速览表、避坑提示与「思考一下」主动回忆卡片 |
| 💻 **浏览器内运行 C#** | 内置轻量 C#→JS 模拟执行器，**无需安装 .NET SDK**，打开即用 |
| 📚 **分阶段课程** | 入门基础 → 控制流 → 数据结构 → 方法与面向对象 → 进阶特性 → 实战项目，收官衔接 .NET 10 进阶路线 |
| 🪟 **Liquid Glass 双主题界面** | 薄荷珍珠 × 玫瑰雾通透玻璃视觉，支持浅/深双主题平滑切换、桌面端侧栏顺滑折叠与移动端自然滚动 |
| 📋 **10 卡 C# 语法速查** | 顶栏一键唤起玻璃弹层，覆盖变量插值、安全解析、循环、数组字符串、方法、OOP、集合异常与现代 .NET 语法 |
| 🎌 **专注模式** (`F11`) | 在同一个编辑器上切换全屏玻璃浮层并保留撤销历史，可展开本关任务与教程示例，`Esc` 退出 |
| 📖 **参考答案 & 提示卡** | 参考答案支持「复制代码」与「填入编辑器」；冰蓝提示卡支持代码胶囊高亮，分屏与专注模式按需展示示例 |
| ⌨ **`Console.ReadLine` 支持** | 执行到读入语句时显示之前的输出，再等待输入 |
| ⌨ **键盘编辑与当前行高亮** | 当前行柔和跟随高亮 · 回车延续缩进 · `⌘/Ctrl + /` 注释切换 · `Ctrl+]` / `Ctrl+[` 缩进 · `⌘/Ctrl+Enter` 运行 · `Alt+←/→` 切关 |
| 💾 **草稿和项目导出** | 按关卡自动保存，支持下载 `.cs`；通关第 40 关可下载完整 .NET 10 本地项目与 MSTest 单元测试 ZIP |
| 🧭 **练习反馈** | 常见语法错误可定位到行，附加边界判题失败可用同一组数据一键重跑 |
| 🌐 **纯静态自动化部署** | 零第三方依赖，推送 `main` 后由 GitHub Actions 自动验证并发布至 GitHub Pages |

---

## 🚀 快速开始

纯静态站点，直接用浏览器打开 `index.html` 即可体验。若需本地服务器：

```bash
# Python
python -m http.server 8080

# 或 Node.js
npx serve
```

浏览器打开 `http://localhost:8080` 。

运行 `npm run verify`（或 `node --test`）可验证 40 个参考答案、附加判题用例、输入输出、语法高亮与跨标签页存储。
安装 .NET 10 SDK 后，运行 `node scripts/check-dotnet.cjs` 可以对照编译并执行同一组课程样例。也可以用 `CSHARP_DOTNET` 指定 `dotnet` 的路径。

从第 8 章起，每关可展开「在本机运行这关」。完成第 40 关后可下载学生成绩项目，内含本关原稿、可运行的 .NET 项目、JSON 样例数据和起步测试。先改一条成绩并核对结果，再接入自己的方法，最后练习新增查询和打包。

---

## 📦 部署到 GitHub Pages

仓库已配置自动化工作流 [`.github/workflows/pages.yml`](.github/workflows/pages.yml)：

1. 推送代码到 `main` 分支后，GitHub Actions 会自动运行 `npm run verify`（语法检查、资源版本哈希校验与 25 项全量单测）。
2. 校验通过后自动打包 `index.html`、`favicon.svg`、`.nojekyll`、`styles/`、`js/` 并部署到 GitHub Pages。
3. 在仓库 **Settings → Pages** 中将 **Source** 设为 **GitHub Actions** 即可生效。

> 仓库已附带 `.nojekyll`，确保静态资源不被 Jekyll 处理。

---

## 📖 课程结构

| 阶段 | 章节 | 关卡数 | 核心内容 |
| :-- | :-- | :-: | :-- |
| 🟢 入门基础 | 第 1–3 章 | 9 | Hello World、变量与数据类型、运算符 |
| 🔵 控制流 | 第 4–5 章 | 7 | if / switch / 三元、for / while / break |
| 🟣 数据结构 | 第 6–7 章 | 6 | 数组、字符串方法、Split / Join |
| 🟠 方法与面向对象 | 第 8–9 章 | 6 | 方法、重载、递归、类、构造函数、属性与封装 |
| 🟡 进阶特性 | 第 10–12 章 | 9 | 继承、`virtual` / `override`、抽象类与 `base`、接口与多态、枚举、`List<T>`、`Dictionary<K, V>`、`try-catch` |
| 🔴 实战项目 | 第 13 章 | 3 | 计算器、猜数字、学生成绩工具 |

> 共 **40 关**，全部经内置模拟执行器验证通过，每一关的参考答案都能在本平台正确运行。

---

## 🛠 技术栈

- **原生 HTML / CSS / JavaScript**，无任何第三方依赖
- 自研 **C#→JS 轻量模拟执行器**（`js/runner.js`），支持：
  - 基本类型 / 变量 / 常量 / `var` / `TryParse` / `Convert` / 显式类型转换
  - `if` / `switch` / `for` / `while` / `foreach` / `break` / `continue` / `try-catch`
  - 数组、`List<T>`、`Dictionary<K, V>`、字符串常用方法
  - 类、属性封装、构造函数、方法重载、递归、表达式体成员
  - 继承、`virtual` / `override` 多态、抽象类与 `: base(...)`、接口、枚举 `enum`
  - 字符串插值 `$"...{x}..."` 与逐字字符串 `@"..."`
  - `Console.WriteLine` / `Write` / `ReadLine`
- `localStorage` 进度存储与原生 C# 语法高亮

### 项目结构

```
c-sharp-learn/
├── index.html              # 页面骨架与速查/重置弹窗
├── favicon.svg             # Liquid Glass 极光玻璃矢量图标
├── styles/
│   └── main.css            # 全部样式（Liquid Glass 双主题 / 响应式 / 容器查询）
├── js/
│   ├── chapters-data.js    # 课程内容（40 关教程、表格、提示与思考卡片）
│   ├── runner.js           # C#→JS 模拟执行器
│   ├── grader.js           # 题目要求、附加用例和输出对照
│   ├── csharp-highlight.js # C# 编辑器与教程代码块语法高亮
│   ├── editor-caret.js     # 编辑区行号、当前行高亮与桌面光标
│   ├── storage.js          # 本地进度存储与多标签页冲突保护
│   ├── project-kit.js      # 草稿和毕业项目的 ZIP 下载
│   └── app.js              # 应用主逻辑（UI / 速查表 / 动效 / 专注模式）
├── tests/
│   └── runner.test.cjs     # 25 项执行器、判题、高亮、存储与课程质量测试
├── scripts/
│   ├── sync-version.cjs    # 同步 index.html 静态资源版本哈希
│   └── check-dotnet.cjs    # 用 .NET SDK 对照课程样例
├── .github/workflows/
│   └── pages.yml           # GitHub Pages 自动校验与发布工作流
├── .nojekyll               # GitHub Pages 直发标记
└── README.md
```

---

## ⚠️ 运行器能力边界

内置执行器通过语法转换模拟课程覆盖的 C# 子集。代码在独立的浏览器 Worker 内执行，每次执行最长 3 秒。读入时，执行器使用已提交的输入重放程序，因此交互练习适合可重复执行的控制台代码。需要完整的类型系统、重载解析和标准库时，请使用 .NET SDK。

部分基础练习会替换起始数据，检查分支边界以及不同长度的数组。方法、类和综合实战还会用不同数据调用题目指定的成员。旧草稿和通关记录继续保留，重新提交时按当前题面验证。

如需学习 **LINQ、async/await、泛型方法、委托/事件** 等进阶特性，建议配合本地安装 [.NET SDK](https://dotnet.microsoft.com/)。

---

## 📄 License

[MIT](LICENSE) —— 自由学习、修改、分享。
