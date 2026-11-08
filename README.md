# 编程我的人生

一个纯前端、单机、localStorage 持久化的个人调度器。只做一件事：**打开 3 秒内知道「现在在哪个项目、下一步做什么、按哪个按钮开始」**。

> 改造前先读：[架构指南](架构指南.md)。协议优先，代码其次；与指南冲突的实现以指南为准。
> 当前为 **v5 重写版**：整个前端推倒重做，按「状态机视图」而不是「仪表盘」来搭。

## 打开

双击 `index.html`（file:// 直接运行，无需服务器、无需安装）。
改完代码后 **Ctrl+F5** 强刷。

## 目录

```
编程我的人生/
├─ index.html             5 页入口
├─ 架构指南.md            需求 / 架构 / 网页设计（唯一事实源）
├─ app/
│  ├─ core.js             存储、迁移、路由、弹层、表单、工具
│  ├─ runtime.js          模式、计时、分流、收件箱、现在怎么办
│  ├─ main.js             启动、事件委托、快捷键、计时循环
│  ├─ styles.css          设计系统
│  └─ views/
│     ├─ today.js         运行时条 + 调度卡 + 折叠行
│     ├─ projects.js      1 当前 + 候选 + 全部
│     ├─ library.js       搜索优先：做法 / 心态 / 思维
│     ├─ review.js        目标 / 本周 / 周复盘
│     └─ data.js          导入 / 导出 / 迁移
├─ data/                  种子、项目、做法、原子、分类（不改）
├─ mindmaps/              231 个 .xmind + 索引
├─ docs/                  HANDOFF、MVP、能力地图
├─ tools/                 构建脚本 + smoke.js
├─ backups/               导出的 JSON
├─ legacy/                旧版页面（只对照）
└─ archive/               旧 explorer 与旧脚本
```

## 五个页面

- **今日**：顶部运行时条（状态 / 项目 / 计时）；中间只有一行下一步和一个主按钮；完成/换一个/生活/现在怎么办弱化；收件箱、今天 3 件、日记折叠在底部，点开才出现。
- **项目**：当前 1 个 + 候选 6 个；全部要主动点开，带搜索。详情用弹层：入口动作、下一步、完成标准、步骤、关联心态（多选）、关联思维（多选）。
- **库**：先选你现在卡在哪：怎么面对（心态）/ 怎么选（思维）/ 做什么（做法）/ 卡住了（场景卡）；下面再按旧分类 chips 收窄。搜索、管理、增删改排序都在。通用动作固定一条，不参与分类。
- **复盘**：项目目标、本周 3 件、周复盘 3 问、最近 4 周。
- **数据**：导出/导入 JSON、从旧版 `lifeos.v3` 迁移、数据统计、旧版入口。

## 数据在哪

- 新数据在浏览器 `localStorage`，key = **`brensheng.v4`**。
- 首次打开如果 v4 为空，会自动尝试迁移旧版 `lifeos.v3`。
- 旧版导出的 JSON：打开「数据 → 导入 JSON」。
- 备份 / 换机：数据页导出 JSON；导入会覆盖当前数据。
- 移动整个文件夹不会丢数据；换浏览器、清缓存会。

## 与旧版的关系

旧页面完整保留在 `legacy/index.html`，只用于对照，不再写入新数据。旧页面仍读写 `lifeos.v3`。

## 修改约定

- 新内容按 **uid 只追加**，不覆盖用户改过的条目。
- 所有用户输入必须过 `esc()`。
- 模块顺序固定：`core → runtime → views/* → main`；新代码挂到 `window.App`，不要在视图里直接改 DOM 之外的状态。
- 改完先跑：

  ```
  node --check app\core.js
  node tools\smoke.js
  ```

- 无头浏览器在本机会挂起，视觉问题靠截图确认；逻辑用冒烟测试兜底。

## 工具

| 脚本 | 作用 |
|---|---|
| `tools/extract_xmind.ps1` | `.xmind` → `data/raw/catalog_raw.json` |
| `tools/build_index.ps1` | 生成 `mindmaps/01_思维导图索引.csv` |
| `tools/extract_atoms.py` | `.xmind` → `data/atoms.js` |
| `tools/build_taxonomy.py` | `atoms.js` → `data/taxonomy.js` |
| `tools/build_projects.js` | `atoms.js` → `data/projects_auto.js` |
| `tools/q.py` | 按关键词查导图 / 原子 |
| `tools/smoke.js` | 无浏览器冒烟（boot + 五页 + 关键动作 + 迁移） |

所有脚本都按自身位置计算根目录，从任意目录运行都可以。

