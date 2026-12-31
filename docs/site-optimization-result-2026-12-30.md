# Leadtop 全站核心优化落地与核验报告（2026-12-30）

## 1. 优化总览（按 P0 / P1 / P2 对应落地）

本次优化基于 `docs/site-audit-2026-12-30.md` 的审计结论与已确认的产品/部署决策（Vercel 单一部署、历史案例按阶段复盘展示并附统一免责声明），完成 **P0 全部、P1 核心项与高性价比 P2 项** 的本地代码改造与交叉核验。

### P0（阻塞 / 安全 / 合规 / 数据真实性）

- **P0-1 询盘接口防滥用、反垃圾与请求边界加固**：
  - `app/api/inquiries/route.js` 新增 `Sec-Fetch-Site` 与 `Origin` 白名单校验（403）、`Content-Type: application/json` 强校验（415）、`Content-Length` + `Buffer.byteLength(rawBody, "utf8")` 真实字节上限校验（32KB / 413）。
  - 修复 `clientIp()` 缺失 IP 请求头时不再回退 `"unknown"` 共享全局桶（无头返回 `null` 跳过内存 IP 桶），并对 `rateLimitStore` 施加 500 条上限的过期清理与 FIFO 淘汰。
  - 新增可选 Cloudflare Turnstile 服务端校验挂钩（配置 `TURNSTILE_SECRET_KEY` 即生效，5s 超时，未配置自动跳过）；校验 `WORDPRESS_URL` 协议为 HTTPS（开发环境允许 localhost/127.0.0.1）后再附带 Basic Auth；区分 WordPress 上游 `4xx`（映射 HTTP 400 格式提示）与 `5xx`（HTTP 502）。
  - `wordpress/leadtop-inquiries` 升级至 `1.1.8`：移除 REST URL 校验中的 `wp_http_validate_url()` 外部 DNS 查询，改为纯本地 `validate_http_url()` 解析；加强 `email` 长度与格式校验；通知邮件补充 `product` 字段且 `Reply-To` 仅保留纯 `sanitize_email()`。
- **P0-2 Revalidate 接口、Webhook 与 WordPress HTML 清洗加固**：
  - `app/api/revalidate/route.js` 改用 `SHA-256` 定长摘要配合 `timingSafeEqual`，消除密钥长度时序侧信道；所有响应（503/401/200）统一加 `Cache-Control: no-store`；`slug` 正则支持 ASCII 及 UTF-8 百分号编码中文 slug。
  - `wordpress/leadtop-inquiries` `1.1.8`：Webhook 改用 `wp_safe_remote_post()`，限制 HTTPS 与允许域名白名单（支持 `leadtop_inquiries_allowed_revalidate_hosts` 过滤器）；支持 `LEADTOP_REVALIDATE_SECRET` 常量优先；后台不再在 `<input value>` 回显已保存密钥（留空保留原值）；改用 `transition_post_status` 过滤草稿/待审保存；CSV 导出改为每批 200 条分页查询，收紧 `csv_safe()` 防公式注入正则并覆盖 `_leadtop_owner` 及全部文本列；`maybe_upgrade_settings()` 仅在首次安装无配置时写入默认收件人。
  - `lib/wordpress.js` 修复 `decodeEntities()` 码点范围与代理项保护（非法实体不抛 `RangeError`），将 `colspan`/`rowspan` 收窄至 `td`/`th`，`featuredImage` 强制经 `safeUrl(..., false)` 校验，全链路请求加入 8s `AbortSignal.timeout`。
- **P0-3 案例数据定性与免责声明统一**：
  - 移除 `app/cases/page.jsx` 中所有 `DEMO /`、`模拟` 标签，统一改为 `CASE /`、`CASE DATA · 阶段复盘` 与 `阶段复盘案例` alt；移除 `components/LeadtopHomepage.jsx` 中未完成占位注释。
  - 首页 Success Stories 与 `/cases` 底部统一展示：`* 以上为历史合作项目阶段复盘个案，因行业与基础条件不同，不构成统一业绩承诺。`
- **P0-4 法律合规页面与全站表单隐私勾选闭环**：
  - 新增 `/privacy`（`app/privacy/page.jsx`）、`/terms`（`app/terms/page.jsx`）及配套 `app/privacy/Legal.module.css`，页脚 `#privacy`、`#terms`、`#sitemap` 全部替换为 `/privacy`、`/terms`、`<a href="/sitemap.xml">`。
  - 全站 4 处询盘表单（首页、`Polaris`、`Helios`、`/contactus`）均接入必选 `name="consent"` 隐私勾选框并链接 `/privacy`；`lib/inquiry-client.js` 正确序列化布尔 `consent`；`app/api/inquiries/route.js` 强制校验 `consent === true` 并透传至 WordPress REST API。

