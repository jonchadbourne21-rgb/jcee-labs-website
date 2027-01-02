import EditorialLayout from "@/components/EditorialLayout";
import { JCEEWorldLabEvidenceEngine } from "@/components/magicpath/JCEEWorldLabEvidenceEngine";
import "./worldlab-experiences.css";

// MagicPath design 470133291253641216, revision 470133291253641217.
// Browser-local fictional records; no live execution, telemetry or receipts.
export default function EvidenceEnginePage() {
  return (
    <EditorialLayout
      current="products"
      workplaceScene="evidence"
      eyebrow="Evidence Engine"
      title="Follow an action from approval to outcome."
      description="Open a sample record and see who approved the action, what was attempted, and what the evidence can confirm."
    >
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
    </EditorialLayout>
  );
}
