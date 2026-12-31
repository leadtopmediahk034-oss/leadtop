# Leadtop 官网全站深度技术、安全与增长审计报告

- **审计日期**：2026-12-30
- **审计范围**：Leadtop 官网代码仓库（Next.js App Router 前台 + `/api/*` 服务端路由 + WordPress 无头 CMS 配套插件 `leadtop-inquiries` / `leadtop-content-tools` + 静态资源与工程配置）
- **审计方式**：纯本地只读静态代码核查与交叉复核（未修改源码，未 SSH 连接生产主机，未发起外部网络请求）
- **核心结论**：当前站点在双增长系统业务架构、WordPress 最小权限角色隔离、`/api/revalidate` Fail-Closed 校验及核心页面语义结构方面已有扎实基础；但在**询盘接口抗滥用与 URL 校验一致性、案例真实性合规口径、全站法律/隐私基础链路、缓存刷新 Webhook 与 HTML 清洗加固、静态资源体积与无障碍对比度、以及 SEO/AI-SEO 覆盖率**方面存在明确改进空间。本次独立核验共确认 **P0 级问题 4 项、P1 级问题 14 项、P2 级问题 9 项**。

---

## 1. 站点全貌与技术架构速览

### 1.1 技术栈与运行模式

| 维度 | 当前实现 | 关键文件 |
| --- | --- | --- |
| 前端框架 | Next.js `^16.2.10`（App Router）+ React `^19.2.1`（ESM） | `package.json:1-24` |
| 图标与动效 | `@phosphor-icons/react ^2.1.10`、`gsap ^3.15.0`（含 `ScrollTrigger` 动态导入） | `package.json:16-22`、`components/CompanyPages.jsx:178-259` |
| 样式体系 | 全局 `app/globals.css`（5,583 行 / 99 KB）+ 6 个 CSS Modules，全站共 13,453 行 / 约 338 KB CSS | `app/globals.css`、`components/*.module.css`、`app/*/*.module.css` |
| 构建与部署 | 生产主站部署于 Vercel（`www.leadtopmedia.com`），`next.config.mjs` 同时保留 `GITHUB_PAGES=true` 静态导出分支（`output: "export"` + `basePath: "/leadtop"`），全站启用 `images: { unoptimized: true }` | `next.config.mjs:1-17`、`docs/security-incident-webshell-2026-07-21.md:288-290` |
| 后端与 CMS 架构 | Headless WordPress（`https://cms.leadtopmedia.com`）负责新闻文章与私有询盘存储；Next.js 通过 REST API 拉取文章（ISR 300s 缓存 + 标签/路径按需刷新），通过服务端路由转发询盘 | `lib/wordpress.js`、`app/api/inquiries/route.js`、`app/api/revalidate/route.js` |
| WordPress 自定义插件 | ① `leadtop-inquiries` v1.1.7（私有 CPT `leadtop_inquiry`、REST 写入接口、异步邮件通知、CSV 导出、文章变更缓存刷新 Webhook）；② `leadtop-content-tools` v1.0.0（Gutenberg 文章骨架、区块样板与发布检查清单） | `wordpress/leadtop-inquiries/**`、`wordpress/leadtop-content-tools/**` |
| 静态资源规模 | `public/` 共 78 个有效资源文件（不含 `.DS_Store`），总计 **56.94 MB** | `public/**` |

### 1.2 路由与页面清单

| 路由 | 页面定位 | 渲染 / 缓存策略 | 表单 / 关键集成 |
| --- | --- | --- | --- |
| `/` | 品牌首页（Polaris + Helios 双系统总览） | 静态/客户端交互组件 | 诊断表单（`growth_priority`） |
| `/polaris` | Polaris B2B 外贸独立站增长系统 | 静态/客户端交互组件 | B2B 诊断表单（`polaris_b2b_diagnosis`） |
| `/helios` | Helios B2C/DTC 独立站增长引擎 | 静态/客户端交互组件 | DTC 诊断表单（`helios_dtc_diagnosis`） |
| `/services/[slug]` | 7 个专项服务详情页（`websitedesign`、`mediabuy`、`ads`、`ui`、`socialmedia`、`incubation`、`consultation`） | `generateStaticParams` 预生成 | CTA 导向 `/contactus` |
| `/cases` | 客户案例展示与分类筛选 | Client Page + `layout.jsx` 元数据 | 卡片跳往对应系统/服务页 |
| `/blog` | 新闻资讯列表、顶部重点轮播、分类筛选与搜索 | ISR `revalidate = 300`（读取 `searchParams`） | WordPress REST API |
| `/blog/[slug]` | 新闻文章详情、目录（TOC）、分享与下一篇 | ISR `revalidate = 300` + `dynamicParams = true` + `generateStaticParams`（上限 100） | WordPress REST API + `Article` JSON-LD |
| `/aboutus` | 公司历程、合作资质、双系统与企业文化 | 静态/GSAP 滚动动效 | CTA 导向 `/contactus` |
| `/contactus` | 联系我们与详细咨询表单 | 静态/客户端表单 | 详细咨询表单（`contact_consultation`） |
| `/api/inquiries` | 询盘接收、校验与 WP 转发 | `force-dynamic` / `nodejs` | Basic Auth 写入 WP `leadtop/v1/inquiries` |
| `/api/revalidate` | WP 文章变更触发的按需缓存刷新 | `force-dynamic` / `nodejs` | Bearer Token + `revalidateTag`/`revalidatePath` |
| `/robots.txt`、`/sitemap.xml` | 搜索引擎抓取规则与站点地图 | `app/robots.js`、`app/sitemap.js`（`revalidate = 300`） | 动态拼接服务页与 WP 文章 |

---

## 2. 亮点与已有优势

1. **核心 API 与 WordPress 权限隔离基础扎实**
   - `/api/revalidate` 在未配置 `WORDPRESS_REVALIDATE_SECRET` 时采用 Fail-Closed 策略返回 HTTP 503，并使用 `node:crypto` 的 `timingSafeEqual` 比对密钥（`app/api/revalidate/route.js:8-20`）。
   - `/api/inquiries` 在缺失 WP 环境变量时同样 Fail-Closed 返回 503，响应统一附带 `Cache-Control: no-store`，对外隐藏上游报错细节并配置了 10 秒超时（`app/api/inquiries/route.js:34-39,119-149`）。
   - `leadtop-inquiries` 插件建立了最小权限专用角色 `leadtop_inquiry_api`（仅含 `read` 与 `create_leadtop_inquiries`）、私有非公开 CPT（`public => false`、`show_in_rest => false`）及 REST `permission_callback` 鉴权；后台保存、批量操作与 CSV 导出均执行 nonce 与 capability 校验，全程使用 WP 原生 API 无手写 SQL 拼接，不存在 SQL 注入面（`wordpress/leadtop-inquiries/includes/class-leadtop-inquiries.php:86-210,432-442,571-606,942-946`）。
   - `leadtop-content-tools` 插件为纯只读编辑辅助插件，无用户输入处理、数据库写操作、外网请求或自定义接口，代码简洁无安全隐患（`wordpress/leadtop-content-tools/includes/class-leadtop-content-tools.php:1-197`）。
   - 两款插件打包产物（`wordpress/leadtop-inquiries-1.1.7.zip`、`dist/leadtop-inquiries.zip`、`wordpress/leadtop-content-tools-1.0.0.zip`）经逐字节比对与各自源码目录完全一致，且均未将 `.DS_Store` 打入 zip 包。
2. **业务产品化结构清晰且具备多套动效降级保护**
   - 站点围绕 B2B（Polaris）与 B2C/DTC（Helios）两条业务线组织，所有静态资源在当前代码中**无断链**（`servicePageData.js:1` 引用的 18 个 `services-legacy/*` 文件全部存在），并配置了 `app/icon.png` 与 `app/apple-icon.png`。
   - 全站核心样式与动效均尊重 `prefers-reduced-motion`（`app/globals.css:4179`、`components/LeadtopHomepage.module.css:558`、`components/PolarisExperience.module.css:3792`、`components/CompanyPages.module.css:410`、`components/ServiceDetailPage.module.css:190`、`app/blog/Blog.module.css:262`、`components/CompanyPages.jsx:189`、`components/HeliosExperience.jsx:352`）。
   - 首页 `SuccessStories` 轮播已实现 `inert={!selected}`、键盘左右方向键、触摸滑动与 `aria-live="polite"`，交互无障碍实现规范（`components/LeadtopHomepage.jsx:337-362`）。
   - `.env.example` 未包含任何真实凭据，`.gitignore` 已屏蔽 `.env` 与 `.env.*`（仅保留 `!.env.example`）。

