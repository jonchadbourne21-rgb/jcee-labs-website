import { WdsMetric } from "@/components/WdsComponents";
import BuildStatusList from "@/components/BuildStatusList";
import EditorialLayout from "@/components/EditorialLayout";
const checks = [
  ["Order existence", "Did the purchase order produce a matching sales order?"],
  [
    "Freight and pricing",
    "Do the account, terms, and unit prices match the approved instructions?",
  ],
  [
    "Destination and line items",
    "Are the ship-to address, products, accessories, and quantities consistent?",
  ],
  [
    "Duplicate orders",
    "Has the same purchase order been entered more than once?",
  ],
];
export default function DistributionPage() {
  return (
    <EditorialLayout
      current="solutions"
      eyebrow="Solutions / Industrial distribution"
      title="JCEE Distribution: order review with evidence and human control"
      description="JCEE Distribution is in development to help teams compare purchase orders with sales orders, investigate exceptions, and measure the work those exceptions create."
    >
      <section className="editorial-section distribution-intro">
        <div>
          <p className="editorial-kicker">
            Begin alongside your existing systems
          </p>
          <h2>Order Intelligence: compare the order. Find the exception.</h2>
          <p>
            The initial focus is purchase-order integrity: compare what was
            requested with what was entered, then give a person enough context
            to check the difference.
          </p>
          <p>
            The proposed first evaluation is a read-only shadow of an existing
            order workflow. Your team keeps control of order entry and every high-impact action.
          </p>
          <div className="editorial-actions"><a className="editorial-button" href="/experiences/order-intelligence">Try Order Intelligence →</a><a className="editorial-text-link" href="/work">See our recorded work →</a></div>
          <a className="editorial-text-link" href="/partners/enterprise">
            Discuss your workflow →
          </a>
        </div>
        <div
          className="order-example"
          aria-label="Illustrative order comparison, not customer data"
        >
          <p className="editorial-kicker">Illustrative comparison</p>
          <h3>PO instruction → Sales order</h3>
          <dl>
            <div>
              <dt>Purchase order</dt>
              <dd>Use customer freight account</dd>
            </div>
            <div>
              <dt>Sales order</dt>
              <dd>Freight account not recorded</dd>
            </div>
            <div>
              <dt>Result</dt>
              <dd>
                <span className="status-label">Needs review</span>
              </dd>
            </div>
          </dl>
          <p>
            A discrepancy is a request to investigate. It does not authorize a
            change.
          </p>
        </div>
      </section>
      <section className="editorial-section">
        <div className="editorial-section-heading">
          <div>
            <p className="editorial-kicker">RECORDED PROOF · SEPTEMBER 14, 2026</p>
            <h2>What the current synthetic result actually establishes.</h2>
          </div>
          <span className="status-label">Synthetic prototype</span>
        </div>
        <div className="wds-showcase-grid">
          <WdsMetric value="20 / 20" label="Expected synthetic classifications matched" />
          <WdsMetric value="4" label="Result categories exercised" />
          <WdsMetric value="0" label="External effects" />
        </div>
        <p className="editorial-intro">
          On the test cases, the comparison produced the expected results
          without touching any live system. The next step is a limited,
          approved shadow evaluation alongside your existing process.
        </p>
        <a
          className="editorial-text-link"
          href="/blog/distribution-first-dry-run"
        >
          Read the engineering update →
        </a>
      </section>
      <section className="editorial-section" id="order-intelligence"><p className="editorial-kicker">SYNTHETIC PROTOTYPE / DECEMBER 11, 2026</p><h2>See a complete order-review workflow.</h2><div className="wds-showcase-grid"><WdsMetric value="24 / 24" label="Python tests passed on each of 3.10 and 3.12" /><WdsMetric value="12 / 12" label="Chromium acceptance cases passed" /><WdsMetric value="0" label="External effects" /></div><p>The private synthetic application covers preparation, mock permission, submission, target readback and comparison. The website walkthrough replays selected outcomes; it is not a live ERP connection or production authority.</p><a className="editorial-button" href="/experiences/order-intelligence">Explore the walkthrough →</a></section>
      <section className="editorial-section editorial-section-muted">
        <p className="editorial-kicker">The first checks</p>
        <h2>Find the mismatch. Keep its context.</h2>
        <div className="resource-grid">
          {checks.map(([title, copy]) => (
            <article className="resource-card" key={title}>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="editorial-section editorial-section-dark">
        <p className="editorial-kicker">The longer direction</p>
        <h2>Earn more of the workflow.</h2>
        <ol className="growth-sequence">
          {[
            ["Overlay", "Work alongside existing systems."],
            ["Assure", "Reconcile records and preserve evidence."],
            ["Assist", "Help a person find the next useful check."],
            [
              "Own workflow",
              "Automate bounded steps after separate validation.",
            ],
            [
              "Vertical OS",
              "Build an industry workflow surface where value justifies it.",
            ],
          ].map(([title, copy], i) => (
            <li key={title}>
              <span>0{i + 1}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </li>
          ))}
        </ol>
        <p>
          This is the product roadmap. Each stage starts only when the last
          one has shown real value and you approve the next.
        </p>
      </section>
      <section className="editorial-section">
        <h2>Latest build record</h2>
        <BuildStatusList ids={["distribution"]} />
      </section>
    </EditorialLayout>
  );
}
