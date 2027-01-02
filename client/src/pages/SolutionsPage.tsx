import { ArrowDownRight, ArrowUpRight, BookOpenCheck, ClipboardCheck, GitCompareArrows, History, RotateCcw, ScanSearch, ShieldCheck, UserRoundCheck } from "lucide-react";
import EditorialLayout from "@/components/EditorialLayout";

import { buyerSolutionGroups } from "@/content/buyerSolutions";
import "./buyer-solutions.css";

const solutionIcons = {
  "agent-governance": ShieldCheck,
  "human-approval": UserRoundCheck,
  "agent-authorization": ClipboardCheck,
  "recovery-audit": History,
  "durable-execution": RotateCcw,
  "agent-testing": ScanSearch,
  "order-reconciliation": GitCompareArrows,
  "knowledge-governance": BookOpenCheck,
};

export default function SolutionsPage() {
  return <EditorialLayout current="solutions" workplaceScene="solutions" eyebrow="Solutions"
    title="Make the handoff easier to trust."
    description="Start with the work your team has to chase down. A booking without a reply, an approval caught between apps, or records that disagree. See where Vydrall can help.">
    <section className="editorial-section" id="workflows" aria-labelledby="solution-categories">
      <h2 id="solution-categories">Choose the problem you need to solve</h2>
      <nav className="buyer-solution-index" aria-label="All eight Solutions">
        {buyerSolutionGroups.flatMap(group => [...group.categories]).map(category => {
          const Icon = solutionIcons[category.id];
          return <a key={category.id} href={`#${category.id}`}>
            <Icon size={20} aria-hidden="true" />
            <span>{category.title}</span>
            <ArrowDownRight size={16} aria-hidden="true" />
          </a>;
        })}
      </nav>
      {buyerSolutionGroups.map(group => (
        <section className="buyer-solution-group" key={group.title}>
          <h3>{group.title}</h3>
          {group.categories.map(category => {
            const Icon = solutionIcons[category.id];
            return (
              <article className="buyer-solution-card" id={category.id} key={category.id} aria-labelledby={`${category.id}-title`}>
                <div className="buyer-solution-copy">
                  <h4 id={`${category.id}-title`}>{category.title}</h4>
                  <p className="buyer-solution-headline">{category.example.headline}</p>
                  <p>{category.description}</p>
                  <a className="editorial-text-link" href={category.href}>{category.label} <ArrowUpRight size={15} aria-hidden="true" /></a>
                  {category.id === "order-reconciliation" && (
                    <p><a className="editorial-text-link" href="/solutions/distribution">Explore a read-only evaluation</a></p>
                  )}
                </div>
                <div className="buyer-solution-example">
                  <div className="buyer-solution-example-label"><Icon size={20} aria-hidden="true" /> Workflow example</div>
                  <p>{category.example.case}</p>
                  <dl>{category.example.facts.map(([label, value]) => (
                    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                  ))}</dl>
                </div>
              </article>
            );
          })}
        </section>
      ))}
    </section>
    <section className="editorial-section" id="assessment" data-page-section="solution-assessment">
      <p className="editorial-kicker">01 / Workflow Assurance Assessment</p>
      <h2>Know what to fix—and what to build.</h2>
      <p>Choose one important workflow: quote-to-order, order review, an internal approval, or a multi-system change. We examine the handoffs, permissions, exception handling, and recovery behavior.</p>
      <div className="resource-grid">
        <article className="resource-card"><h3>Your deliverables</h3><ul><li>A map of the workflow and its system handoffs</li><li>Prioritized failure points and existing safeguards</li><li>Human review rules and proposed action controls</li><li>A remediation blueprint with testable acceptance criteria</li></ul></article>
        <article className="resource-card"><h3>A defined engagement</h3><p>We agree the workflow, access requirements, deliverables, fee, and schedule before work starts. The findings can guide your own team or a follow-on build with us.</p><a className="editorial-text-link" href="/consultation">Discuss your workflow ↗</a></article>
      </div>
    </section>
    <section className="editorial-section editorial-section-dark" id="build">
      <p className="editorial-kicker">02 / Custom software &amp; integration</p>
      <h2>Build the workflow your business needs.</h2>
      <p>From an internal approval tool to a connected business application, we design and implement software around the way your team works. Our existing permission checks, recovery mechanisms, and evidence records provide reusable foundations.</p>
      <div className="resource-grid">
        <article className="resource-card"><h3>Connect the work</h3><p>APIs, business-system adapters, internal interfaces, and shared records that bring scattered steps into a usable workflow.</p></article>
        <article className="resource-card"><h3>Control the action</h3><p>Define who can approve a change, which conditions it must meet, and when an uncertain case needs a person.</p></article>
        <article className="resource-card"><h3>Make the result reviewable</h3><p>Check outcomes, handle interrupted work under the target system’s contract, and retain action records for investigation and audit support.</p></article>
      </div>
      <p>Delivery includes the agreed implementation, tests, documentation, and handoff. Deployment and ongoing support are scoped with your team.</p>
      <a className="editorial-button" href="/consultation">Discuss your workflow ↗</a>
    </section>
    <section className="editorial-section" id="design-partners">
      <p className="editorial-kicker">03 / Design partner access</p>
      <h2>Your real workflow. Our next build. A shared measure of success.</h2>
      <p>We’re inviting automation agencies, software teams, and operations teams to shape focused pilots with us. Bring a costly exception, a difficult handoff, or an automation project that needs stronger control.</p>
      <ol className="growth-sequence">
        <li><span>01</span><h3>Choose the workflow</h3><p>Agree the data route, responsibilities, pilot boundaries, and measures that matter to your team.</p></li>
        <li><span>02</span><h3>Observe alongside it</h3><p>Where suitable, start in shadow mode: inspect approved data and produce comparison or action records without permission to change production records.</p></li>
        <li><span>03</span><h3>Review the evidence</h3><p>Evaluate discrepancy coverage, review effort, and recovery behavior. Decide what merits a separately tested production integration.</p></li>
      </ol>
      <p>You contribute workflow expertise and feedback; we contribute engineering and a defined pilot deliverable. We agree pricing, data handling, ownership, and acceptance criteria before starting.</p>
      <a className="editorial-button" href="/consultation">Discuss your workflow ↗</a>
    </section>
    <section className="editorial-section editorial-section-muted">
      <h2>Start with one workflow.</h2>
      <p>We’ll map your systems and approval steps, identify where actions can fail or become hard to verify, and give you a written plan with acceptance criteria your team can use.</p>
      <a className="editorial-button" href="#assessment">See what the assessment includes</a>
    </section>
  </EditorialLayout>;
}