---

## 3. 核心问题清单

### P0（高危安全、核心业务可用性或直接合规冲突，需优先阻断）

#### P0-1. 询盘接口 `/api/inquiries` 限流可被并发/多实例绕过、缺少跨站来源校验与严格体积限制、防刷机制过于单薄
- **证据位置**：`app/api/inquiries/route.js:6-9,41-59,87-105`
- **问题详情与影响**：
  1. **单实例内存限流失效**：`rateLimitStore` 为进程内 `Map`（`:9,47-59`），在 Vercel Serverless 多实例扩缩容与冷启动环境下无法跨实例共享计数；当活跃 key 超过 500 且均未过期时，清理逻辑无法淘汰旧项，每次请求都会触发 `O(N)` 全表扫描。
  2. **IP 提取兜底缺陷**：`clientIp()`（`:41-45`）在缺少转发头时将所有请求归入 `"unknown"` 共享桶（5 次请求即可触发全局误伤 429 DoS）；若未来部署在非 Vercel 代理链路下，直接信任 `x-forwarded-for` 首个 IP 亦可被客户端伪造绕过限流。
  3. **缺少 `Content-Type` 与同源校验**：`POST` 未验证 `Content-Type: application/json` 及 `Origin` / `Sec-Fetch-Site`，跨站攻击者可通过 `Content-Type: text/plain` 发起简单跨站 POST 绕过 CORS 预检并被 `request.json()` 解析（`:91-95`）。
  4. **请求体大小校验可绕过**：仅检查 `Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES`（`:88-89`），发送 `Transfer-Encoding: chunked` 请求或非数字头（`NaN > 32768 === false`）均可绕过 32 KB 上限。
  5. **防刷能力薄弱**：仅依赖静态隐藏字段 `website_confirm`（`:99-101`），自动化脚本直调接口不传该字段即可无限灌水 WordPress 询盘表并耗尽 SMTP 邮件配额。
- **修复建议**：
  - 将限流迁移至分布式存储（如 Upstash Redis / Vercel KV 或 Cloudflare WAF 规则），基于平台注入的真实客户端 IP 限流并避免共享 `"unknown"` 桶；
  - 强校验 `Content-Type` 必须包含 `application/json`，校验 `Origin` / `Sec-Fetch-Site` 白名单；
  - 读取原始请求体并按实际字节数截断或拒绝超过 32 KB 的负载后再执行 `JSON.parse`；
  - 接入 Cloudflare Turnstile 或同类无感人机验证，在 `/api/inquiries` 服务端完成 token 核验。

#### P0-2. WordPress REST 接口使用 `wp_http_validate_url()` 同时导致合法询盘静默丢失（502）、盲 DNS SSRF 与参数 Schema 校验绕过
- **证据位置**：`wordpress/leadtop-inquiries/includes/class-leadtop-inquiries.php:236-263`；`app/api/inquiries/route.js:78-85,113-115,138-140`；`lib/inquiry-client.js:18-20`
- **问题详情与影响**：
  1. **合法询盘静默失败（返回 502）**：插件对 `site`、`website`、`landing_url`、`referrer` 四个字段使用 `wp_http_validate_url()`，该函数会同步执行 `gethostbyname()` DNS 解析，并拒绝内网 IP、非常规端口及无法解析的新域名。当访客从企业内网/代理/测试端口跳转而来（`document.referrer` 自动写入 `referrer`），或填写尚未完成解析的新建独立站域名时，Next.js 的 `validHttpUrl()`（仅做 URL 语法检查）放行，WordPress 返回 HTTP 400，Next.js 在 `:138-140` 将其统一掩盖为 HTTP 502，导致真实商机静默丢失。
  2. **盲 DNS SSRF 与 PHP-FPM Worker 耗尽**：单次询盘请求可触发 WordPress 服务器对外发起最多 4 次同步 DNS 查询；攻击者提交解析极慢或恶意构造的域名，叠加 P0-1 限流缺口即可拖死 WordPress PHP-FPM 工作进程。
  3. **REST 默认类型与长度校验被覆盖**：WordPress REST API 在字段同时定义自定义 `validate_callback` 时会跳过默认的 `rest_validate_request_arg()`，导致 `site`、`email`、`website`、`landing_url`、`referrer` 声明的 `type: 'string'` 和 `maxLength`（2048 / 254）在 WP 侧实际不生效；若直调 WP 接口传入数组可能触发 PHP 8 `TypeError`。
- **修复建议**：
  - 移除 `wp_http_validate_url()`，改为纯本地语法校验回调：显式检查 `is_string( $value )`、字节/字符长度不超过 `maxLength`、`wp_parse_url()` 校验 scheme 仅为 `http`/`https` 且 `host` 非空；
  - 对 `email` 的 `validate_callback` 同步补全 `is_string( $value )` 与 `strlen( $value ) <= 254` 校验；
  - 在 `/api/inquiries` 中区分上游 4xx 参数校验错误与 5xx 服务故障并记录脱敏日志，避免合法询盘被无声丢弃。

#### P0-3. 首页与案例页对同一组案例数据的“真实性 / 模拟”口径直接矛盾，存在信任与合规风险
- **证据位置**：`components/LeadtopHomepage.jsx:152-174,181`；`app/cases/page.jsx:10-14,34,36`
- **问题详情与影响**：
  - `components/LeadtopHomepage.jsx:152` 代码注释明确写着 `// Replace copy and metrics with approved case evidence before publishing.`，但页面在无任何“模拟/示意”提示的情况下直接展示三组量化结果（`150%` 有效询盘增长、`38.6%` MQL 占比、`200%` 首销目标达成率、`5.0` 广告 ROI、`1.38亿+` 曝光、`906万+` 互动），且同页 FAQ（`:181`）声称“这些数据来自既有项目 PPT 的阶段复盘”。
  - 然而 `app/cases/page.jsx:10-14,34,36` 展示完全相同的三个案例与指标，却在卡片与翻转面板中明确标注 `DEMO / 01`、`CASE DATA · 模拟` 与 `<small>模拟</small>`。
  - 决策型 B2B 客户从首页点进 `/cases` 会立即发现口径冲突，严重损害品牌专业度与可信度，并存在虚假/误导性宣传合规风险。
- **修复建议**：
  - 立即由业务与法务团队统一事实口径：若数据确为经客户授权或可核验的历史阶段复盘，去除 `/cases` 的 `DEMO` / `模拟` 标签，补齐统计时间周期、行业背景与“历史个案不构成承诺”免责声明；若目前仍为占位演示数据，必须在首页同步标注“示意数据”并移除 FAQ 中“来自既有项目 PPT”的表述，尽快替换为真实脱敏案例。

#### P0-4. 全站页脚 3 个关键法务/站点链接全部失效，且询盘隐私同意链路前后端断链
- **证据位置**：`components/SiteChrome.jsx:143`；`app/api/inquiries/route.js:11-32,61-76`；`wordpress/leadtop-inquiries/includes/class-leadtop-inquiries.php:271-275,326,989`；`components/ContactForm.jsx:83`
- **问题详情与影响**：
  - 全站共用的 `SiteFooter`（`components/SiteChrome.jsx:143`）包含 `隐私政策`（`#privacy`）、`使用条款`（`#terms`）、`网站地图`（`#sitemap`）三个链接，但全站没有任何对应锚点或路由，在所有子页面上均跳回 `/#privacy`、/#terms、/#sitemap 成为死链。
  - 站点通过 4 个询盘表单收集姓名、手机号、微信号、邮箱、公司及访问归因数据，WordPress 插件后端已专门预留 `consent` 参数（`:271-275`）与导出列 `隐私同意`（`:989`），但所有前端表单均无隐私政策勾选框与有效链接，`/api/inquiries` 也未在 `FIELD_LIMITS` / `normalizePayload` 中转发 `consent`，导致后台与导出 CSV 中 `隐私同意` 字段恒为“否”。
