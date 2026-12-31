import Link from "next/link";

import { SiteFooter, SiteHeader } from "../../components/SiteChrome";
import { buildPageMetadata, getBreadcrumbSchema, serializeJsonLd } from "../../lib/site";
import styles from "../privacy/Legal.module.css";

export const metadata = buildPageMetadata({
  title: "使用条款",
  description:
    "查阅 Leadtop 官网（www.leadtopmedia.com）的服务范围说明、知识产权归属、历史案例数据免责声明、禁止行为与责任边界。",
  path: "/terms",
});

export default function TermsPage() {
  const breadcrumbSchema = getBreadcrumbSchema([
    ["首页", "/"],
    ["使用条款", "/terms"],
  ]);

  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main-content">跳到主要内容</a>
      <SiteHeader />
      <main className={styles.main} id="main-content">
        <header className={styles.header}>
          <span className={styles.eyebrow}>Terms of Use</span>
          <h1>使用条款</h1>
          <div className={styles.meta}>
            <span>生效日期：2026-12-30</span>
            <span>更新日期：2026-12-30</span>
            <span>运营主体：宁波领拓营销策划有限公司（Leadtop）</span>
          </div>
          <p className={styles.lead}>
            欢迎访问 www.leadtopmedia.com。使用或浏览本网站即表示您已知晓并同意遵守以下条款；如您不同意其中任何内容，请停止使用本网站。
          </p>
        </header>

        <div className={styles.content}>
          <section className={styles.section} aria-labelledby="terms-scope">
            <h2 id="terms-scope">一、服务范围与信息性质</h2>
            <p>本网站由宁波领拓营销策划有限公司（Leadtop）运营，用于展示 Polaris Growth System（B2B 外贸独立站询盘增长系统）、Helios Growth Engine（B2C/DTC 独立站增长引擎）、相关专项服务、行业洞察文章及合作咨询入口。</p>
            <p>本网站上的所有内容仅供参考与业务沟通使用，不构成具有法律约束力的报价、要约或合同。具体的服务范围、交付标准、周期、费用与双方权利义务，以双方正式签署的书面合同为准。</p>
          </section>

          <section className={styles.section} aria-labelledby="terms-ip">
            <h2 id="terms-ip">二、知识产权</h2>
            <p>除另有明确注明外，本网站展示的文字、版式设计、图标、图形、原创图片、代码及“Leadtop”、“Polaris Growth System”、“Helios Growth Engine”等标识均归宁波领拓营销策划有限公司或相关权利人所有，受著作权法、商标法及相关法律法规保护。</p>
            <p>未经事先书面许可，任何单位或个人不得擅自复制、改编、抓取、镜像、转载或将本站内容用于商业用途。网站提及的 Google、Meta、Shopify、WordPress、Criteo、Bing、Pinterest、LinkedIn、TikTok 等第三方名称与商标均归其各自权利人所有。</p>
          </section>

          <section className={styles.section} aria-labelledby="terms-cases">
            <h2 id="terms-cases">三、案例数据免责声明</h2>
            <div className={styles.notice}>
              <p>
                本网站所展示的案例数据、增长比例、ROI、曝光量或询盘指标均来自历史阶段复盘个案，因行业、产品竞争力、投放预算、目标市场及网站基础条件不同，不构成统一业绩承诺或未来效果保证。
              </p>
            </div>
            <p>任何数字营销与独立站增长项目的结果均会受市场竞争、平台政策变更、供应链、定价与销售承接能力等外部因素影响，请您结合自身业务实际情况审慎评估。</p>
          </section>

          <section className={styles.section} aria-labelledby="terms-conduct">
            <h2 id="terms-conduct">四、禁止行为</h2>
            <p>访问和使用本网站时，您不得从事以下行为：</p>
            <ul>
              <li>通过自动化工具、恶意脚本或高频请求干扰、攻击网站或表单接口的正常运行；</li>
              <li>提交虚假、冒用他人身份、骚扰性、违法或侵权的咨询信息；</li>
              <li>试图未经授权访问网站后台、API、服务器或其他关联系统；</li>
              <li>利用本站内容从事任何违反适用法律法规或损害 Leadtop 及第三方合法权益的活动。</li>
            </ul>
          </section>

          <section className={styles.section} aria-labelledby="terms-liability">
            <h2 id="terms-liability">五、责任边界与外部链接</h2>
            <p>我们力求保持网站信息的准确性与及时性，但不对内容的绝对完整、无误或网站服务的不间断运行作出明示或默示担保。因不可抗力、网络故障、系统维护或第三方服务异常导致的访问中断或信息延迟，在法律允许范围内，Leadtop 不承担相应赔偿责任。</p>
            <p>本网站可能包含指向第三方网站（如合作伙伴目录、社交媒体平台）的链接。此类链接仅为方便访问而提供，第三方网站的内容及隐私实践不受 Leadtop 控制，请您自行查阅其条款与政策。</p>
          </section>

          <section className={styles.section} aria-labelledby="terms-contact">
            <h2 id="terms-contact">六、条款更新与联系方式</h2>
            <p>Leadtop 保留随时修订本使用条款的权利，修订内容自本页面发布之日生效。如需咨询条款相关事宜，请通过 <a href="mailto:service@leadtopmedia.com">service@leadtopmedia.com</a> 或致电 <a href="tel:15058898105">15058898105</a> 联系我们。</p>
          </section>
        </div>

        <nav className={styles.footerLinks} aria-label="相关页面">
          <Link href="/privacy">查看隐私政策</Link>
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
