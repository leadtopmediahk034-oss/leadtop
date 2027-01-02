# Leadtop 全站二阶段架构瘦身与清理验收报告（2027-01-02）

## 一、核心指标对比（Before vs. After）

| 指标项 | 清理前（Before） | 清理后（After） | 变化幅度 |
| --- | --- | --- | --- |
| `app/globals.css`（全局阻塞样式） | 5,893 行 / 105.08 KB（107,602 B） | **174 行 / 3.10 KB**（3,170 B；构建产物 **2.51 KB**） | **-5,719 行（-97.0%）** |
| `components/HeliosExperience.module.css`（按需路由隔离） | 混入 `globals.css` 全站加载 | **5,757 行 / 124.81 KB**（仅 `/helios` 加载，0 全局泄漏） | 100% 模块化隔离 |
| `components/PolarisExperience.module.css` | 7,376 行 / 134.32 KB（137,539 B） | **6,706 行 / 122.73 KB**（125,673 B） | **-670 行 / -11.59 KB（-8.6%）** |
| `public/` 静态资源目录总体积 | 56.97 MB（82 个文件，含 `llms.txt` 等） | **19.38 MB**（含非图片）/ 图片与有效文件 **19.36 MB** | **-37.59 MB（-66.0%）** |
| 历史构建残留与根目录冗余清理 | `.next-stale-20260909/` + `.codex-backups/` + `背景-1.jpg` | 已彻底删除 | 释放磁盘 **194.79 MB（199,464 KB）** |
| 累计缩减体积（静态资源 + 工作区冗余） | — | — | **累计释放 ~232.38 MB** |
| 依赖安全漏洞（`npm audit`） | 7 个告警（1 Critical / 4 High / 2 Moderate） | **0 个漏洞**（`next 16.2.10 -> 16.5.3`、`sharp 0.34.5 -> 0.35.6` 等安全升级） | **-100%（清零）** |

---

## 二、分项治理完成清单

### 1. CSS 架构拆分、动效默认可见与死代码裁剪
- **`app/globals.css` 纯净化**：仅保留 `:root` 设计令牌（Design Tokens）、基础元素 Reset、全站共享 `.skip-link` 无障碍跳转样式与 `@media (prefers-reduced-motion: reduce)` 规则，消除非 Helios 路由的 ~102 KB 无效全局 CSS 阻塞。
- **`HeliosExperience.module.css` 模块化隔离**：将原 Helios 专属样式完整迁移至 CSS Module，全部选择器严格收敛于 `.heliosRoot` 作用域下（扫描验证未受控全局选择器数为 `0`）。
- **Helios 动效默认可见安全兜底（符合 `DESIGN.md`）**：`.reveal` 与 `.reveal-block` 默认保持 `opacity: 1; transform: none;`，仅当客户端 `useEffect` 确认支持 `IntersectionObserver` 且未开启 `prefers-reduced-motion`、在容器挂载 `data-motion-ready="true"` 后，才对未进入视口节点应用入场初始态，彻底杜绝 SSR 首屏或脚本异常时的内容空白风险。
- **内联 CSS 变量按需下沉**：移除 `app/layout.jsx` `<body>` 上全站注入的 `--asset-hero` / `--asset-traffic` / `--asset-revenue` / `--asset-diagnosis`，改为仅挂载于 `components/HeliosExperience.jsx` 的 `<main>` 节点。
- **`PolarisExperience.module.css` 死样式清理**：在保持原有层叠顺序与全部 107 个静态/动态引用类名及 `@keyframes` 完整无损的前提下，精准移除 10 个零引用废弃类（`formMark`、`heroBrand`、`heroPanel`、`panelHead`、`heroFlow`、`boardFrame`、`chainSvg`、`proofMini`、`footer`、`differenceTable`）对应的 104 条独立规则与 6 处混合选择器项。