- **修复建议**：
  - 新建 `/privacy`（隐私政策）与 `/terms`（使用条款）独立页面，将页脚 `网站地图` 指向 `/sitemap.xml`（或新建可读 HTML 站点地图页）；
  - 在 4 个询盘表单中增加“阅读并同意《隐私政策》”显式勾选控件，在 `/api/inquiries` 白名单转发布尔值 `consent` 至 WordPress，形成完整合规闭环。

---

### P1（高优先级安全加固、性能、无障碍、SEO 与文案可信度问题）

#### P1-1. WP 缓存刷新 Webhook 存在 SSRF 风险且密钥明文存库并回显到后台 HTML（7.21 事故未闭环加固项）
- **证据位置**：`wordpress/leadtop-inquiries/includes/class-leadtop-inquiries.php:694-695,744,814-836`；对照 `docs/security-incident-webshell-2026-07-21.md:282-283`
- **问题详情与影响**：
  - `revalidate_url` 仅做 `esc_url_raw()`（允许 `http://`、回环地址或内网元数据 IP），并在 `:821` 直接调用 `wp_remote_post()` 而非 `wp_safe_remote_post()`，存在 SSRF 及通过明文 HTTP 泄露 `Bearer` 密钥的风险。
  - `revalidate_secret` 明文保存在 `wp_options` 中，并在设置页 `:744` 通过 `value="<?php echo esc_attr( $options['revalidate_secret'] ); ?>"` 直接输出到页面 DOM。回顾 7.21 安全事故（管理员账号接管及历史 SQLi 漏洞场景），任意后台读取或选项表泄露都会直接暴露刷新密钥。
- **修复建议**：改用 `wp_safe_remote_post()` 并强制 `revalidate_url` 为 `https://` 且命中允许域名白名单；支持在 `wp-config.php` 中通过常量（如 `LEADTOP_REVALIDATE_SECRET`）注入密钥；后台设置表单改用留空占位模式（不向 HTML 回显已存密钥，仅在管理员输入新值时覆盖）。

#### P1-2. WordPress HTML 清洗器存在码点越界崩溃与正则局限、`featuredImage` 未过滤协议，且全站缺少安全响应头/CSP
- **证据位置**：`lib/wordpress.js:17-24,57-60,79-99,146`；`app/blog/[slug]/page.jsx:86,97,113`；`app/blog/page.jsx:94`；`app/blog/BlogFeatured.jsx:32`；`next.config.mjs:1-17`；对照 `docs/security-incident-webshell-2026-07-21.md:279-280`
- **问题详情与影响**：
  - `decodeEntities()`（`lib/wordpress.js:21`）对数值 HTML 实体直接调用 `String.fromCodePoint(numeric)` 而未校验 `0 <= numeric <= 0x10FFFF`；文章中一旦出现超范围数值实体（如 `&#99999999;`），会抛出未捕获的 `RangeError`，导致文章详情页异常返回 404 或整个 `/blog` 列表崩溃为空。
  - `sanitizeWordPressHtml()` 基于手写正则，无法修复不平衡开闭标签（多余 `</div>` 可破坏外部布局），且 `sanitizedAttributes()`（`:57-60`）对 `a`/`img` 以外的所有标签均允许 `colspan`/`rowspan`（会破坏 `prepareWordPressContent` `:105` 的 `<h2>`/`<h3>` 目录正则匹配）。
  - `featuredImage`（`:146`）直接透传 `media?.source_url` 渲染至 `<img>`，未经过 `safeUrl()` 协议与受信任域名校验。
  - `next.config.mjs` 及全站未配置 `Content-Security-Policy`、`X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy` 等浏览器侧纵深防御响应头。
- **修复建议**：
  - 校验 `numeric >= 0 && numeric <= 0x10FFFF`（并过滤代理项区间 `0xD800–0xDFFF`）；
  - 将手写正则清洗替换为成熟 AST/DOM 清洗库（如 `sanitize-html` 或 `isomorphic-dompurify`），并对 `featuredImage` 强制校验 `https:` 与 CMS 媒体域名白名单；
  - 在 `next.config.mjs` 中配置 `async headers()`，添加 `X-Content-Type-Options: nosniff`、`X-Frame-Options: DENY`、`Referrer-Policy: strict-origin-when-cross-origin` 与分阶段收紧的 `Content-Security-Policy`。

#### P1-3. `lib/wordpress.js` 缺少请求超时、故障静默吞错导致文章返 404/空态误导，且 Sitemap/静态参数截断于 100 篇
- **证据位置**：`lib/wordpress.js:151-158,160-179,194-203,242-249`；`app/blog/[slug]/page.jsx:16-19,47`；`app/blog/page.jsx:104-106`；`app/sitemap.js:10,15`
- **问题详情与影响**：
  - `wordpressFetch()`（`lib/wordpress.js:151-158`）未设置 `AbortSignal.timeout()`，CMS 响应挂起时可能长时间阻塞 SSR/ISR 渲染函数直至平台超时。
  - 上游 5xx 或网络抖动时：`getPostBySlug()` 捕获异常返回 `null` 被转为 HTTP 404（`app/blog/[slug]/page.jsx:47`，搜索引擎抓取到 404 存在掉索引风险）；`getPosts()` 返回空数组使 `/blog` 误显“第一篇增长洞察即将发布”（`app/blog/page.jsx:105`）；`getPostsForSitemap()` 静默返回 `[]` 且无日志（`lib/wordpress.js:242-249`），会瞬间清空 sitemap 中全部博客文章 URL。
  - `getPostsForSitemap()`（`:244`）与 `generateStaticParams()`（`app/blog/[slug]/page.jsx:17`）仅拉取第 1 页 `per_page=100`，未按响应头 `x-wp-totalpages` 循环翻页，文章超过 100 篇后旧文章将从 sitemap 与预渲染列表中静默消失。
- **修复建议**：为 `wordpressFetch` 增加 `signal: AbortSignal.timeout(8000)`；区分“上游确认 404/空数据”与“5xx/超时网络故障”，后者应抛错让 ISR 保留陈旧缓存或呈现降级错误页而非伪装成 404/空站；为 `getPostsForSitemap()` 按 `x-wp-totalpages` 实现全量分页并记录失败日志。

#### P1-4. WP 询盘 CSV 导出公式注入防护不完整且全量加载无分页
- **证据位置**：`wordpress/leadtop-inquiries/includes/class-leadtop-inquiries.php:948-956,982,1002-1008`
- **问题详情与影响**：
  - `:982` 导出 `_leadtop_owner`（负责人）字段时未调用 `$this->csv_safe()`。
  - `csv_safe()`（`:1004`）正则 `/^[=+\-@]/` 未覆盖前导空格/制表符/回车后的公式前缀（如 `\t=cmd|...`、` =SUM(...)`）以及管道符 `|`，在 Excel/WPS 打开时仍存在公式注入风险。
  - `:952` 使用 `posts_per_page => -1` 将全部询盘一次性读入内存，长期积累后易触发 PHP 内存上限或导出超时。
- **修复建议**：对 `_leadtop_owner` 及所有字符串导出列统一应用 `csv_safe()`；收紧判断为 `/^[\s\t\r\n]*[=+\-@|\t\r]/`（或对任意以空白/制表符/公式符开头的值统一前置单引号 `'`）；改为每批 200 条分页查询并结合 `flush()` 流式写入 `php://output`。

#### P1-5. 询盘通知邮件 `Reply-To` 头存在分隔符注入风险，且正文遗漏 `product`（公司主营产品）字段
- **证据位置**：`wordpress/leadtop-inquiries/includes/class-leadtop-inquiries.php:37,919,929-931`；`components/ContactForm.jsx:62`
- **问题详情与影响**：
  - `:930` 拼接 `'Reply-To: ' . sanitize_text_field( $data['name'] ) . ' <' . sanitize_email( $data['email'] ) . '>'`；`sanitize_text_field()` 虽会去除换行符，但未剔除 `,`、`"`、`;`、`<`、`>` 等 RFC 5322 地址分隔符，提交包含逗号或尖括号的 `name` 可向 `Reply-To` 注入额外收件人或破坏邮件头解析。
  - `:919` 通知邮件字段循环列表遗漏了已在 `:37` 定义的 `'product'`（`公司主营产品`），导致访客在 `/contactus`（`components/ContactForm.jsx:62`）填写的主营产品信息在顾问收到的邮件通知中静默丢失（仅 WP 后台与 CSV 可见）。
