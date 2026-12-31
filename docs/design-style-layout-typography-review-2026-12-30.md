# Leadtop 官网视觉风格、布局与排版优化评审

- **评审日期**：2026-12-30
- **评审范围**：全站 7 份核心样式表（`app/globals.css`、`components/LeadtopHomepage.module.css`、`components/PolarisExperience.module.css`、`components/CompanyPages.module.css`、`components/ServiceDetailPage.module.css`、`app/blog/Blog.module.css`、`app/cases/Cases.module.css`）及相关页面组件（`app/layout.jsx`、`app/blog/[slug]/ArticleToc.jsx`、`components/SiteChrome.jsx` 等）
- **状态基准**：基于 `2026-12-30` 当前最新工作区（包含未提交变更）。与 [site-audit-2026-12-30.md](file:///Users/qianwenyi/Desktop/leadtop-new/leadtop/docs/site-audit-2026-12-30.md) 互补，不重复已修复项，聚焦**视觉风格统一性、布局健壮性与排版层级**。
- **核心结论**：站点已具备“暖米纸 + 深墨蓝 + 琥珀金”的辨识基础，但受多轮页面独立迭代影响，存在**多套并行视觉语言、Token 重复定义漂移、若干真实布局/排版 Bug（如博客无目录文章三栏塌陷、移动端定高裁切、高特异性选择器核平字阶）以及中文字体排版不匹配**。

> [!NOTE]
> **已排除的近期修复项（当前工作区已生效）**
> - `components/ServiceDetailPage.module.css:18-19` 已将 `.page` 由 `overflow: hidden` 改为 `overflow-x: clip; overflow-y: visible;`，左侧流程说明吸顶已恢复。
> - `--sun-strong` / `--orange` 在多数样式表已由 `#cb6808` / `#c9680d` 加深为 `#a85200`（`app/globals.css:19`、`components/LeadtopHomepage.module.css:12,38`、`components/CompanyPages.module.css:11`、`app/blog/Blog.module.css:9`、`app/cases/Cases.module.css:1`），`app/cases/Cases.module.css:38` 的 CTA 文案也已加深为 `#3d2807`。**但 `components/ServiceDetailPage.module.css:11` 仍遗漏为 `#cb6808`**（见下文 Token 漂移）。

---

## 一、视觉风格（Style）：收敛多套并行语言，消除“拼贴感”

### 1. 五套色系并存与 Token 漂移
各页面在自己的 CSS Module 顶部重复声明 `:root` 级基础变量，导致不仅色温断层，连同一主题色也出现漏改和漂移：

- **首页 Success Stories 色温突冷**：`components/LeadtopHomepage.module.css:217-248` 背景切为冷灰白 `#f5f6f8`，文字切为冷青灰 `#202b32`、`#344f5b`、`#646e75`，与上下暖米纸 `#fffdf7` / `#fbf8f1` 形成明显断层。
- **案例页翻转层使用高饱和蓝紫渐变**：`app/cases/Cases.module.css:26` 的 `.flipPanel` 使用 `linear-gradient(145deg, rgb(43 74 177 / .9), rgb(103 53 205 / .86))`，偏离 `DESIGN.md` 严肃增长顾问定位，模板感较强。
- **关于页大面积森林绿**：`components/CompanyPages.module.css:106,129`（`#0d2e24`）及 `L84,208,210,214,217,227`（`#2f7b5f` 等绿色系）大面积占主导，与全站墨蓝 + 琥珀并立。
- **Token 漂移与硬编码泛滥**：
  - `--sun-strong`：`components/ServiceDetailPage.module.css:11` 仍为 `#cb6808`，漏掉了向 `#a85200` 的对比度同步更新。
  - `--ink`：`#101927`（`app/globals.css:12`）vs `#112039`（其余 CSS Modules）。
  - `--sun`：`#ee9728`（`app/globals.css:18`）vs `#ec941e`（其余 CSS Modules）。
  - 独立 hex 硬编码过多：`PolarisExperience.module.css` 128 个、`CompanyPages.module.css` 70 个、`app/globals.css` 62 个、`LeadtopHomepage.module.css` 46 个。

**优化建议**：
- 在 `app/globals.css` 维护单一权威 Token（暖纸 + 深墨蓝 + 琥珀金），删除各 CSS Module 对基础变量的重复声明，同步补改 `ServiceDetailPage.module.css:11`。
- 将森林绿降级为增长指标/Helios 的局部辅助强调色；将首页 Stories 背景回归 `--paper-soft` / `#f7f2e9`，文字回归墨蓝体系。
- 将 `/cases` 翻转层改为深墨蓝半透明遮罩（`rgb(17 32 57 / .88)`）+ 琥珀金指标/CTA 强调。

### 2. 圆角体系与卡片容器分裂 + 背景三层装饰叠画
- **圆角与外框不统一**：
  - 首页与服务详情页采用 `--radius: 8px` 配合 `7px` 外衬“双层相框壳”（如 `components/ServiceDetailPage.module.css:49,59` 与首页 `.systemShell` / `.form`）。
  - `/blog` 与 `/cases` 突变为 `24px–28px` 大圆角（`app/blog/Blog.module.css:41,75`、`app/cases/Cases.module.css:15`）。
  - `/aboutus` 混用不对称叶形裁切：`border-radius: 0 64px 0 64px`（`components/CompanyPages.module.css:100`）与 `52px 0 52px 0`（`L239`）。
- **背景装饰多层叠加**：
  - `app/globals.css:39-81` 在 `body` 上叠加了暖黄 + 草绿径向渐变、`body::before` 48px 全屏方格网格、`body::after` 右上角同心圆环。
  - `components/LeadtopHomepage.module.css:46` 又叠加了全屏固定 `feTurbulence` 噪点伪元素，部分区块（如诊断区、约束区）再叠加局部网格与圆环，与 `PRODUCT.md` 的克制专业原则相违背。

**优化建议**：
- 全站收敛为 3 档圆角：控件/小卡片 `8px`、内容主卡片 `14px–16px`、胶囊按钮 `999px`；逐步移除双层 `7px` 相框壳和叶形大裁切。
- 移除全局 `body::before`/`body::after` 与全屏 `feTurbulence` 噪点，仅在 Hero 或诊断区保留克制的局部底纹。

### 3. 按钮形态不统一与页脚“黄压黄”撞车
- **主按钮形态跨页分裂**：首页为渐变琥珀胶囊 + 圆形箭头底托；Stories 为扁平纯色按钮（`components/LeadtopHomepage.module.css:222-225`）；`/cases` 为深墨实心胶囊（`app/cases/Cases.module.css:38`）；`/aboutus` 为绿描边胶囊（`components/CompanyPages.module.css:258-259`）。
- **“黄压黄”视觉撞车**：页脚顶部全宽 `#f4aa3c` `.footerLead`（`components/LeadtopHomepage.module.css:418`）与 `/cases` 底部同色 `#f4aa3c` `.cta`（`app/cases/Cases.module.css:38`）直接相邻，既形成视觉碰撞，也削弱了紧邻页脚上方的转化 CTA 聚焦度。

**优化建议**：全站抽象统一的主/次/文字三档 CTA 样式；将 `.footerLead` 改为深墨蓝底（与页脚主体一体）或暖纸浅底留白过渡，突出页脚上方核心转化区。

---

## 二、页面布局（Layout）：修复破版 Bug，收敛宽屏与响应式骨架

### 1. 【严重破版 Bug】博客无目录/少标题文章三栏塌陷
- **问题位置**：`app/blog/Blog.module.css:121,180` + `app/blog/[slug]/ArticleToc.jsx:27`
- **成因与影响**：`.articleLayout` 定义为 `grid-template-columns: 210px minmax(0, 740px) 210px;`（`<= 980px` 为 `185px minmax(0, 1fr)`），但 `.articleMain` 与 `.articleAside` 均未显式声明 `grid-column` 或 `grid-template-areas`。当文章少于 2 个标题时，`ArticleToc.jsx:27` 执行 `if (headings.length < 2) return null;`，CSS Grid 自动流会把**整篇正文 `.articleMain` 塞进左侧 `210px`（平板 `185px`）窄列**，把侧栏 `.articleAside` 撑成 `740px` 宽。
- **修复建议**：使用显式 `grid-template-areas: "toc main aside"` 并为三列分别绑定 `grid-area`；无目录时保留占位空轨或切换居中单栏布局（`minmax(0, 740px)`）。

### 2. 移动端三处 Hero 写死 `height: 560px` 存在内容裁切风险
- **问题位置**：
  - 首页：`components/LeadtopHomepage.module.css:91,601-602,630-631`
  - Helios：`app/globals.css:5550-5557,5603-5604`
  - Polaris：`components/PolarisExperience.module.css:6279-6281,6329-6331`（额外锁死 `max-height: 560px;`）
- **影响**：叠加 `overflow: hidden` 后，在 360px–375px 窄屏、系统大字号模式或文案微调换行时，Hero 底部能力标签或 CTA 按钮极易被硬裁切。
- **修复建议**：三处移动端 Hero 统一改为 `min-height: 560px; height: auto; max-height: none;`，以 `padding-bottom` 保证图文呼吸感。

### 3. 桌面主容器 `--max: 1680px` 过宽
- **问题位置**：`app/globals.css:24` 及各 CSS Module（`--max: 1680px`）
- **影响**：高于 `DESIGN.md`（`1180px`）与内部统一规范文档（`1440px`）的建议宽度；在 1920px+ 宽屏下顶栏两端与双栏区（`.trustStrip`、`.constraints`、`.faq`）视线跨度过大，阅读连贯性下降。
- **修复建议**：主容器统一收拢至 `1360px–1440px`，博客正文阅读列保持 `720px–760px`。

### 4. 吸顶遮挡、冗长滚动行程与残留废弃样式
- **文章桌面目录被顶栏遮挡**：`app/blog/Blog.module.css:124` 的 `.tocDesktop` 固定为 `top: 32px;`，用户向上滚动唤出固定顶栏（高 68px + 顶部偏移 18px）时目录标题与首项会被遮挡。建议联动 `html[data-site-header-hidden="true"]` 动态切换 `top`（对齐移动端 `.mobileTocShell` 模式）或常驻留出 `112px`。
- **首页粘性卡片滚动行程过长**：`components/LeadtopHomepage.module.css:587-588` 的 `.capabilityStack` 堆叠 7 张 `min-height: 560px` 卡片，产生约 `4200px` 滚动距离；且 `components/LeadtopHomepage.module.css:173-215` 仍残留已废弃的 `.capabilityStage`、`.capabilityTabs`、`.caseGrid` 样式未清理。
- **修复建议**：适当压缩粘性卡片桌面高度（如 `420px–460px`）或改为紧凑交互切换，并清理已废弃的历史样式块。

### 5. 断点体系碎片化与移动端信息硬隐藏
- **14 套不对齐断点**：7 份 CSS 混用 `1320 / 1260 / 1180 / 1050 / 980 / 920 / 900 / 767 / 760 / 640 / 560 / 480 / 360` 等断点，在 `900–1050px` 与 `640–760px` 区间易出现相邻模块错位切换。
- **移动端直接 `display: none` 砍掉信息与控件**：
  - Helios：`app/globals.css:5354`（`.revenue-step-card li:nth-child(n + 3)`）、`L5474`（`.case-table article:nth-of-type(n + 3)`）直接隐藏后续步骤与案例项。
  - 博客：`app/blog/Blog.module.css:203` 隐藏移动端重点新闻左切换箭头，`L212` 隐藏搜索提交按钮。
- **修复建议**：收敛全站断点至 4 档标准值（`1280px / 1024px / 768px / 480px`）；对移动端精简需求优先采用折叠展开（`<details>`）而非 `display: none` 硬截断，并保留显式搜索/翻页控件。

### 6. 区块垂直留白过松且跨页节奏不一
- 首页与服务详情页段距高达 `clamp(105px, 10vw, 160px)`，而 Polaris 为 `clamp(56px, 7vw, 96px)`、Stories 仅 `64px–72px`。建议全站统一收敛至 `clamp(64px, 6.5vw, 108px)`。

---

## 三、字体与排版（Typography）：消除高特异性覆盖，建立真实中文字阶

### 1. 【隐蔽排版 Bug】双类名高特异性覆写“核平”全站字阶
- **问题位置**：
  - `components/LeadtopHomepage.module.css:580-585`：`.page.page main > section p, ... label, ...`（及 `.page.page h2` / `h3`）
  - `app/globals.css:5518`：`.system-page.system-page p, ...`
- **影响**：双类名选择器强行将首页、Polaris、Helios 内几乎所有辅助段落、说明文字、甚至**刚新增的 `.form .consentRow` 隐私勾选标签**（原设 `.78rem`）统一拉平为 `1rem (16px)`，同时把卡片内 `h3` 强压为 `24px / line-height: 1.08`，直接抹平主次层级并挤压原有卡片高度预留。
- **修复建议**：移除 `.page.page main > section p` 与 `.system-page.system-page p` 这类暴力通配覆写，改为在各组件内按语义使用字阶 Token（`--text-lead` / `--text-body` / `--text-small` / `--text-caption`）。

### 2. 移动端 `word-break: break-all` 截断英文单词 + 中文标题行高过紧
- **英文单词被腰斩**：`components/LeadtopHomepage.module.css:481-482` 对移动端 `h1`、`h2` 设置了 `word-break: break-all;`，会把 `Polaris`、`Helios`、`SEO`、`GEO`、`B2B`、`DTC` 从字母中间折断。应改为 `word-break: normal; overflow-wrap: break-word;`。
- **中文标题行高过紧**：多处标题 `line-height` 仅为 `0.98–1.08`（`LeadtopHomepage.module.css:50-52`、`CompanyPages.module.css:33-35`、`app/globals.css:129-142`），英文大写紧凑感尚可，但中文双行/三行标题上下极易贴脸。建议中文 `h1 / h2` 提升至 `1.18–1.25`，`h3` 提升至 `1.32–1.4`。

### 3. 13–15 种虚构中间字重 + 单字重圆体 `Varela_Round`
- **问题位置**：`app/layout.jsx:2,13`（仅加载拉丁单字重 `400` 的 `Varela_Round`）；全站 CSS 存在 `520 / 540 / 620 / 650 / 680 / 720 / 760 / 780 / 790 / 820 / 830 / 850` 等非标准字重。
- **影响**：静态中文字体（`PingFang SC` / `Microsoft YaHei` / `Noto Sans SC`）与单字重圆体无法精准渲染这些中间值，易触发浏览器伪粗体或坍缩成同一档字重；且圆体英文与硬朗黑体中文混排削弱了 B2B 顾问感。
- **修复建议**：替换为理性无衬线拉丁字体（如 `Inter` 或 `Plus Jakarta Sans`）或回归 `DESIGN.md` 指定的系统栈，并将全站字重收敛为 **`400 / 600 / 700`** 三档。

### 4. 字号两极分化与负字距过紧
- **展示字过大**：`/cases` `h1` 达 `8.5rem`（`Cases.module.css:7`）、`/blog` `h1` 达 `6.2rem`（`Blog.module.css:26`）、`/aboutus` 年份达 `156px`（`CompanyPages.module.css:166`），部分中文大标题在 1280px 屏幕下压迫感偏重。
- **121 处 `< 12px` 微字号**：包括页脚分组标题与链接（最低约 `9.8px–11.2px`）、移动端案例指标说明（`9px`）等，可读性偏弱。
- **负字距越界**：`/blog`（`-0.055em`）、`/cases`（`-0.06em`）、`/aboutus`（`-0.05em` 至 `-0.09em`）超出 `DESIGN.md` 规定的 `-0.03em` 安全下限。
- **修复建议**：建立 `12px` 全站硬底线（页脚与辅助正文 `>= 13px–14px`），标题字距统一收敛至 `-0.02em ~ 0`。

### 5. 中英混排与数字细节
- 对所有核心增长指标卡片（首页 Stories、Polaris/Helios、`/cases`）统一启用 `font-variant-numeric: tabular-nums;`，避免轮播或数字切换时产生横向抖动。
- 英文全大写眉标（eyebrow）保持 `>= 12px` 与 `0.08em–0.12em` 正字距，不要将紧凑负字距套用到中文标题或正文。

---

## 四、分优先级落地路线

| 优先级 | 目标 | 关键改动 |
| --- | --- | --- |
| **P0（立刻修，高收益低风险）** | 修复真实破版与明显视觉冲突 | ① 修复博客 `.articleLayout` 无目录三栏塌陷（`Blog.module.css`）；② 移动端三处 Hero 改为 `min-height: 560px; height: auto; max-height: none;`；③ 移除移动端 `h1/h2` 的 `word-break: break-all`；④ 调整 `.tocDesktop` 吸顶避让固定顶栏；⑤ 补改 `ServiceDetailPage.module.css:11` 为 `#a85200`；⑥ 去除 `/cases` 蓝紫渐变与页脚“黄压黄”撞车 |
| **P1（1 周内，体系统一）** | 建立统一视觉与排版秩序 | ① 拆除 `.page.page main > section p` / `.system-page.system-page p` 高特异性核覆写（恢复 `.consentRow` 等辅助字阶）；② 在 `app/globals.css` 统一权威 Token（色系、3 档圆角、3 档字重 `400/600/700`、中文行高与 `>= 12px` 底线）；③ 将 `--max` 收敛至 `1360px–1440px`、段距收敛至 `64–108px`；④ 统一首页 Stories 色温与全站三档 CTA 按钮；⑤ 替换 `Varela_Round` |
| **P2（中期重构，工程减负）** | 提升维护性与移动端完整度 | ① 全站收敛为 4 档标准断点（`1280/1024/768/480`）；② 优化首页 7 卡片粘性堆叠滚动高度并清理 `LeadtopHomepage.module.css:173-215` 废弃样式；③ 剥离全局 `body::before`/`body::after` 与全屏噪点装饰；④ 改善 Helios 与博客移动端被隐藏的内容和控件 |