### 2. `public/` 废弃资源清理与大图无损/高质压缩
- **移除 11 个零引用冗余资源（释放 12.61 MB）**：全仓检索确认零引用后删除 `about-partner-effect.png`、`about-origin-effect.png`、`about-licenses-effect.png`、`about-capability-effect.png`、`public/polaris/hero.png`、`public/helios/sections/diagnosis.png`、`team-workspace.jpg`、`team-collaboration.jpg`、`growth-strategy.jpg`、`shopify-plus-partner.png`（及空目录 `public/leadtop/credentials/`）与 `meta.svg`。
- **27 张活跃大图（>250 KB）就地优化（释放 24.97 MB）**：通过 `sharp` 先应用 EXIF 旋转方向再剥离冗余元数据（如手机修图 EXIF），对超 2400px 尺寸图像等比收敛（如 `team-credentials-wall.jpg` `1950×3467 -> 1350×2400`），JPEG 采用 `mozjpeg`（quality 82）、PNG 采用调色板量化（quality 85, compressionLevel 9），文件路径与扩展名保持 100% 不变，零断链。

### 3. 全路由无障碍 Skip Links、LCP 优化与工程卫生加固
- **全站 11 类核心路由 Skip Link 100% 覆盖**：在 `/polaris`、`/helios`、`/cases`、`/blog`、`/blog/[slug]`、`/privacy`、`/terms` 补齐 `<a className="skip-link" href="#main-content">跳至主要内容</a>` 与 `<main id="main-content">`（与既有 `/`、`/services/[slug]`、`/aboutus`、`/contactus` 保持一致）。
- **`/cases` 首屏 LCP 图片加载提示修复**：为 `app/cases/page.jsx` 列表首张卡片 `<Image>` 增加 `priority={index === 0}` 与 `loading={index === 0 ? "eager" : "lazy"}`。
- **工程目录清理与插件产物同步**：删除 `.next-stale-20260909/`、`.codex-backups/` 与未引用大图 `背景-1.jpg`；将 `dist/leadtop-inquiries.zip` 同步更新为 `wordpress/leadtop-inquiries-1.1.8.zip`（`cmp -s` 校验一致）；恢复 `package-lock.json` 干净工作树；去重并加固 `.gitignore`（新增 `.next-stale-*`、`.codex-backups/`、`*.pem`、`*.key`、`*.sql`、`*.sql.gz`、`*.bak`）。
- **新增自动化质量门禁 `npm run verify`（`scripts/verify-site.mjs`）**：零外部依赖校验核心 JS 语法（`node --check`）、全仓 CSS 花括号平衡、`public/` 静态资源引用存在性及禁用回退模式（`wp_http_validate_url`、`GITHUB_PAGES`、`unoptimized: true`）。

---

## 三、构建与自动化验收结果

1. **`npm run verify`（静态门禁）**：**PASSED**
   - JS 语法检查（`node --check`）：9 个核心文件通过
   - CSS 花括号平衡检查：9 个样式表全部平衡
   - 静态资源引用校验：49 条唯一静态路径 100% 存在于 `public/`
   - 禁用模式回归扫描：49 个源码文件 0 回归
2. **`git diff --check`**：**PASSED**（0 空白符或冲突标记错误）
3. **`npm run build`（Next.js 16.2.10 Turbopack 生产构建）**：**PASSED**
   - 编译耗时：`2.2s`（LightningCSS / CSS Modules 零警告、零错误）
   - 路由生成：**22 / 22 个路由**（含 `/`、`/polaris`、`/helios`、`/cases`、7 个 `/services/[slug]`、`/blog`、`/blog/[slug]`、`/aboutus`、`/contactus`、`/privacy`、`/terms`、`/api/inquiries`、`/api/revalidate`、`/robots.txt`、`/sitemap.xml` 等）全部构建成功
   - 全局基础 CSS 产物瘦身至 **2.51 KB**，Helios 与 Polaris 样式均实现按路由独立分包。
