import Link from "next/link";

import { SiteFooter, SiteHeader } from "../../components/SiteChrome";
import { buildPageMetadata, getBreadcrumbSchema, serializeJsonLd } from "../../lib/site";
import styles from "./Legal.module.css";

export const metadata = buildPageMetadata({
  title: "隐私政策",
  description:
    "了解 Leadtop（宁波领拓营销策划有限公司）如何收集、使用、存储和保护您通过网站咨询表单提交的信息，以及您享有的隐私权利。",
  path: "/privacy",
});

export default function PrivacyPage() {
  const breadcrumbSchema = getBreadcrumbSchema([
    ["首页", "/"],
    ["隐私政策", "/privacy"],
  ]);

  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main-content">跳到主要内容</a>
      <SiteHeader />
      <main className={styles.main} id="main-content">
        <header className={styles.header}>
          <span className={styles.eyebrow}>Privacy Policy</span>
          <h1>隐私政策</h1>
          <div className={styles.meta}>
            <span>生效日期：2026-12-30</span>
            <span>更新日期：2026-12-30</span>
            <span>运营主体：宁波领拓营销策划有限公司（Leadtop）</span>
          </div>
          <p className={styles.lead}>
            Leadtop 重视您的个人信息保护。本政策说明您在访问 www.leadtopmedia.com 或通过网站表单预约咨询时，我们如何收集、使用、存储和保护相关信息。
          </p>
        </header>

        <div className={styles.content}>
          <section className={styles.section} aria-labelledby="privacy-collect">
            <h2 id="privacy-collect">一、我们收集的信息</h2>
            <p>当您通过首页、Polaris、Helios 或联系我们页面提交咨询表单时，我们可能根据您所填表单收集以下信息：</p>
            <ul>
              <li><strong>基本联系信息：</strong>姓名、电话、微信 / QQ、电子邮箱；</li>
              <li><strong>企业与业务信息：</strong>公司名称、官网或店铺网址、主营产品、业务类型、需求说明或当前增长问题；</li>
              <li><strong>访问来源与归因信息：</strong>提交时的来源页面、引荐来源（Referrer）以及 URL 中的 UTM 归因参数（仅用于判断咨询来源渠道，不会保留非归因查询参数）；</li>
              <li><strong>必要的安全验证信息：</strong>用于防范垃圾提交与恶意请求的技术性字段及 IP 频率校验信号。</li>
            </ul>
            <p>提交表单不代表双方建立正式合同关系。请勿在咨询说明中填写密码、支付卡号或与业务咨询无关的敏感个人信息。</p>
          </section>

          <section className={styles.section} aria-labelledby="privacy-use">
            <h2 id="privacy-use">二、信息的使用目的</h2>
            <p>我们仅将您提供的信息用于以下合法且必要的业务用途：</p>
            <ul>
              <li>评估您当前的独立站、流量、内容、转化与数据情况，并给出初步增长建议；</li>
              <li>就您的咨询请求安排商务或顾问跟进沟通；</li>
              <li>改进网站内容、咨询体验与渠道归因分析；</li>
              <li>保障网站与表单接口免受滥用、垃圾邮件及安全攻击。</li>
            </ul>
            <p>未经您的明确授权，我们不会将您的咨询信息出售、出租或共享给无关第三方用于商业营销。</p>
          </section>

          <section className={styles.section} aria-labelledby="privacy-storage">
            <h2 id="privacy-storage">三、信息存储与安全保护</h2>
            <p>我们采取加密传输（HTTPS）、访问权限控制、最小化字段校验与请求限流等技术和管理措施保护您提交的数据，并仅在实现本政策所述目的或履行法定保存义务所需的期限内留存相关信息。</p>
            <p>如涉及受托提供服务器托管、内容管理或邮件通知的基础设施服务商，我们要求其仅在必要范围内处理数据并遵循相应的保密义务。</p>
          </section>

          <section className={styles.section} aria-labelledby="privacy-cookies">
            <h2 id="privacy-cookies">四、Cookie 与本地存储（sessionStorage）说明</h2>
            <p>为保障咨询来源统计的准确性，本站在您浏览期间会使用浏览器的 <code>sessionStorage</code> 暂存首次着陆页面路径（去除非 UTM 参数）、引荐来源及 UTM 归因参数。该数据仅保留在当前浏览器会话中，在关闭标签页或浏览器后自动清除。</p>
            <p>您可通过浏览器设置随时清除本地存储或禁用 Cookie；禁用相关功能不会影响您正常浏览网站内容。</p>
          </section>

          <section className={styles.section} aria-labelledby="privacy-rights">
            <h2 id="privacy-rights">五、您的权利与联系途径</h2>
            <p>您对已提交的个人信息享有以下权利：</p>
            <ul>
              <li><strong>访问权：</strong>查询我们是否保存了与您相关的咨询信息及具体内容；</li>
              <li><strong>更正权：</strong>要求更新或更正不准确、不完整的联系信息；</li>
              <li><strong>删除权：</strong>在不再需要跟进沟通或法律允许的前提下，要求删除您的咨询记录；</li>
              <li><strong>撤回同意：</strong>随时要求我们停止基于本次咨询与您联系。</li>
            </ul>
            <div className={styles.notice}>
              <p>
                如需行使上述权利或对本政策有任何疑问，请发送邮件至{" "}
                <a href="mailto:service@leadtopmedia.com">service@leadtopmedia.com</a>
                ，或致电 <a href="tel:15058898105">15058898105</a>，并在邮件中注明您的姓名与联系方式，以便我们核验身份并及时处理。
              </p>
            </div>
          </section>

          <section className={styles.section} aria-labelledby="privacy-updates">
            <h2 id="privacy-updates">六、政策更新</h2>
            <p>我们可能根据业务调整或法律法规要求适时修订本隐私政策。更新后的版本将在本页面发布并注明生效日期；对于重大变更，我们将在网站显著位置予以提示。</p>
          </section>
        </div>

        <nav className={styles.footerLinks} aria-label="相关页面">
          <Link href="/terms">查看使用条款</Link>
          <Link href="/contactus">联系我们</Link>
          <Link href="/">返回首页</Link>
        </nav>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
