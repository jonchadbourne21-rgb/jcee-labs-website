import CoreHeader from "@/components/CoreHeader";
import BrandFooter from "@/components/BrandFooter";
import WorkplacePhoto from "@/components/WorkplacePhoto";
import usePageSeo from "@/components/usePageSeo";
import { JCEEWorldLabEvidenceEngine } from "@/components/magicpath/JCEEWorldLabEvidenceEngine";
import "./worldlab-experiences.css";

// MagicPath design 470133291253641216, revision 470133291253641217.
// Browser-local fictional records; no live execution, telemetry or receipts.
export default function EvidenceEnginePage() {
  usePageSeo("/experiences/evidence-engine");
  return (
    <div id="top" data-workplace-page="evidence" className="evidence-demo-frame" data-worldlab-section="products">
      <CoreHeader current="products" />
      <div id="page-content" tabIndex={-1}>
        <div className="editorial-page buyer-editorial-page">
          <header className="editorial-masthead workplace-masthead" data-workplace-scene="evidence">
            <div className="editorial-hero-copy">
              <p className="editorial-kicker">Evidence Engine</p>
              <h1>Follow an action from approval to outcome.</h1>
              <p className="editorial-deck">Open a sample record and see who approved the action, what was attempted, and what the evidence can confirm.</p>
            </div>
            <WorkplacePhoto scene="evidence" />
          </header>
        </div>
        <section id="evidence-workspace" className="editorial-section demo-workbench demo-workbench-evidence" aria-label="Evidence Engine demo">
          <div className="worldlab-experience-page">
            <div className="experience-gateway">
              <p>Sample workspace · Fictional records · No live system access</p>
              <nav aria-label="Explore Evidence Engine">
                <a href="/consultation?interest=evidence-engine">Request a guided demo ↗</a>
                <a href="/technology">Engineering evidence ↗</a>
              </nav>
            </div>
            <JCEEWorldLabEvidenceEngine />
          </div>
        </section>
      </div>
      <BrandFooter backToTopHref="#top" />
    </div>
  );
}