### P1（SEO / 安全头 / 可访问性 / 架构与文案一致性）

- **P1-5 生产安全响应头与 Next.js 图片优化恢复**：
  - `next.config.mjs` 移除已废弃的 `GITHUB_PAGES` 静态导出分支、`output: "export"`、`unoptimized: true` 及 `NEXT_PUBLIC_ASSET_PREFIX` 残留；开启 `images.formats: ["image/avif", "image/webp"]` 与 `cms.leadtopmedia.com` `remotePatterns`；新增全局安全响应头（`X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`、`Permissions-Policy`、`Content-Security-Policy`）。
  - 同步清理 `app/layout.jsx`、`components/LeadtopHomepage.jsx`、`components/HeliosExperience.jsx` 中的 `NEXT_PUBLIC_ASSET_PREFIX` 前缀逻辑。
- **P1-7/P1-8 技术 SEO、AI-SEO 与结构化数据体系**：
  - 新建 `lib/site.js` 统一规范主域名（默认 `https://www.leadtopmedia.com`）、元数据构造（`canonical`、`openGraph`、`twitter`、避免重复标题后缀）与安全 JSON-LD 序列化（`<` 转义为 `\u003c`）。
  - `app/layout.jsx` 保留原有 Google Search Console 验证码，补齐双系统品牌默认标题/描述/OG/Twitter 及 `Organization` + `WebSite` JSON-LD；全站所有页面（`/`、`/polaris`、`/helios`、`/cases`、`/aboutus`、`/contactus`、`/services/[slug]`、`/blog`、`/blog/[slug]`、`/privacy`、`/terms`）补齐完整元数据与对应 `FAQPage`/`Service`/`ContactPage`/`Article`/`BreadcrumbList` JSON-LD。
  - `app/sitemap.js` 补全 `/cases`、`/privacy`、`/terms` 与固定 `STATIC_LAST_MODIFIED`，动态文章保持 `post.modified`；`lib/wordpress.js` 的 `getPostsForSitemap()` 支持最多 50 页分页抓取。
  - 新建 `public/llms.txt` 提供面向 AI 检索的结构化品牌与路由索引。
- **P1-9/P1-10 无障碍（A11y）与 WCAG AA 对比度修复**：
  - `components/SiteChrome.jsx` 与 `components/LeadtopHomepage.module.css` 为关闭态桌面 MegaMenu 和移动端菜单补齐 `inert` 与 `visibility: hidden/visible`，杜绝隐藏菜单截获键盘焦点。
  - 全站调暗橙色主强调 `--sun-strong`（`#cb6808`/`#c9680d` → `#a85200`）、弱化灰度文本（`#9299a6`/`#8b95a4`/`#a1a7b0`/`#7e8796` → `#5f697a`）与 `/cases` CTA 文本（`#654717` → `#3d2807`），满足 WCAG AA 对比度要求。
- **P1-11/P1-12 博客容错、分页与前端归因健壮性**：
  - `lib/wordpress.js` 区分 `getPosts()` 异常态（返回 `error: true`）与空列表；`getPostBySlug()` 仅在 WP 返回 200 空数组时返回 `null`，上游异常继续抛出以保留 Next.js ISR 旧缓存；`getNextPost()` 优先使用 `date_gmt`。
  - `app/blog/page.jsx` 先在全部分类中匹配 `activeCategory` 再切片展示（不丢失第 5+ 分类激活态），错误态渲染可恢复提示而非“即将发布”，越界页码纳入 `hasQuery` 提供返回入口；`ArticleToc.jsx` 为剪贴板与系统分享增加 `try/catch` 降级提示。
  - `lib/inquiry-client.js` 增加 15s 请求超时与友好报错，净化 `landing_url` 仅保留白名单 UTM 参数，带新 UTM 访问时覆盖旧归因。
- **P1-13/P1-14 信息架构闭环与可信文案校准**：
  - 导航与页脚接入 `/services/consultation`（“增长咨询与项目诊断”）、`/cases?type=B2B`、`/cases?type=DTC`，并将“关于我们”子项统一映射至 `/aboutus`、`/aboutus#history`、`/aboutus#partner-credentials`、`/aboutus#culture`、`/blog`；`/cases` 支持读取 URL `?type=` 参数初始化筛选；`servicePageData.js` 将 `consultation` 纳入关联服务推荐。
  - 清理夸大/无出处/错别字/孤立品牌文案：移除 `800%`、`$300,000,000`、`37.8 亿`、`73%`、`仅需 3 分钟`、`70% 客户完成全年业绩目标`、`元翼` 等表述；修正 `"EMD"` → `"EDM"`、`物联网行为分析调研` → `互联网市场与用户行为调研`、`入场咨询答疑` → `日常咨询答疑`、重复的 `后续目标` 流程项与 `旧站创意案例` alt；差异化 Helios 3 个行业案例结果描述并标注 `（示例）`。

