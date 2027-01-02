import EditorialLayout from "@/components/EditorialLayout";
import { WdsShowcase, WdsShowcaseGrid, WdsMetric } from "@/components/WdsComponents";

export function ProductsPage() {
  return <EditorialLayout current="products" workplaceScene="products" eyebrow="Products"
    title="See the software in action."
    description="Explore the software behind reviewable automation and the practical applications we are building with it.">
    <section className="editorial-section" id="applications" data-page-section="product-demos">
      <p className="editorial-kicker">APPLICATIONS / EXPLORE THE SOFTWARE</p>
      <h2>Two ways to see an outcome for yourself.</h2>
      <WdsShowcaseGrid>
        <WdsShowcase kicker="FLAGSHIP / SYNTHETIC PROTOTYPE" title="Order Intelligence" description="Compare structured order records and review missing, duplicate or mismatched orders. Walk through mock permission and recovery." href="/experiences/order-intelligence" label="Try the sample walkthrough" />
        <WdsShowcase kicker="INTERFACE STUDY" title="Evidence Engine" description="Explore a local review workspace for requested actions, permission and recorded outcomes. Fictional records only." href="/experiences/evidence-engine" label="Explore the interface" />
        <WdsShowcase kicker="RESEARCH / ROBOTICS" title="ARTLE Minds" description="Explore the documented simulation and robotics research program." href="/research/artle-minds" label="See research" />
      </WdsShowcaseGrid>
    </section>
    <section className="editorial-section editorial-section-muted" id="foundations" data-page-section="product-foundations">
      <p className="editorial-kicker">TECHNOLOGY FOUNDATIONS</p><h2>Engineering the path from request to result.</h2>
      <WdsShowcaseGrid>
        <WdsShowcase kicker="EXECUTION LANGUAGE" title="VOW" description="Execution and recovery mechanisms with documented scope and limitations." href="/vow" label="Explore VOW" />
        <WdsShowcase kicker="INFRASTRUCTURE" title="JCEE-INFRA" description="Authorization, execution and evidence infrastructure. Review the dated engineering results." href="/capabilities/infrastructure" label="Explore infrastructure" />
        <WdsShowcase kicker="RESEARCH & ASSURANCE" title="QCS and JCEE Assurance" description="Decision research, evidence structure and verification." href="/capabilities/assurance" label="Explore assurance" />
      </WdsShowcaseGrid>
      <p>The application studies do not imply a generally qualified production integration. Our engineering overview describes the actual systems and test boundaries.</p>
      <a className="editorial-text-link" href="/technology">How it works →</a>
    </section>
    <section className="editorial-section"><h2>Bring your workflow.</h2><p>Start with a guided demonstration or discuss a custom integration.</p><a className="editorial-button" href="/consultation">Discuss your workflow →</a></section>
  </EditorialLayout>;
}

export function EngineeringServicesPage() {
  return <EditorialLayout current="services" eyebrow="Engineering services / Build with Vydrall"
    title="From a business problem to software your team can use."
    description="Custom application engineering, systems integration and workflow assurance. Start with one defined process, agree what success means, then build and test it.">
    <section className="editorial-section">
      <p className="editorial-kicker">THREE WAYS TO WORK WITH US</p><h2>Choose the right starting point.</h2>
      <WdsShowcaseGrid>
        <WdsShowcase kicker="01 / ASSESS" title="Workflow Assurance Assessment" description="Map an important workflow, inspect the existing safeguards and failure points, and agree a testable remediation blueprint." href="/solutions#assessment" label="See assessment scope" />
        <WdsShowcase kicker="02 / BUILD" title="Custom software & systems integration" description="Connect existing systems, build usable applications and define the controls and recovery behavior the workflow needs." href="/solutions#build" label="See engineering scope" />
        <WdsShowcase kicker="03 / EVALUATE" title="Design partnerships" description="Work with us on a limited evaluation with clear boundaries, measurable acceptance and agreed responsibilities." href="/solutions#design-partners" label="Explore design partnerships" />
      </WdsShowcaseGrid>
    </section>
    <section className="editorial-section editorial-section-muted"><h2>How we deliver.</h2>
      <ol className="growth-sequence">
        <li><span>01</span><h3>Discover</h3><p>Understand your process and incumbent controls.</p></li>
        <li><span>02</span><h3>Design</h3><p>Agree scope, interface, permissions and acceptance criteria.</p></li>
        <li><span>03</span><h3>Implement</h3><p>Build the agreed application and adapters.</p></li>
        <li><span>04</span><h3>Verify</h3><p>Test the workflow and hand over the documented results.</p></li>
      </ol>
      <p>Access, fees, delivery, deployment and support are agreed before work begins. We do not assume authority to change your production systems.</p><a className="editorial-button" href="/consultation">Discuss your workflow →</a>
    </section>
  </EditorialLayout>;
}

export function OurWorkPage() {
  return <EditorialLayout current="work" workplaceScene="work" eyebrow="Our Work"
    title="See what we built and how we tested it."
    description="Explore our application prototypes, interactive studies and engineering research. Each example distinguishes what was built, tested and still needs qualification.">
    <section className="editorial-section" id="industrial-case" data-page-section="work-case">
      <p className="editorial-kicker">FLAGSHIP / ORDER INTELLIGENCE / DECEMBER 11, 2026</p>
      <h2>Order review and recovery in a bounded synthetic application.</h2>
      <p>The prototype checks the original seven-field order contract, records a mock permission decision, simulates submission and reads the mock target before reporting the outcome. The website presents a replay of selected source-run results.</p>
      <div className="wds-showcase-grid"><WdsMetric value="24 / 24" label="Python tests passed on each supported test environment" /><WdsMetric value="12 / 12" label="Chromium browser acceptance cases" /><WdsMetric value="0" label="External effects" /></div>
      <p>These are internal synthetic prototype results, not a customer deployment, economic benefit or live ERP validation.</p>
      <div className="editorial-actions"><a className="editorial-button" href="/experiences/order-intelligence">Try the walkthrough →</a><a className="editorial-text-link" href="/solutions/distribution">Explore the industry solution →</a></div>
    </section>
    <section className="editorial-section editorial-section-muted"><h2>Explore more of the work.</h2>
      <WdsShowcaseGrid>
        <WdsShowcase kicker="INTERFACE STUDY" title="Evidence Engine" description="Inspect fictional requests, authority and observed or unresolved outcomes." href="/experiences/evidence-engine" label="Explore the workspace" />
        <WdsShowcase kicker="DATED ENGINEERING" title="Engineering log" description="Review the implementation results and their scope." href="/technology/engineering-log" label="Read engineering results" />
        <WdsShowcase kicker="PUBLIC EVIDENCE" title="Research and Public Registry" description="Read the published research, experiments and dated public records." href="/registry" label="Explore the registry" />
      </WdsShowcaseGrid>
      <a className="editorial-text-link" href="/resources">Read our articles and resources →</a>
    </section>
    <section className="editorial-section"><h2>What could we build for you?</h2><a className="editorial-button" href="/services">Explore engineering services →</a></section>
  </EditorialLayout>;
}