- **修复建议**：`Reply-To` 仅保留纯 `sanitize_email( $data['email'] )`（或严格正则剔除显示名中的 `, " ; < > ( ) : \` 字符）；将 `'product'` 加入 `:919` 通知字段列表。

#### P1-6. `GITHUB_PAGES` 静态导出模式与 `/api/*` 及动态博客路由不兼容，且全站 `NEXT_PUBLIC_ASSET_PREFIX` 前缀处理不统一
- **证据位置**：`next.config.mjs:1-10`；`app/api/inquiries/route.js:3-4,87`；`app/api/revalidate/route.js:5-6,14`；`app/blog/page.jsx:8,37-38`；`app/blog/[slug]/page.jsx:9-10`；`lib/inquiry-client.js:53`；`components/SiteChrome.jsx:51`；`components/CompanyPages.jsx:277,315,319,323,327,358,366,407,411,415,488,543,560`；`components/servicePageData.js:1`；`app/cases/page.jsx:11-13`；`components/HeliosExperience.jsx:407,461,900`；`components/PolarisExperience.module.css:157,2552,4296,4823,6004,6041,6228`
- **问题详情与影响**：
  - `GITHUB_PAGES=true` 时启用 `output: "export"` + `basePath: "/leadtop"`，与 `force-dynamic` 的 `/api/inquiries`、`/api/revalidate`、`dynamicParams = true` 的 `/blog/[slug]` 以及依赖运行时 `searchParams` 的 `/blog` 存在根本性构建冲突（仓库中忽略的 `out/` 为 7 月旧导出快照，不含 `/api` 与 `/blog`）。
  - `lib/inquiry-client.js:53` 硬编码 `fetch("/api/inquiries")`，在静态托管与 `/leadtop` 子路径下均会 404；同时仅有 `app/layout.jsx:11`、`LeadtopHomepage.jsx:29` 与 `HeliosExperience.jsx:8` 拼接了 `NEXT_PUBLIC_ASSET_PREFIX`，而 `SiteChrome.jsx`、`CompanyPages.jsx`、`servicePageData.js`、`app/cases/page.jsx`、`PolarisExperience.module.css` 及 `HeliosExperience.jsx` 部分 `<Image>` 直接硬编码根相对路径，在 `basePath` 模式下会导致 Logo 与大量页面图片全部破图。
- **修复建议**：鉴于生产已稳定运行于 Vercel，明确下线并移除废弃的 `GITHUB_PAGES` / `output: "export"` 分支、旧 `out/` 目录及冗余的 `NEXT_PUBLIC_ASSET_PREFIX` 拼接逻辑；若确需保留静态预览能力，应隔离独立构建配置并提供可配置的外部询盘提交端点。

#### P1-7. 全站禁用 Next.js 图片优化且叠加多张 1.8–3.3 MB 未压缩原图，显著拖累 LCP 与移动端首屏加载
- **证据位置**：`next.config.mjs:12-14`；`public/leadtop/about/culture-team-art.png`（3.33 MB）、`public/leadtop/about/credentials/team-credentials-wall.jpg`（3.03 MB）、`public/leadtop/success-stories/outdoor-lifestyle-v2.png`（2.23 MB）、`public/polaris/proof.png`（2.21 MB）、`public/leadtop/success-stories/precision-manufacturing-v2.png`（1.91 MB）、`public/helios/assets/hero.png`（1.85 MB）、`public/polaris/assets/hero-command-center.png`（1.84 MB）、`public/helios/assets/traffic.png`（1.82 MB）、`public/leadtop/hero/homepage-banner-independent-growth.png`（1.66 MB）
- **问题详情与影响**：
  - `next.config.mjs:12-14` 写死了 `images: { unoptimized: true }`（原为静态导出妥协配置），导致 Vercel 线上所有 `<Image>` 组件均跳过自动 WebP/AVIF 转码与按视口尺寸缩放，移动端访客直接下载数 MB 级桌面原图（如首页 Hero 图 1.66 MB、Polaris 首屏图 1.84 MB、Helios 首屏图 1.82–1.85 MB、关于页多张 3 MB+ 原图），直接拉高 LCP、消耗移动带宽并影响 Core Web Vitals 排名信号。
- **修复建议**：在移除静态导出依赖后，关闭 `unoptimized: true`（或配置 `images.formats: ["image/avif", "image/webp"]` 与受信任 CMS `remotePatterns`）；同时对 `public/` 中超过 300 KB 的活跃 PNG/JPEG 原图做离线无损/有损压缩、尺寸裁剪并清除相机/修图 EXIF 元数据。

#### P1-8. 全局 CSS 与页面模块 CSS 严重膨胀（共 13,453 行 / ~338 KB），存在跨路由样式污染与默认隐藏风险
- **证据位置**：`app/globals.css:59-81,4159-4160`（5,583 行 / 99 KB）；`components/PolarisExperience.module.css`（6,285 行 / 112 KB，`.hero {` 重复声明 17 处，含 `:143,3823,4276,5679,5995` 等多层覆盖）
- **问题详情与影响**：
  - `app/globals.css` 在根布局被每一条路由全量加载，却混入了大量 Helios 专属类（`.hero`、`.btn`、`.section-shell` 等）以及作用于全站的 `body::before`/`body::after` 固定层装饰网格（`:59-81`）；同时 `:4159-4160` 定义了 `.reveal { opacity: 0 }`，违背 `DESIGN.md:56`“Content must remain visible by default”原则（若脚本异常将导致区块不可见）。
  - `PolarisExperience.module.css` 因多轮迭代累加形成 6,285 行多层覆盖，维护成本极高且增大首屏关键渲染阻塞 CSS 体积。
- **修复建议**：将 `app/globals.css` 中 Helios 专属样式剥离为 `components/HeliosExperience.module.css`，仅在根 CSS 中保留全局 Design Tokens 与基础 reset；合并清理 `PolarisExperience.module.css` 中已失效的早期覆写层，并确保 `.reveal` 仅在 JS 确认支持 `IntersectionObserver` 后才施加初始过渡态。

#### P1-9. 关闭态导航菜单（桌面 Mega Menu 与移动端抽屉）仍可被键盘 Tab 聚焦
- **证据位置**：`components/SiteChrome.jsx:114,124`；`components/LeadtopHomepage.module.css:70,451`
- **问题详情与影响**：
  - 桌面端 `.megaMenu`（`SiteChrome.jsx:114`）与移动端 `.mobileMenu`（`:124`）在关闭时仅设置 `aria-hidden="true"`，CSS 仅使用 `opacity: 0; pointer-events: none;`（未设置 `visibility: hidden`），且未加 `inert` 属性。
  - 键盘用户在每个页面按 Tab 键时都会落入几十个不可见的导航链接中，既严重破坏键盘导航体验，也直接违反 ARIA 规范（`aria-hidden="true"` 容器内不得包含可聚焦后代元素）。（首页 `SuccessStories` 在 `LeadtopHomepage.jsx:353` 已正确使用 `inert={!selected}`，可直接对齐。）
- **修复建议**：为 `.megaMenu` 添加 `inert={activeMenu !== item.label}`、为 `.mobileMenu` 添加 `inert={!mobileOpen}`，并在关闭态 CSS 中补充 `visibility: hidden`（打开态切换为 `visibility: visible`）。

#### P1-10. 多处正文、标签与交互状态色板未达到 WCAG AA 4.5:1 对比度标准
- **证据位置**（经相对亮度公式复核）：
  - `--sun-strong`（`#cb6808` / `#c9680d`）在 `#fffdf7` 背景上为 **3.74:1 / 3.77:1**，白字 `#ffffff` 在 `#cb6808` 背景上为 **3.80:1**（`components/LeadtopHomepage.module.css:12,74,79`、`app/blog/Blog.module.css:9,64,84,99,110,156`、`components/CompanyPages.module.css:11,97`、`app/globals.css:19`）；
  - `--sun`（`#ec941e` / `#ee9728`）在 `#fffdf7` 上仅为 **2.34:1 / 2.27:1**（`app/globals.css:18`、`components/LeadtopHomepage.module.css:11`）；
  - 辅助文字与占位色：`--faint` `#8b95a4`（**2.98:1**，`app/globals.css:15`）、`#9299a6`（**2.82:1**，`LeadtopHomepage.module.css:8`）、`#7e8796`（**3.56:1**，`PolarisExperience.module.css:2125`）、文章目录序号 `#a1a7b0`（**2.38:1**，`app/blog/Blog.module.css:129`）、案例页底部 CTA 正文 `#654717` 在 `#f4aa3c` 上为 **4.32:1**（`app/cases/Cases.module.css:37`）。
- **问题详情与影响**：违背 `PRODUCT.md:33` 明确的 WCAG AA 可访问性目标，在强光移动屏幕或弱视用户场景下，品牌橙色标签、激活态分页/分类按钮、文章内链与目录编号辨识度不足。
- **修复建议**：将正文/小字号用的 `--sun-strong` 加深至 `#a85200`（在 `#fffdf7` 上对比度约 5.2:1，配白字约 5.3:1），将 `--faint` / 目录编号调整至 `#646f82` 及以上深灰，将案例页 CTA 正文 `#654717` 加深至 `#4a320d`（对比度 > 6.5:1）。

#### P1-11. 全站 SEO 元数据覆盖严重不足，默认 fallback 错位且默认主域名与线上 `www` 规范域名不一致
- **证据位置**：`app/layout.jsx:21-28`；`app/robots.js:2,6`；`app/sitemap.js:7`；`app/page.jsx`、`app/polaris/page.jsx`、`app/helios/page.jsx`、`app/cases/layout.jsx`、`app/aboutus/page.jsx`、`app/contactus/page.jsx`、`app/services/[slug]/page.jsx:19-23`
- **问题详情与影响**：
  - 虽全部 9 类现有路由均已各自覆盖 `title` 和 `description`，但根布局 `app/layout.jsx:26-28` 的默认兜底元数据仍停留在 B2C 专属的 `"Leadtop Helios Growth Engine"`（404 页或未来新增页遗漏配置时会错误透出），且未配置 `title.template`。
  - 社交与规范链接覆盖严重残缺：**9/9 路由缺少 `twitter` card**；**7/9 路由缺少 `alternates.canonical`**（仅 `/blog` 与 `/blog/[slug]` 配置）；**6/9 路由缺少 `openGraph`**（仅博客与 `/services/[slug]` 配置，且服务页缺 `url`/`type`/图片 `alt`）。
  - `app/layout.jsx:22`、`app/robots.js:2`、`app/sitemap.js:7` 默认 fallback 域名为裸域 `https://leadtopmedia.com`，而线上实际规范域名为 `https://www.leadtopmedia.com`（裸域 301 跳转至 `www`，见 `docs/security-incident-webshell-2026-07-21.md:290`）；同时 `robots.js` 与 `sitemap.js` 未剥离 `NEXT_PUBLIC_SITE_URL` 末尾斜杠，存在生成双斜杠 URL（`//sitemap.xml`）的风险。
- **修复建议**：将根默认 `metadata` 改为品牌级双系统文案并统一设置 `title: { default, template: "%s | Leadtop 数字营销" }`；将默认域名统一更新为 `https://www.leadtopmedia.com` 并在 `robots.js`/`sitemap.js` 中执行 `.replace(/\/+$/, "")`；为全部 9 类路由补齐 `alternates.canonical`、`openGraph`（含品牌 OG 默认图）及 `twitter: { card: "summary_large_image" }`。

#### P1-12. Sitemap 遗漏 `/cases` 并伪造静态页 `lastmod`，全站 JSON-LD 结构化数据与 AI-SEO 覆盖不足
- **证据位置**：`app/sitemap.js:8-15`；`app/blog/[slug]/page.jsx:52-64,124`；`app/robots.js:5`；`public/` 目录下无 `llms.txt`
- **问题详情与影响**：
  - `app/sitemap.js:9` 的 `staticRoutes` 遗漏核心转化页 `/cases`，且 `:8,13-14` 对所有静态页与 7 个服务页在每次重新生成时均填充 `new Date()`，会导致搜索引擎忽略 `lastmod` 信号。
  - 全站仅博客详情页输出了一段 `Article` JSON-LD（且 `author` 默认为 `Person: "Leadtop"`、`publisher` 缺少 `logo`、`image` 可为 `undefined`）；首页、`/polaris`、`/helios`、`/services/[slug]`、`/aboutus`、`/contactus` 均缺失 `Organization`、`WebSite`、`Service`、`BreadcrumbList`、`FAQPage`（首页 `LeadtopHomepage.jsx:175` 与 Polaris `PolarisExperience.jsx:347` 已有现成 FAQ 数据）与联系信息 Schema。
  - 官网主推 GEO（AI 搜索优化）能力，但自身缺少 `public/llms.txt` 站点实体摘要文件，`robots.js` 亦未明确说明 AI 检索爬虫抓取策略。
- **修复建议**：将 `/cases` 加入 `app/sitemap.js`，改用真实内容更新日期替代 `new Date()`；在根布局注入 `Organization` + `WebSite` JSON-LD，在核心服务/系统页补充 `Service` + `BreadcrumbList` + `FAQPage` 结构化数据，完善博客 `Article` 的 `publisher.logo`；新增 `public/llms.txt` 汇总公司实体、Polaris/Helios 核心能力与关键页面索引。

#### P1-13. 存在孤立路由 `/services/consultation`，且主导航 19 个二级入口映射空泛未直达目标区块
- **证据位置**：`components/servicePageData.js:326-361`；`components/SiteChrome.jsx:17-28`
- **问题详情与影响**：
  - `/services/consultation`（顾问咨询服务）被自动编入 `sitemap.xml`，但在 `SiteChrome.jsx` 顶部导航、页脚及全部 7 个服务页的 `related` 推荐中**零内链入口**，属于孤立页面，爬虫权重与访客发现率极低。
  - `SiteChrome.jsx:17-18` 的 11 个 B2B/B2C 行业入口全部指向 `/#systems`；`:21` 的 3 个案例分类入口全部指向未带筛选参数的 `/cases`；`:28` 的 5 个“关于我们”子项（公司介绍、专业团队、合作伙伴、加入我们、公司动态）全部指向裸 `/aboutus`，未利用页面已有的 `#history`、`#partner-credentials`、`#culture` 等锚点，也无对应筛选联动。
- **修复建议**：在 `SiteChrome.jsx` 与相关服务 `related` 中为 `/services/consultation` 补齐入口（或与 `/services/incubation` 合并并做 301 重定向）；为 `/cases` 支持 `?type=B2B|DTC|BRAND` 查询参数供导航直达；为“关于我们”下拉项精准挂接 `#services`、`#history`、`#partner-credentials`、`#culture` 锚点，并精简无对应内容的占位菜单项。

#### P1-14. 服务详情页与公司页存在多处无来源极端数字、成立年限冲突、产品线断层及旧站遗留错漏文案
- **证据位置**：`components/servicePageData.js:4,9,17-18,33,96,113,122,158,218,264,274,292,330,344,352,356`；`components/CompanyPages.jsx:33,461`；`app/aboutus/page.jsx:5`；`components/HeliosExperience.jsx:297-318,452`
- **问题详情与影响**：
  - **极端/无来源/过时宣称**：`投资回报率飙升 800%`（`servicePageData.js:158`）、`ROAS 效果提升 800%`（`:344`）、`$300,000,000` 与 `500+ 实战项目`（`:17,96,292,330`）、`70% 的合作客户达到或完成 2025 全年业绩目标`（`CompanyPages.jsx:461`，无样本量与口径说明）、过时且无出处的 `37.8 亿在线用户` 与 `73% 营销人员`（`servicePageData.js:264,274`）。
  - **品牌事实自相矛盾**：`servicePageData.js:218,292,330` 宣称服务客户 `12 年`，但 `CompanyPages.jsx:33` 写明 `2016 年成立`（截至 2026 年为 10 年）；`app/aboutus/page.jsx:5` metadata 与 `servicePageData.js:113` 提及“元翼智投聚合平台/元翼系统”，但 `CompanyPages.jsx` 正文完全未出现该产品。
  - **旧站直迁/机翻/重复/错别字**：`在网络上留下足迹，仅需 3 分钟。`（`servicePageData.js:18`，直接违背 `PRODUCT.md:20` 避免廉价模板建站印象的定位）、`"扩大邮寄名单或增加下一次活动的出席率"`（`:122` 典型英文直译）、`fullFunnelProcess` 中 `"后续目标"` 整组条目复制了 `"营销思维"`（`:4,9`）、`"物联网行为分析调研"`（`:352`，疑为“互联网”笔误）、`"入场咨询答疑"`（`:356`，疑为“日常/入企”笔误）；`HeliosExperience.jsx:452` 误写 `"EMD"`（应为 `EDM`），`:297-318` 三个不同行业案例的 `result` 字段逐字完全重复。
- **修复建议**：对照 `PRODUCT.md` 的克制专业品牌调性，全面清理 7 个旧站迁移服务页的夸张数字与翻译腔；统一成立年份/服务年限表述及“元翼”产品口径；修正 `fullFunnelProcess` 重复步骤、错别字（`EMD` → `EDM` 等）与 Helios 三个行业案例的差异化阶段结果描述。

---

### P2（中低优先级体验优化、语义与工程卫生）

#### P2-1. 服务详情页 `.page { overflow: hidden }` 破坏左侧流程导语吸顶效果
- **证据位置**：`components/ServiceDetailPage.module.css:18,75`
- **问题与影响**：`.page` 设置 `overflow: hidden` 且后续未覆写，导致 `:75` 的 `.processSection > .sectionIntro { position: sticky; top: 112px; }` 在所有 7 个服务详情页中完全失效（退化为普通文档流）。
- **修复建议**：将 `components/ServiceDetailPage.module.css:18` 改为 `overflow-x: clip; overflow-y: visible;`（与首页 `:577` 保持一致）。

#### P2-2. 博客分类截断、Slug 硬编码耦合、锚点落点权衡与越界页码空态误导
- **证据位置**：`app/blog/page.jsx:13,40-46,51,64-75,104-109`；`components/SiteChrome.jsx:24-25`
- **问题与影响**：
  - `app/blog/page.jsx:40` 对 WP 分类执行 `.slice(0, 4)` 截断，CMS 若新增第 5 个及以上分类将无法被筛选激活；`SiteChrome.jsx:24-25` 硬编码中文分类参数与 CMS 分类 slug 强耦合，一旦后台修改 slug 即失效。
  - 点击分类后页面按既定发布逻辑滚至顶部全局 3 篇轮播 `#featured-news`，而下方受分类过滤的 `#news-list` 可能位于首屏之外，易让访客误以为分类未生效。
  - `hasQuery`（`:51`）未包含 `page > 1`，访问越界页码（如 `/blog?page=999`）触发 WP 400 后误显示“第一篇增长洞察即将发布”且无返回链接；另 `:13` 将所有分类页与分页页统一 canonical 到 `/blog`，不利于分类聚合页索引。
- **修复建议**：移除 `.slice(0, 4)` 或仅对前端展示栏截断而不影响 `activeCategory` 匹配；评估将分类跳转锚点改回 `#news-list` 或在列表顶部提供明确分类反馈条；将 `page > 1` 纳入越界容错并引导返回第 1 页；为有效分类页生成独立 canonical。

#### P2-3. Revalidate 正则跳过中文 Slug、草稿保存误触刷新及 WP 集成边界细节
- **证据位置**：`app/api/revalidate/route.js:11,23,28-31`；`wordpress/leadtop-inquiries/includes/class-leadtop-inquiries.php:16,706-722,767-781,869-875`；`lib/wordpress.js:216`；`app/api/inquiries/route.js:119-135`
- **问题与影响**：
  - `/api/revalidate` 正则 `/^[a-z0-9][a-z0-9-]{0,199}$/i` 拒绝含 `%` 的 WP 默认中文百分号编码 slug，导致单篇缓存刷新被静默跳过；建议响应补充 `Cache-Control: no-store`，并对 `secureEqual` 双方先做 SHA-256 哈希消除长度短路时序差异。
  - WP `notify_content_change` 挂载 `save_post_post` 未过滤 `draft`/`auto-draft`/`private` 状态，编辑频繁保存草稿会持续触发 `/blog` 与 `/sitemap.xml` 刷新并外发草稿 slug。
  - `lib/wordpress.js:216` 的 `getNextPost()` 对站点本地时间 `post.date` 调用 `new Date(post.date).toISOString()`，在 Vercel UTC 环境下产生 8 小时偏移，应改用 `post.date_gmt`。
  - `app/api/inquiries/route.js:119-135` 未校验 `WORDPRESS_URL` 是否以 `https://` 开头即附带 Basic Auth 凭据。
  - WP 插件异步发信依赖 WP-Cron（低流量 headless CMS 若未配置系统 cron 调用 `wp-cron.php` 将延迟发信），且 `maybe_upgrade_settings()`（`:706-722`）每次升级版本号都会重新把硬编码邮箱 `leadtopmediahk@gmail.com` 追加回通知列表。
- **修复建议**：放宽 revalidate slug 校验以支持合规百分号编码 slug 或强制 CMS 使用英文/拼音 slug；仅在发布状态变化或已发布文章更新时发送 Webhook；`getNextPost()` 改用 `post.date_gmt`；校验 `WORDPRESS_URL` 协议为 `https:`；明确文档化服务器系统 cron 触发 WP-Cron 并避免升级时覆盖管理员主动移除的默认收件人。

#### P2-4. 四处询盘表单防并发双提交、客户端超时、错误态图标及归因锁定策略缺陷
- **证据位置**：`components/ContactForm.jsx:22-37,84`；`lib/inquiry-client.js:12-45,53`；`components/LeadtopHomepage.jsx:196,307-312`；`components/PolarisExperience.jsx:453,726-731`；`components/HeliosExperience.jsx:380,916-937`
- **问题与影响**：
  - 4 个表单的 `handleSubmit` 开头均缺少 `if (isSubmitting) return;` 守卫（键盘快速连按回车仍可能并发双提交）；`submitInquiry()` 无客户端 `AbortSignal.timeout()`；`ContactForm.jsx:84` 在 `status.type === "error"` 时仍渲染绿/对勾样式的 `<CheckCircle />` 图标。
  - `captureInquiryAttribution()` 在首次访问即将完整 `window.location.href`（含非 UTM 敏感查询参数）写入 `sessionStorage` 并永久锁定，若访客同一会话先直接访问官网再点击带 UTM 广告链接，新 UTM 归因不会更新。
  - 三处增长诊断表单字段规则不统一（首页官网选填、Polaris 官网必填且无公司字段、Helios 使用旧字段名 `site` 且问题非必填）。
- **修复建议**：为 4 处表单增加 `isSubmitting` 守卫与 15 秒客户端超时；`ContactForm.jsx:84` 在错误态切换为警示图标；归因采集仅保留路径与白名单 UTM 参数，并在检测到新 UTM 参数时更新归因；统一各诊断表单字段命名与必填校验规则。

#### P2-5. 语义地标、无障碍交互控件与焦点可见性缺口
- **证据位置**：`components/LeadtopHomepage.jsx:214-217`；`components/PolarisExperience.module.css:3555-3556`；`components/SystemAdvantageExplorer.jsx:28-44`；`components/HeliosExperience.jsx:451-455,758-771,993`；`components/PolarisExperience.jsx:348-353,495,585`
- **问题与影响**：
  - 首页 `<main>` 包裹了 `<SiteHeader>` 和 `<SiteFooter>`（与全站其他页面结构不一致）且 `#main-content` 为空 `div`；`/polaris`、`/helios`、`/cases`、`/blog`、`/blog/[slug]` 均缺少 Skip Link。
  - `PolarisExperience.module.css:3555-3556` 对 `.advantageTabs button:focus-visible` 设置 `outline: none;` 且未提供替代焦点环；`SystemAdvantageExplorer.jsx:28-44` 的 `role="tablist"` 缺少 `aria-controls`、`role="tabpanel"` 及方向键切换。
  - `HeliosExperience.jsx:451-455,758-771` 存在 12 个无 `onClick` 的 `<button type="button">` 伪交互控件，`:993` 的装饰性 `<svg>` 误设 `role="img" aria-label=""`（应为 `aria-hidden="true"`）。
  - `PolarisExperience.jsx:348-353` 的纯视觉示意 `<form className={styles.quoteMock}>` 内含可被 Tab 聚焦的 `<input>` 与 `<button>`；`:495,585` 使用 `<strong>` 而非 `<h3>` 作为卡片标题。
- **修复建议**：将首页 `<SiteHeader>`/`<SiteFooter>` 移出 `<main>` 并在全站统一提供 Skip Link；恢复清晰的 `:focus-visible` 焦点环；补全 `tablist`/`tabpanel` ARIA 关联；将无交互按钮改为语义 `<span>`/`<div>`，给示意表单加 `inert` 与 `aria-hidden="true"`。

#### P2-6. 转化路径摩擦、内部迁移词泄露与前端分享异常处理缺失
- **证据位置**：`components/CompanyPages.jsx:510,519-528`；`components/ServiceDetailPage.jsx:123`；`components/PolarisExperience.jsx:674,701`；`components/HeliosExperience.jsx:1014,1021`；`app/blog/[slug]/ArticleToc.jsx:76-88`
- **问题与影响**：
  - `/contactus` 页面的电话（`15058898105`）和邮箱（`service@leadtopmedia.com`）仅为纯 `<p>` 文本，缺少 `tel:` 与 `mailto:` 一键拨号/发信链接；关于页“加入我们”按钮跳转至 `/contactus` 且目标页无任何招聘信息。
  - `ServiceDetailPage.jsx:123` 的图片 `alt` 输出 `${item.title}旧站创意案例`，向外部访客和搜索引擎暴露内部迁移术语。
  - `PolarisExperience.jsx:674,701` 案例区仍保留 `"Recommended Case Format"` 与 `"CASE CONFIDENTIAL"` 英文模板占位，且未链向 `/cases`；`HeliosExperience.jsx:1014,1021` 的虚拟演示品牌 `Aurora Club` / `AURORA15` 未加示意标注。
  - `ArticleToc.jsx:76-88` 的 `navigator.clipboard.writeText` 与 `navigator.share` 未捕获权限拒绝或用户取消分享（`AbortError`）异常。
- **修复建议**：补齐 `tel:`/`mailto:` 链接；清除 `"旧站创意案例"` 内部词；完善 Polaris 案例区真实内容并链向 `/cases`；为分享按钮增加 `try/catch` 降级提示。

#### P2-7. 字体加载策略与排版规范偏离 `DESIGN.md`
- **证据位置**：`app/layout.jsx:2-9`；`DESIGN.md:33-40`；`app/blog/Blog.module.css:31,36,48,117,167`、`app/cases/Cases.module.css:7`、`components/CompanyPages.module.css:133,166`
- **问题与影响**：
  - `app/layout.jsx:2-9` 通过 `next/font/google` 加载仅含 Latin 字集且单字重（`400`）的 `Varela_Round`，与 `DESIGN.md:33-38` 要求的系统中文无衬线字体栈冲突，既可能导致离线/受限网络构建失败，也会造成中英文圆体/黑体字重视觉割裂。
  - 多处标题 `letter-spacing` 低至 `-0.055em` 至 `-0.09em`，超出 `DESIGN.md:40` 规定的 `-0.03em` 安全下限；全站样式中存在数十处 `< 12px` 极小标签字号（最低至 `0.58rem`）。
- **修复建议**：回归 `DESIGN.md` 指定的系统字体栈或采用自托管字体文件；将负字距收紧至 `-0.03em` 以内，并将可读标签最小字号统一提升至 `12px`（`0.75rem`）以上。

#### P2-8. 11 个未引用静态资源（12.61 MB）及组件级死代码/轻微架构异味
- **证据位置**：
  - 未使用 `public/` 资源（11 个，共 12.61 MB）：`public/leadtop/about/concepts/about-partner-effect.png`（2.26 MB）、`about-origin-effect.png`（2.10 MB）、`about-licenses-effect.png`（1.62 MB）、`about-capability-effect.png`（1.47 MB）、`public/polaris/hero.png`（1.79 MB）、`public/helios/sections/diagnosis.png`（1.78 MB）、`public/leadtop/about/team-workspace.jpg`（952 KB）、`team-collaboration.jpg`（623 KB）、`growth-strategy.jpg`（138 KB）、`public/leadtop/credentials/shopify-plus-partner.png`（8.1 KB）、`public/leadtop/brands/meta.svg`（1.3 KB）。
  - 死代码与异味：`LeadtopHomepage.jsx:9,14,22,191,194`（未用图标与 `activeCapability` 状态，以及 15 处无观察器的 `data-reveal`）；`CompanyPages.jsx:20`（未用 `Sparkle`）；`app/blog/page.jsx:42`（未用 `total`）；`PolarisExperience.jsx:34` 在 `"use client"` 组件内导入 `@phosphor-icons/react/dist/ssr`；`app/layout.jsx:15-18` 在全站 `<body>` 注入仅 Helios 使用的 4 个 CSS 变量；`HeliosExperience.jsx:346` 使用全局 `document.querySelectorAll(".reveal-block")` 而非组件 ref。
- **修复建议**：归档或删除 11 个未引用大图以瘦身仓库；清理未用导入、状态与全局内联变量，并将 `PolarisExperience.jsx:34` 改为 `@phosphor-icons/react` 客户端入口。

#### P2-9. 工作区残留大体积未追踪产物、`.gitignore`/`.env.example` 遗漏及安全复盘文档敏感信息提示
- **证据位置**：工作区根目录 `.next-stale-20260909/`（190 MB）、`.codex-backups/`（652 KB）、`背景-1.jpg`（4.6 MB）；`.gitignore:4,15`；`.env.example:1-5`；`dist/leadtop-inquiries.zip`（已入库）与 `wordpress/*.zip`、`wordpress/leadtop-content-tools/`（未追踪）；`docs/security-incident-webshell-2026-07-21.md`
- **问题与影响**：
  - `.next-stale-20260909/`、`.codex-backups/`、`背景-1.jpg` 均未被 `.gitignore` 忽略，执行 `git add .` 极易误将约 195 MB 垃圾构建产物与本地备份推入远程仓库；`.gitignore` 第 4、15 行重复列出 `node_modules`，且未忽略 `*.pem`/`*.key`/`*.sql`/`*.sql.gz` 等敏感运维文件模式。
  - `.env.example` 缺少代码中读取的 `GITHUB_PAGES` 与 `NEXT_PUBLIC_ASSET_PREFIX`（若后续移除静态导出分支则可同步去除）；插件源码与 zip 制品在 Git 中的追踪状态不统一。
  - `docs/security-incident-webshell-2026-07-21.md` 记录了生产服务器 IP、数据库用户名、管理员账号及 `/root/` 备份路径，虽无明文密码，但仅适合保存在私有仓库中。
- **修复建议**：清理 `.next-stale-20260909/` 与 `背景-1.jpg`，在 `.gitignore` 去重并补充 `.codex-backups/`、`.next-stale-*`、`*.pem`、`*.key`、`*.sql`、`*.sql.gz`；决定 `wordpress/leadtop-content-tools/` 是否纳入版本控制并将发布 zip 移至 GitHub Releases 或统一构建脚本生成；确保仓库保持私有，外发安全报告前做脱敏处理。

---

## 4. 核验说明

本次报告由独立核验角色对前端、后端安全与 SEO/内容三份只读初审结果进行了源码逐项复核与交叉比对，以下为明确的**剔除、修正、降级及环境限制说明**：

1. **修正/部分剔除：`LeadtopHomepage.module.css` `overflow: hidden` 破坏 `position: sticky`（原报 P1）**
   - 核验源码发现 `components/LeadtopHomepage.module.css:21` 虽初始声明了 `overflow: hidden`，但同文件第 577 行已显式覆写为 `.page { overflow-x: clip; overflow-y: visible; }`，因此首页 `.capabilityCard` 的 `position: sticky` **并未失效**。
   - 该问题仅在 `components/ServiceDetailPage.module.css:18,75` 真实成立（无后续覆写），故剔除首页误报，收窄范围并调整为 **P2-1**。
2. **降级与背景补充：博客分类锚点 `#featured-news` 与中文分类参数（原报 P1）**
   - 核验 `lib/wordpress.js:29-35,145,190` 与历史发布记录 `docs/blog-category-navigation-production-release-2026-09-11.md`、`docs/blog-category-featured-anchor-result-2026-09-11.md` 后确认：线上 CMS 分类实际使用中文 slug 且前后端已做单层解码对齐（4 个分类页均已验证返回 HTTP 200 并激活 `aria-current="page"`），并非当前已损坏的断链；跳转 `#featured-news` 亦为 2026-09-11 的既定需求调整。
   - 因此将其降级为 **P2-2**，重点保留客观存在的 `.slice(0, 4)` 截断隐患、硬编码耦合风险与用户体验权衡建议。
3. **降级与精确修正：全局默认 Metadata 错位（原报 P0 → 调为 P1-11）**
   - 核验发现全部 9 类现有路由均已各自导出 `title` 与 `description`（含 `/cases` 通过 `app/cases/layout.jsx:1-4` 提供元数据），因此 `app/layout.jsx:26-28` 的 Helios B2C 默认值不会直接污染当前线上 9 类页面，仅影响 404/兜底场景；结合其 `openGraph`/`twitter`/`canonical` 缺失及非 `www` 默认域名问题，合并校准为 **P1-11**。
4. **降级与合并：工作区残留大文件（原报 P1 → 调为 P2-9）**
   - `.next-stale-20260909/`、`.codex-backups/`、`背景-1.jpg` 均处于未追踪状态，不影响 Vercel 线上运行与访客体验，属于工程仓库卫生与防误提交问题，故与 `.gitignore`/`.env.example`/文档敏感信息提示合并校准为 **P2-9**。
5. **安全细节边界说明：`x-forwarded-for` 伪造风险（P0-1）**
   - 在 Vercel Production 托管环境下，边缘层会覆写 `x-forwarded-for`，纯客户端伪造该请求头的风险由平台缓解；但单实例内存 `Map` 限流失效、`"unknown"` 共享桶、`Content-Type`/同源校验缺失、chunked 体积绕过及静态蜜罐防刷薄弱在 Vercel 上仍完全成立，因此 **P0-1 维持 P0 级别**。
6. **精确行号纠偏**：核验过程中同步修正了初审中的若干行号微偏（如 `CompanyPages.jsx` 的 `Sparkle` 为 `:20`、`PolarisExperience.jsx` 的 `quoteMock` 为 `:348-353`、`HeliosExperience.jsx` 的 `MiniLineChart` 为 `:993`、`Aurora Club` 为 `:1014,1021`）。
7. **本地沙盒与环境限制说明**：
   - 当前工作区未安装 `node_modules/`（无 `.next/`），因此无法执行 `npm run build` 验证 Next.js 16 / React 19 编译告警、静态/动态路由构建表及 `next/font/google` 离线拉取行为（`package.json:10` 亦无独立 lint/test 脚本）。
   - 本次严格遵守只读边界，未对生产服务器（`8.145.54.254` / `cms.leadtopmedia.com`）或 Vercel 线上环境发起网络探针或 SSH 核查；因此生产环境变量实际值、WP-Cron 定时任务配置、WordPress 线上插件启用状态与真实 Core Web Vitals 实测数据均未纳入实时验证范围。

---

## 5. 分阶段改进路线图

### 立即可做（0–1 周：阻断高危安全、商机丢失与合规风险）

1. **修复 WP 询盘 URL 校验与邮件/导出隐患（P0-2、P1-4、P1-5）**：在 `wordpress/leadtop-inquiries` 中替换 `wp_http_validate_url()` 为纯本地字符串长度 + `wp_parse_url()` 校验；在通知邮件补回 `product` 字段并净化 `Reply-To`；对 CSV `_leadtop_owner` 及全列收紧公式注入防护；重新打包发布 `leadtop-inquiries` 1.1.8。
2. **加固 `/api/inquiries` 与安全响应头（P0-1、P1-2）**：补齐 `Content-Type: application/json`、`Origin` 白名单、raw body 真实字节上限校验、接入 Cloudflare Turnstile 与分布式限流（Upstash Redis / Vercel KV）；修复 `lib/wordpress.js` `String.fromCodePoint` 码点越界崩溃与 `featuredImage` URL 校验；在 `next.config.mjs` 增加安全响应头与 CSP。
3. **解决信任合规与死链（P0-3、P0-4）**：统一首页与 `/cases` 案例数据真实性/模拟口径；上线 `/privacy`、`/terms` 页面，修复页脚 `网站地图` 指向 `/sitemap.xml`；在 4 处表单补齐隐私同意勾选并打通 `/api/inquiries` → WP `consent` 字段。
4. **收口 WP Webhook 安全加固（P1-1）**：将 `wp_remote_post()` 切换为 `wp_safe_remote_post()` + HTTPS 域名白名单，停止在后台 DOM 回显 `revalidate_secret` 明文，支持 `wp-config.php` 常量注入。

### 短期优化（1–3 周：SEO 抓取、性能提速、无障碍达标与文案治理）

1. **性能优化与导出分支清理（P1-6、P1-7、P2-8）**：决策下线废弃的 `GITHUB_PAGES` 静态导出分支；关闭 `images: { unoptimized: true }` 启用 AVIF/WebP 响应式图片，压缩 `public/` 活跃大图并清理 11 个未引用资源（释放 12.61 MB）。
2. **技术 SEO、AI-SEO 与站点信息架构完善（P1-3、P1-11、P1-12、P1-13）**：修复 `lib/wordpress.js` 请求超时、5xx 故障与 404 区分及 Sitemap 全量分页；将 `/cases` 加入 `sitemap.js` 并替换伪造 `lastmod`；统一 `www.leadtopmedia.com` 主域、补齐全站 `canonical`/`openGraph`/`twitter` 与 `Organization`/`Service`/`FAQPage`/`BreadcrumbList` JSON-LD，新增 `public/llms.txt`；接入 `/services/consultation` 内链并细化导航锚点/筛选参数。
3. **无障碍与核心体验修复（P1-9、P1-10、P2-1、P2-4、P2-5、P2-6）**：为关闭态菜单添加 `inert` 与 `visibility: hidden`；调深 `--sun-strong` 与辅助灰色以全面满足 WCAG AA 4.5:1；修复服务详情页 `overflow-x: clip` 吸顶问题、4 处表单防双提交与错误态图标、`/contactus` 的 `tel:`/`mailto:` 链接及内部词 `旧站创意案例`。
4. **B2B 文案可信度治理（P1-14）**：集中修订 7 个服务详情页的夸张数据（800% ROI/ROAS 等）、成立年限冲突（10 年 vs 12 年）、重复步骤、拼写错误（`EMD` → `EDM`）与 Helios 重复案例结果文案。

### 中期演进（1–2 月：前端架构减负、自动化质量门禁与工程治理）

1. **CSS 架构拆分与字体回归规范（P1-8、P2-7）**：将 `app/globals.css` 中的 Helios 专属样式拆分为独立 CSS Module，重构精简 `PolarisExperience.module.css`（消除多层历史覆写）；按 `DESIGN.md` 回归系统中文无衬线字体栈并收敛字距与最小字号规范。
2. **博客与 CMS 协作能力升级（P2-2、P2-3）**：升级 `/api/revalidate` 对中文 slug 与草稿过滤的支持，修复 `getNextPost()` 时区偏移，完善越界页码与分类页 SEO；确认生产服务器配置系统 cron 稳定触发 WP-Cron 异步发信。
3. **CI 质量门禁与仓库卫生治理（P2-9）**：在 `package.json` 引入 ESLint、链接/资源校验与基础构建 CI 检查；清理 190 MB `.next-stale-20260909/` 与未用根目录素材，完善 `.gitignore` 防止备份与敏感文件入库，统一 WordPress 插件源码与 Release 制品管理流程。