### P2（高价值代码与交互细节）

- **P2-1**：`ServiceDetailPage.module.css` 将 `.page` 的 `overflow: hidden` 改为 `overflow-x: clip; overflow-y: visible;`，恢复 `.processSection > .sectionIntro` 粘性定位。
- **P2-4**：4 处询盘表单全部加入 `if (isSubmitting) return;` 防连点保护；`ContactForm.jsx` 错误状态改用 `WarningCircle` 图标。
- **P2-5**：首页 `<SiteHeader>` / `<SiteFooter>` 移至 `<main id="main-content">` 外；`PolarisExperience.jsx` 装饰性 `quoteMock` 添加 `inert aria-hidden="true"` 与 `tabIndex={-1}`，`.advantageTabs button:focus-visible` 恢复清晰焦点环；`SystemAdvantageExplorer.jsx` 补全 `aria-controls`/`tabpanel` 与键盘方向键/Home/End 导航；`HeliosExperience.jsx` 将 12 个非交互按钮改为语义 `<span>`，`MiniLineChart` 改用 `aria-hidden="true"`，`.reveal-block` 查询限定至组件 `containerRef`。
- **P2-6 / P2-8**：`/contactus` 电话与邮箱改为 `tel:` / `mailto:` 可点击链接；Polaris 案例区中文化并增加 `/cases?type=B2B` 入口；切换 Polaris 图标导入为客户端包并清理多处未使用导入与无用状态。

---

## 2. 修改与新增文件清单

### 新增文件（6 个）

| 文件路径 | 说明 |
| --- | --- |
| `lib/site.js` | 站点域名、元数据构造、JSON-LD 构造与安全序列化工具 |
| `public/llms.txt` | AI 检索与 LLM 友好的站点摘要与规范 URL 索引 |
| `app/privacy/page.jsx` | `/privacy` 隐私政策页面 |
| `app/terms/page.jsx` | `/terms` 使用条款页面 |
| `app/privacy/Legal.module.css` | 法律文档页面样式（符合 WCAG AA） |
| `wordpress/leadtop-inquiries-1.1.8.zip` | 本地重新打包的 WordPress 插件 1.1.8 压缩包（`1.1.7.zip` 保持未改动） |

### 修改文件（39 个）

- **后端 / 配置 / 工具（9 个）**：`next.config.mjs`、`.env.example`、`app/api/inquiries/route.js`、`app/api/revalidate/route.js`、`lib/wordpress.js`、`lib/inquiry-client.js`、`wordpress/leadtop-inquiries/leadtop-inquiries.php`、`wordpress/leadtop-inquiries/includes/class-leadtop-inquiries.php`、`wordpress/leadtop-inquiries/readme.txt`
- **SEO / 路由 / 博客（13 个）**：`app/layout.jsx`、`app/robots.js`、`app/sitemap.js`、`app/page.jsx`、`app/polaris/page.jsx`、`app/helios/page.jsx`、`app/cases/layout.jsx`、`app/aboutus/page.jsx`、`app/contactus/page.jsx`、`app/services/[slug]/page.jsx`、`app/blog/page.jsx`、`app/blog/[slug]/page.jsx`、`app/blog/[slug]/ArticleToc.jsx`
- **导航 / 首页 / 案例 / 博客样式（6 个）**：`components/SiteChrome.jsx`、`components/LeadtopHomepage.jsx`、`components/LeadtopHomepage.module.css`、`app/cases/page.jsx`、`app/cases/Cases.module.css`、`app/blog/Blog.module.css`
- **业务页面 / 表单 / 文案与全局样式（11 个）**：`components/ContactForm.jsx`、`components/CompanyPages.jsx`、`components/CompanyPages.module.css`、`components/PolarisExperience.jsx`、`components/PolarisExperience.module.css`、`components/SystemAdvantageExplorer.jsx`、`components/HeliosExperience.jsx`、`app/globals.css`、`components/servicePageData.js`、`components/ServiceDetailPage.jsx`、`components/ServiceDetailPage.module.css`

---

## 3. 核验证据

