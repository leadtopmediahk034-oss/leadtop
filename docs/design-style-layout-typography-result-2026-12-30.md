# Leadtop 官网 P0 / P1 / P2 与方案 B 视觉重塑结果

- **完成日期**：2026-12-30
- **依据报告**：[design-style-layout-typography-review-2026-12-30.md](file:///Users/qianwenyi/Desktop/leadtop-new/leadtop/docs/design-style-layout-typography-review-2026-12-30.md)
- **执行方式**：Swarm 并发修改（4 位作者按严格隔离的文件集合并行实施 + 1 位独立核验员交叉校验），未创建分支、未安装依赖、未自动提交或部署，完整保留了工作区原有未提交改动。

## 一、改动范围与文件分工

| 负责人 | 修改文件 | 核心改动 |
| --- | --- | --- |
| `tokens-helios` | `app/layout.jsx`、`app/globals.css`、`components/PolarisExperience.module.css` | 移除 `Varela_Round` 引入与引用；在 `:root` 收口权威 Design Tokens（暖纸/深墨蓝/琥珀金、`--max: 1400px`、三档圆角 `8px/14px/999px`、三档字重 `400/600/700`、中文行高与段距变量）；拆除 `.system-page.system-page` 高特异性核覆写；解除 Helios 与 Polaris 移动端 Hero 定高 `560px` / `max-height: 560px` 裁切；清理 `PolarisExperience.module.css` 重复变量与 `#c96609` 对比度漂移；补全指标 `tabular-nums` 与可读字号底线 |
| `homepage-chrome` | `components/LeadtopHomepage.module.css` | 移除 `.page`/`.header`/`.mobileMenu`/`.siteFooter` 重复变量并切至 `var(--font-site)`；解除移动端 Hero `height: 560px` 裁切；移除移动端 `h1/h2` 的 `word-break: break-all`；拆除 `.page.page main > section p/small` 与 `.page.page h2/h3` 核覆写；统一 Success Stories 为暖纸 + 墨蓝 + 琥珀色温与三档胶囊 CTA；将 `.footerLead` 从 `#f4aa3c` 改为暖浅亚麻底 `var(--paper-soft)` + `border-top`（既消除与 `/cases` `.cta` 的“黄压黄”撞车，又保持深色 Leadtop Logo 高对比度）；收敛段距、字重、圆角与 `>= 12px` 字号 |
| `blog-cases` | `app/blog/[slug]/page.jsx`、`app/blog/Blog.module.css`、`app/cases/Cases.module.css` | 修复无目录/少标题文章三栏塌陷（新增 `hasToc` 与 `.articleLayoutNoToc` 显式 `grid-template-areas` / `grid-area`）；将 `.tocDesktop` 吸顶改为 `top: 112px` 并联动 `html[data-site-header-hidden="true"]` 切回 `32px`；将 `/cases` `.flipPanel` 蓝紫渐变替换为深墨蓝遮罩 `rgb(17 32 57 / .93 -> .84)`；移除重复变量与 `1680px` 宽度，收敛展示字号、负字距、圆角、中文行高、字重及 `>= 12px` 字号；指标补全 `tabular-nums` |
| `services-company` | `components/ServiceDetailPage.module.css`、`components/CompanyPages.module.css`、`app/privacy/Legal.module.css` | 移除重复变量（补修 `ServiceDetailPage.module.css:11` 漏改的 `--sun-strong: #cb6808`）；收敛段距为 `var(--section-pad-y)`；去除 `7px` 双层相框与不对称叶形大裁切，统一 `var(--radius-md)` / `var(--radius-sm)`；将 `/aboutus` 大面积森林绿主导色回归墨蓝 + 琥珀（保留 `.helios` 局部底色与表单成功/勾选态绿）；对齐 `.cultureCta a` 胶囊按钮；修正 `-0.09em` / `-0.05em` 过紧负字距、字重、行高与 `>= 12px` 底线 |

## 二、验证结果

- **代码格式与无回归**：`git diff --check` 退出码 `0`；8 份样式表花括号配对校验通过；现有未提交修改（`.consentRow`/`.consent-row`、SEO/JSON-LD、`ServiceDetailPage.module.css` `overflow-x: clip; overflow-y: visible`、`.mobileMenu` 可见性过渡、`.storiesDisclaimer`、`#a85200`/`#3d2807` 对比度修复）全部完整保留。
- **构建校验**：`npm run build` 编译通过（成功生成 `22/22` 静态页面；离线沙盒下博客 API 拉取正常降级）。
- **核心不变量核验（经独立核验员 1 轮修补复核通过）**：
  - `app/layout.jsx` 与全部 CSS 中 `Varela_Round` / `Varela Round` 清零。
  - CSS Token 中 `#cb6808`、`#c9680d`、`#c96609` 清零，统一继承 `:root` `--sun-strong: #a85200`。
  - `LeadtopHomepage.module.css` 中 `word-break: break-all` 清零。
  - 首页、Helios、Polaris 三处移动端 Hero 固定 `height: 560px` / `max-height: 560px` 裁切清零。
  - `.page.page` 与 `.system-page.system-page` 高特异性核覆写清零。
  - 博客 `.articleLayout` / `.articleLayoutNoToc` 显式网格区域覆盖桌面、`<=980px`、`<=640px`，`.tocDesktop` 避让固定顶栏。
  - `/cases` `.flipPanel` 蓝紫渐变清零；`.footerLead` 已移除 `#f4aa3c` 并保持暖浅底色保障 Logo 可读性；首页 `.stories` 已移除冷灰 `#f5f6f8`。
  - 全部 CSS 文件继承 `--max: 1400px`（无残留 `1680px`），数值 `font-weight` 统一收敛至 `400 / 600 / 700`，`h1/h2` 行高 `>= 1.18`、`h3` 行高 `>= 1.30`，负字距收敛至 `>= -0.03em`，可读文字 `>= 12px / 0.75rem`（仅 Helios/Polaris 极小装饰性手机/罗盘/评分示意图内部保留微字号以免溢出）。

## 三、P2 断点收敛、装饰精简与移动端体验重构（已完成并核验）

| 负责人 | 修改文件 | 核心改动 |
| --- | --- | --- |
| `p2-globals-polaris` | `app/globals.css`、`components/HeliosExperience.jsx`、`components/PolarisExperience.module.css` | 剥离全局 `body::before`（48px 网格）与 `body::after`（固定同心圆环），`body` 背景简化为 `var(--paper)`；为 Helios `.case-table article` 3 列补充 `data-label` 并改为移动端堆叠卡片（恢复全部 3 行与 3 列），移除 `.revenue-step-card li:nth-child(n + 3)` 与 `.conversion-path small` 的移动端 `display: none`；断点收敛至 `1280/1281`、`1024/1025`、`768/769`、`480/481`（保留 `1800` 超宽辅助） |
| `p2-homepage` | `components/LeadtopHomepage.module.css` | 剥离 `.page::after` 全屏 `feTurbulence` 噪点；确认零引用后删除 17 个历史废弃类（`.capabilityStage`/`.capabilityDetail`/`.capabilityImage`/`.capabilityTabs`/`.capabilityTabActive`/`.proof`/`.proofHeading`/`.proofNumber`/`.caseGrid`/`.casePrimary`/`.caseSecondary`/`.caseMedia`/`.caseCopy`/`.caseMeta`/`.caseMetrics`/`.caseDisclaimer`/`.heroSignals`）；压缩 `.capabilityStack` 间距（`34px → 22px`）及桌面 `.capabilityCard`/`.capabilityCardMedia` 高度（`560px → 420px`）并联动 `html[data-site-header-hidden="true"]` 调整吸顶 `top`（`<=1024px` 复位）；断点收敛至 4 档 |
| `p2-blog-cases` | `app/blog/Blog.module.css`、`app/cases/Cases.module.css` | 恢复博客移动端 `.search button`（`min-height: 36px; padding: 8px 14px; flex-shrink: 0;`）与 `.featuredArrows button:first-child`（`42px × 42px`）；断点收敛至 `1024/768`（合并 `Blog` 原 `760px` 与 `640px` 块） |
| `p2-services-company` | `components/ServiceDetailPage.module.css`、`components/CompanyPages.module.css`、`app/privacy/Legal.module.css` | 断点统一收敛至 `1280/1024/768`（保留 `ServiceDetailPage.module.css` `overflow-x: clip` 与 `prefers-reduced-motion`） |

### P2 核验结果（`p2-verifier` 通过）

- **`git diff --check`**：退出码 `0`；8 份样式表花括号配对全部平衡（`globals` 813/813、`PolarisExperience` 1024/1024、`LeadtopHomepage` 457/457、`Blog` 220/220、`Cases` 69/69、`ServiceDetailPage` 162/162、`CompanyPages` 390/390、`Legal` 27/27）。
- **无 P0/P1 回归**：`LeadtopHomepage.jsx`（79/79）与 `SiteChrome.jsx`（25/25）零缺失类名引用；全部 P0/P1 修复完整保留。
- **4 档断点一致性**：全部 8 份 CSS 文件宽度 `@media` 仅使用 `1280/1281`、`1024/1025`、`768/769`、`480/481`（外加 `globals.css` 的 `1800` 超宽辅助），零 1px 缝隙或重叠。
- **生产构建**：`npm run build`（Next.js 16.2.10 Turbopack）通过，生成 `22/22` 静态页面。

## 四、方案 B：高端 B2B 增长咨询编辑风视觉重塑（已完成并实景截图核验）

| 负责人 | 修改文件 | 核心升级 |
| --- | --- | --- |
| `b-tokens-shell` | `app/globals.css`、`components/SiteChrome.jsx`、`components/LeadtopHomepage.module.css` | 桌面主容器收至 `--max: 1280px`（`1440px` 视口留出 ~80px 呼吸画框）；拆分大字亮琥珀 `--sun-display: #c96a09` 与小字深琥珀 `--sun-strong: #a85200`，深墨蓝微调至 `#0f1c31`、暖纸微调至 `#fcfaf6` / `#f5f0e6`；主 CTA（`.headerCta`/`.primaryButton`/`.form button`/`.storiesActions a`）升级为深墨蓝实底 + 琥珀圆形箭头；去除双系统卡与诊断表单 `7px` 外衬相框，改用精锐顶部 3px 色条与纯白编辑风卡片；能力卡统一纯白底 + 琥珀/墨蓝交替左侧色条；Success Stories 首张 KPI 卡改为深墨蓝高反差徽章；页脚 `.footerLead` 重构为左右双栏收口区（右置咨询承诺白卡、双 CTA 与 `mailto:`） |
| `b-cases` | `app/cases/page.jsx`、`app/cases/Cases.module.css` | 修复悬停 `.flipPanel h3` 深底黑字 Bug（显式 `#ffffff` 标题与 `#f7b54d` 指标/链接）；三张案例配图统一为 `public/leadtop/success-stories/*-v2.png` 实拍图（替换掉原 `CASE / 03` 密集网页截图）；移除 `.card h2` 的 `max-width: 15ch`，卡片正面新增底部对齐的 `.cardKpiRow`（`tabular-nums`）；底部 `.cta` 升级为深墨蓝渐变横幅 + 琥珀胶囊按钮 |
| `b-blog` | `app/blog/page.jsx`、`app/blog/Blog.module.css` | 版头升级为左对齐编辑风 Masthead（`.heroEyebrow` + 亮琥珀 `新闻资讯` + 底部分隔线）；分类选中态由土棕色 `#a85200` 改为深墨蓝 `var(--ink)`；强化工具栏分层与卡片悬停抬升；重构两种 `.empty` 状态为带主次胶囊 CTA 的引导卡片 |

### 实景截图复检与收尾修补

- **跨页 `.page a` 特异性冲突**（由 `b-verifier` 检出并当场修复）：补强 `.header .headerCta`、`.footerLeadActions .primaryButton`/`.secondaryButton`、`.footerLeadCard .footerLeadContact` 与 `.footerLead { color: var(--ink) }`，确保首页、`/services/*`、`/aboutus`、`/contactus` 零隐形字。
- **390×844 移动端顶栏回归修复**：`components/LeadtopHomepage.module.css:395` 将 `.headerCta` 提升为 `.header .headerCta { display: none; }`，恢复汉堡按钮与眉标零重叠。
- **`/cases` 排版细节修补**：`app/cases/Cases.module.css` 中 `.flipPanel` 改为 `justify-content: center; padding: 28px;`；`.page .cta h2` 放宽至 `max-width: 24ch; font-size: clamp(1.85rem, 3vw, 2.85rem);`，`让下一个增长动作有清晰的依据` 单行呈现不拆分“动作”。
- **最终构建**：`git diff --check` 退出码 `0`；`npm run build` 编译通过（`22/22` 静态页面）；实景复核覆盖 `/`（1440×900 与 390×844）、`/cases`（含悬停翻转面板与底部 CTA）、`/blog`（左对齐版头与空态引导卡）。


## 五、`/polaris` 与 `/helios` 双方案页破版修复与方案 B 对齐（已完成并实景截图核验）

| 负责人 | 修改文件 | 核心升级与修复 |
| --- | --- | --- |
| `sol-polaris` (+ 收尾修补) | `components/PolarisExperience.module.css`、`components/PolarisExperience.jsx` | 修复桌面端交付路线图 `.cadencePanel` 压住 `04 · 持续优化` 与 `.routeCta` 的重叠（改为 `>= 1025px` 显式 5 列 CSS Grid）；修复 `390×844` 移动端横向撑爆至 `977px` 的问题（收拢 `.caseGrid`/`.caseRow` 为单列并约束 `.page { overflow-x: clip; max-width: 100vw; }`）；修复 `Get A Quote` 折行与 `ISO 9001:2015` 金标压字（金标移至右上角 + 单行居中）；将 Proof 卡 03 `.reviewProof` 调整为 `2×2` 高对比白卡；将诊断表单空白橙块 `.formMark` 替换为 `POLARIS B2B DIAGNOSIS` 眉标；主 CTA 升级为深墨蓝 `#0f1c31` 胶囊、旧橄榄绿编号徽章统一为 `#0f1c31` + `#f7b54d`、Hero 左缘对齐 `1280px` 画框（`x=80px`） |
| `sol-helios` | `app/globals.css` | Hero 对齐 `1280px`（`x=80px`）容器轨；主 CTA（`.btn-primary`/`.header-cta`/`.form-button`/`.diagnosis-form button`）升级为深墨蓝 `#0f1c31` 胶囊；4 张 Fit 卡片角标 `.fit-media span` 升级为深墨蓝 + 琥珀 `01`–`04` 高对比徽章；`.reveal-block`/`.reveal` 默认 `opacity: 1` 消除滚动淡入延迟；拉大 `.engine-orbit-board` 纵向间距，彻底避开 `Traffic Engine` 底边轻压中间 `Helios Growth Engine` 圆球顶部三角尖 |

### 实景复检结果
- `git diff --check` 退出码 `0`；`npm run build` 编译通过（`22/22` 静态页面）。
- 实景截图确认：`/polaris` 桌面 `1440×900` 零重叠（`.routeMap`、`.certMock`、`.reviewProof`、`.formEyebrow` 均清晰）、手机 `390×844` `body` 宽度精准回归 `390px` 零横向溢出；`/helios` 桌面 `1440×900` Hero 对齐 `x=80px`、Fit 角标清晰、三大引擎即显且圆球三角尖无遮挡，手机 `390×844` 零横向溢出。


## 六、`1280×800` 笔记本宽度全量巡检与深层破版修复（已完成并实景复核）

针对标准 `1280×800` 屏幕下 `<= 1280px` 规则触发暴露的 7 处重叠与裁切问题，逐一完成修复并在 `1280×800`、`1440×900`、`390×844` 三端实景复核通过：

1. **`/polaris` `#services` 5 枚橄榄绿圆圈压住卡片（用户截图直报 Bug）**（`components/PolarisExperience.module.css`）：将 `.page .services .serviceBoard` 改为单列纵向结构，把 `.stageRail` 置于 `.serviceRows` 之上形成 5 列深墨蓝圆底 + 琥珀图标阶段栏（`<=768px` 横向滚动），彻底消除 `<=1280px` 水平溢出压卡片问题与残余橄榄绿 `#3f5b39`。
2. **`/polaris` `#systems` 底部栏文字粘连 + Card `03` 灰块重叠**：为 `.page .systemFooter` 提供全断点通用的 Flex 间距与胶囊链接样式（修复 `查看完整服务内容TrafficConversionTrustInquiry` 粘连）；隐藏 `.page .factoryGrid` 解决 Card `03` 灰色占位块遮挡评分卡问题。
3. **`/polaris` `#proof` 装饰重绘 & Hero 对比度**：隐藏顶部突兀空金方块 `.clip`，将 `.dossierTab`（`POLARIS CASE DOSSIER`）升级为深墨蓝 + 亮琥珀标签，内收 `.confidentialStamp` 水印不压边框；加强 `.heroCopy::before` 浅米遮罩提升 `"Polaris Growth System"` 跨电脑边框的对比度。
4. **`/helios` `1280×800` 首屏双 CTA 被截断 73%**（`app/globals.css`）：将 `@media (min-width: 769px)` 下的 `.helios-page .hero` 由固定 `height: 70svh` 改为 `height: auto; min-height: max(580px, 70svh);`，`.hero-stage` 设为 `align-content: center; padding: 112px ... 56px;`，双按钮在 `1280×800` 下 100% 完整露出。
5. **`/helios` Conversion / Revenue 悬浮遮挡与英文断词**（`app/globals.css`）：隐藏 `.conversion-section .annotation` 与 `.revenue-phone`，彻底消除悬浮徽章遮挡 Shopify 评论区/缩略图、手机示意图压住 `05` 号卡片清单的问题；将 `.revenue-card-visual` 改为单列排版并规范 `word-break: normal`，`Hydrating Cleanser` / `Cleanser + Toner` / `Welcome to Aurora` 单行完整显示零断词。

- **最终构建与实景复核**：`git diff --check` 退出码 `0`；`npm run build` 编译通过（`22/22` 静态页面）；实景截图确认 `/polaris`（`1280×800`、`1440×900`、`390×844`）与 `/helios`（`1280×800`）全部 7 项 100% 通过。


## 七、高端编辑风字体排版与表面材质升级（已完成并实景复核）

围绕“去 PPT 粗黑模板感、增强高定咨询编辑气质”对全站 5 份核心样式表完成排版升维（`app/globals.css`、`components/PolarisExperience.module.css`、`components/LeadtopHomepage.module.css`、`app/cases/Cases.module.css`、`app/blog/Blog.module.css`）：

1. **双字体气质对比（衬线展示字 × 瑞士无衬线）**：新增 `--font-serif: "Newsreader", "Songti SC", "STSong", "Noto Serif SC", Georgia, "Times New Roman", serif;`，应用于英文系统主标（`Helios Growth Engine`、`Polaris Growth System`、`Success Stories`、`Latest Insights`）、章节大号编号（`01`/`02`）与编辑引言（FAQ / 博客 `blockquote`）；全局开启 `-webkit-font-smoothing: antialiased`、`text-rendering: optimizeLegibility` 与 Inter 现代字形特性 `font-feature-settings: "cv02", "cv03", "cv04", "cv11"`。
2. **克制的光学字重阶梯与紧字距**：全站大号中文 `h1`/`h2`/`h3` 由笨重 `700` 收敛至苹果/高端咨询惯用的 `600` 配 `-0.022em ~ -0.025em` 字距，英文展示字采用 `500` 中细衬线，导语正文行宽收束至 `36–38em`、`line-height: 1.82`。
3. **阴影材质去油腻**：将全局 `--shadow` / `--shadow-soft` 从 `rgb(103 79 43 / 0.14)` 棕雾重阴影替换为极细墨蓝微浮雕（`0 1px 2px rgb(15 28 49 / 0.04), 0 16px 40px rgb(15 28 49 / 0.06)`）。
4. **`/helios` 编辑风精修**：用 `36px × 2px` 精锐琥珀细线替代重复出现的 32px 太阳圆环（`.sun-glyph` / `.section-center::before`）；4 张 Fit 卡片升级纯白编辑风 + 深墨蓝标题；8 项 `Growth System Coverage` 合并为统一 1px 建筑细线网格栏；Proof 指标卡与案例表升级研报级 `tabular-nums` 数字排版与柔和青绿增长色（`#1e6b4f`）。

- **验证**：`git diff --check` 退出码 `0`；`npm run build`（`22/22` 静态页面）通过；`1440×900` 实景截图验证 `/helios`、`/polaris`、`/`、`/cases` 4/4 全部通过，零溢出、零裁切。

## 八、全宽区块衔接与多层边框清理（`/polaris` & `/helios`）

针对 `/polaris` 区块左右拼接缝与多层套框导致的“上下边框违和感”，完成了以下清理与验证：

- **消除 1280px 盒装区块拼接缝（[PolarisExperience.module.css](file:///Users/qianwenyi/Desktop/leadtop-new/leadtop/components/PolarisExperience.module.css)）**：将 `.page .section:not(.hero)` 从限宽 `1280px` 居中块改为 `width: 100%` 全宽色带（内容仍严格对齐 `1280px` 内容轨 `padding-inline: max(48px, calc((100vw - var(--max)) / 2))`），并按实际 DOM 顺序实现严格交替的全宽色带与 `1px solid var(--line)` 分隔线（Hero 满幅图 → `#pain` 暖米白 → `#systems` 象牙白 → `difference` 暖米白 → `#services` 象牙白 → `#process` 暖米白 → `#proof` 象牙白 → `#faq` 暖米白 → `#diagnosis` 象牙白 → 页脚引导条暖米白）。
- **清理“框里套框”与偏移装饰边框**：
  - 移除 `#pain` 的 `.diagnosticBoard` 外层圆角网格大框与阴影，让 6 张白色痛点卡片直接呼吸在全宽暖米白底上；
  - 移除 `#services` 的 `.serviceBoard` 外层半透明圆角大框与阴影，让 5 阶段图标栏与 8 项服务行直接贴合全宽底色；
  - 移除 `#proof` 的 `.dossierLayers` 三层倾斜错位纸片边框、`.dossier::before` 顶部悬空细线与笔记本横条纹，将 `.dossierTab` 收进容器顶部改为深靛蓝胶囊标签；
  - 将 `#systems` 的 `.systemConsole` 改为平实浅底 `1px` 细框并去除杂乱网格与多重阴影，同时将右侧第 4 张 `.outputCard` 升级为深靛蓝收尾卡 + 衬线体白字；
  - 移动端 `<= 1024px` 同步去除 `.routeMap` 外层套框。
- **清理 `/helios` 顶部边缘装饰圆环（[globals.css](file:///Users/qianwenyi/Desktop/leadtop-new/leadtop/app/globals.css)）**：隐藏 `.fit-section::before`、`.engine-section::before`、`.proof-section::before` 靠近区块顶部边缘的 `360px` 空心圆环。
- **验证**：`git diff --check` 退出码 `0`；`npm run build`（`22/22` 静态页面）通过；浏览器 `1440×900` 与 `390×844` 复核确认 `/polaris` 全部 9 个区块均为 `x: 0` 全宽铺满、零横向溢出、所有嵌套外框与偏移边框已清除。
