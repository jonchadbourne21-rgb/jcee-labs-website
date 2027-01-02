import HexWaveField from "./HexWaveField";
import "./signature-panel.css";
type BrandFooterProps = {
  backToTopHref?: string;
};

export default function BrandFooter({
  backToTopHref = "/#top",
}: BrandFooterProps) {
  return (
    <footer className="brand-footer brand-footer--wide">
      <div className="brand-footer-field" aria-hidden="true">
        <HexWaveField variant="worldlab" seed={11} intensity={1.1} waveCount={3} pulse className="signature-field" />
      </div>
      <div className="brand-footer-wordmark brand-footer-wordmark--compact">
        Intelligence That Leaves Receipts
      </div>

      <div className="brand-footer-links">
        <div>
          <span>COMPANY</span>
          <a href="/company">About Vydrall</a>
          <a href="/founder">Meet the founder</a>
          <a href="/charter" id="charter">
            Charter
          </a>
          <a href="/charter/archive/v1.0/">Charter v1.0 Archive</a>
        </div>
        <div>
          <span>PRODUCTS &amp; SOLUTIONS</span>
          <a href="/products">Products</a>
          <a href="/solutions/distribution">Industrial distribution</a>
          <a href="/experiences/order-intelligence">Order Intelligence · Sample walkthrough</a>
          <a href="/solutions">Solutions for your operations</a>
          <a href="/solutions#design-partners">Become a design partner</a>
          <a href="/solutions#assessment">Workflow Assurance assessment</a>
          <a href="/vow">JCEE VOW</a>
          <a href="/qcs">QCS</a>
          <a href="/assurance">JCEE Assurance</a>
        </div>
        <div>
          <span>OUR WORK &amp; RESEARCH</span>
          <a href="/work">Our Work</a>
          <a href="/technology">How it works</a>
          <a href="/technology/engineering-log">Engineering log</a>
          <a href="/resources">Blog and resources</a>
          <a href="/research">Research publications</a>
          <a href="/research#builds-and-experiments">Builds &amp; experiments</a>
          <a href="/research/artle-minds">ARTLE Minds · Robotics research</a>
          <a href="/research/fields">Research fields</a>
          <a href="/experiences/evidence-engine">Evidence Engine · Interface study</a>
          <a href="/registry">Public Registry</a>
          <a href="/research/jrp-000">JRP-000 · Evidence Boundary</a>
        </div>
        <div>
          <span>ENGINEERING &amp; CONTACT</span>
          <a href="/services">Engineering Services</a>
          <a href="/partners">Partner with Vydrall</a>
          <a href="/partners/enterprise">Enterprise pathway</a>
          <a href="/partners/research">Research pathway</a>
          <a href="mailto:sales@jceelabs.com">sales@jceelabs.com ↗</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </div>
      </div>

      <div className="brand-footer-top brand-footer-bottom-identity">
        <div>
          <a href="/" className="vydrall-footer-name"><img className="vydrall-receipt-mark" src="/brand/vydrall-receipt-profile.png" width="40" height="40" alt="" /><span>Vydrall</span></a>
          <a className="footer-founder" href="/founder">
            Founded by Jonathan Matthew Chadbourne ↗
          </a>
        </div>
      </div>

      <div className="brand-footer-meta">
        <span>© {new Date().getFullYear()} JCEE Labs LLC</span>
        <a href={backToTopHref} aria-label={backToTopHref.startsWith("#") ? "Back to the top of this page" : "Back to the top of the home page"}>BACK TO TOP ↑</a>
      </div>
    </footer>
  );
}