| 核验项 | 执行命令 / 方式 | 结果 |
| --- | --- | --- |
| Git 工作区与格式 | `git status -s`、`git diff --check`、冲突标记扫描 | **通过**：仅包含 39 个修改文件与 6 个新增文件，无越界改动、无尾随空白警告、无冲突标记 |
| JS/MJS 语法检查 | `node --check` 覆盖 `next.config.mjs`、`lib/site.js`、`lib/wordpress.js`、`lib/inquiry-client.js`、`app/robots.js`、`app/sitemap.js`、`app/api/inquiries/route.js`、`app/api/revalidate/route.js`、`components/servicePageData.js` | **通过**（9/9 全部退出码 0） |
| Node 单元测试断言 | `node --input-type=module` 实测 `lib/wordpress.js`（`sanitizeWordPressHtml`、`prepareWordPressContent`、`&#99999999;`/`&#x110000;`/`&#55296;` 越界不抛错、`&#65;` 解码、`colspan`/`rowspan` 仅保留在 `td`/`th`、`javascript:` 清除）、`lib/site.js`（默认 `SITE_URL`、`buildPageMetadata`、`serializeJsonLd` 转义 `<`）、`next.config.mjs`（图片与 5 项安全头）、`servicePageData.js`（7 服务及关联项） | **通过**（`ALL_NODE_UNIT_ASSERTIONS_PASSED`） |
| PHP 语法与插件包校验 | `php -l` 检查环境；`unzip -l` 与 `diff -ruN --exclude='.DS_Store'` 比对 `wordpress/leadtop-inquiries-1.1.8.zip` 与源码目录；Node 脚本校验两份 PHP 文件括号/大括号配平并人工复核全部 PHP diff | **环境说明**：本机未安装 `php` 可执行文件（`PHP_BINARY_UNAVAILABLE`），已通过括号配平校验与逐行 diff 复核；`1.1.8.zip` 含 7 个条目、无 `.DS_Store`/`__MACOSX`、与源码完全一致、`1.1.7.zip` 未改动 |
| 跨模块契约与回归扫描 | 校验 4 处询盘表单（`name="consent"` + `/privacy` + `isSubmitting` 守卫）、API/WP 布尔 `consent` 对齐、`SiteChrome.jsx` 全部路由与 `#history`/`#partner-credentials`/`#culture` 目标锚点存在性、首页与 `/cases` 统一免责声明、22 个 JSX 相对导入与标题无重复后缀、8 个 CSS 大括号配平、11 个违禁/旧残留词全量 grep | **通过**：`ALL_CONTRACT_CHECKS_PASSED`、`CSS_PHP_JSX_STRUCTURAL_CHECKS_PASSED`，`wp_http_validate_url`/`GITHUB_PAGES`/`unoptimized: true`/`NEXT_PUBLIC_ASSET_PREFIX`/`"EMD"`/`旧站创意案例`/`800%`/`元翼`/`Replace copy and metrics`/`DEMO /`/`模拟` 均为 **0 命中** |

> 注：当前工作区未安装 `node_modules`（`node_modules/.bin/next` 不存在），本次按约束未执行 `npm install`，因此完整 Next.js 编译构建需在人工安装依赖后执行一次最终验证。

---

## 4. 待人工 / 上线后跟进项

1. **本地安装依赖并执行最终构建与回归预览**：
   - 在有网络环境中运行 `npm install && npm run build`，确认 Next.js 16 生产构建通过，并按 `AGENTS.md` 使用 `npm run dev:preview`（`http://127.0.0.1:3001`）抽查桌面与移动端重点页面（首页、`/cases?type=B2B`、`/polaris`、`/helios`、`/contactus`、`/privacy`、`/terms`、`/blog`）与表单提交流程。
   - 若环境具备 PHP，可在上传前补跑一次 `php -l wordpress/leadtop-inquiries/leadtop-inquiries.php wordpress/leadtop-inquiries/includes/class-leadtop-inquiries.php`。
2. **WordPress 插件按需上线（本次未触达生产服务器）**：
   - 确认无误后，按需将本地生成的 `wordpress/leadtop-inquiries-1.1.8.zip` 安装至 `cms.leadtopmedia.com`。
   - 推荐在生产 `wp-config.php` 中定义 `LEADTOP_REVALIDATE_SECRET` 常量（与 Vercel 侧 `WORDPRESS_REVALIDATE_SECRET` 一致），替代数据库明文存储。
3. **环境变量与反滥用增强（可选按需配置）**：
   - Vercel 环境变量确认 `NEXT_PUBLIC_SITE_URL=https://www.leadtopmedia.com`、`WORDPRESS_URL` 使用 `https://`。
   - 如后续遭遇自动化垃圾询盘，可在前端表单接入 Cloudflare Turnstile Widget 并在 Vercel 配置 `TURNSTILE_SECRET_KEY`（服务端校验逻辑已就绪）；若需跨 Serverless 实例的分布式限流，可再接入 Upstash Redis / Vercel Firewall。
4. **后续 Phase 2 演进规划（本次有意留待下阶段）**：
   - 静态资源体积瘦身与清理（`public/` 大图转 WebP/AVIF、清理根目录 `背景-1.jpg` 及历史 `.next-stale-20260909/`、`.codex-backups/` 等未跟踪残留）。
   - 超大样式表拆分（`app/globals.css`、`PolarisExperience.module.css` 等）与 `LeadtopHomepage.jsx` 中 GSAP 动画的 `prefers-reduced-motion` 深度降级优化。
