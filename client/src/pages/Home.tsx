import CoreHeader from "@/components/CoreHeader";
import BrandFooter from "@/components/BrandFooter";
import ProductOverview from "@/components/ProductOverview";
import TechnicalBento from "@/components/TechnicalBento";
import CapabilityCatalog from "@/components/CapabilityCatalog";
import { WdsPortfolio } from "@/components/WdsComponents";
import "./home-editorial-refresh.css";

/**
 * Buyer-first homepage: one hero with the three ways to work with us, the
 * capabilities, how it works, who it is for, and one call to action carrying
 * the page's single evidence note.
 */
export default function Home() {
  return (
    <main id="top" className="unified-home customer-home worldlab-home">
      <CoreHeader integrated />
      <ProductOverview />

      <WdsPortfolio />
      <CapabilityCatalog />

      <section
        id="story"
        className="customer-shell customer-section"
        aria-labelledby="story-title"
      >
        <p className="customer-kicker">EVIDENCE ENGINE / HOW IT WORKS</p>
        <h2 id="story-title">
          See the request.
          <br />
          Check the outcome.
        </h2>
        <p className="customer-deck">
          A review workspace for AI actions. See what was authorized, what
          the system recorded, and which outcomes still need your attention.
        </p>
        <ol className="customer-steps">
          <li>
            <span>01</span>
            <h3>The permission</h3>
            <p>Review the permission attached to the action and the scope it covers.</p>
          </li>
          <li>
            <span>02</span>
            <h3>The action</h3>
            <p>See the requested change alongside the system’s recorded activity.</p>
          </li>
          <li>
            <span>03</span>
            <h3>The outcome</h3>
            <p>Separate an observed result from a held or unresolved action before deciding what to do next.</p>
          </li>
        </ol>
        <p className="customer-deck">
          In the order example above, a missing reply leaves the outcome
          uncertain. Check the record before repeating the request.
        </p>
        <div className="customer-actions">
          <a className="customer-button" href="/experiences/evidence-engine">
            Explore the sample demo ↗
          </a>
          <a className="customer-link" href="/technology">
            Read the engineering overview ↗
          </a>
        </div>
        <p className="customer-note">
          The public demo uses fictional sample records. No live systems are connected.
        </p>
      </section>

      <section
        id="fit"
        className="customer-shell customer-section"
        aria-labelledby="fit-title"
      >
        <p className="customer-kicker">WHO IT’S FOR</p>
        <h2 id="fit-title">
          For the teams responsible
          <br />
          for getting work done.
        </h2>
        <TechnicalBento />
        <div className="customer-actions">
          <a className="customer-link" href="/solutions/distribution">
            See the distribution example ↗
          </a>
        </div>
      </section>

      <section
        id="consultation"
        className="customer-shell customer-section customer-close"
        aria-labelledby="consultation-title"
      >
        <div>
          <p className="customer-kicker">LET’S BUILD SOMETHING USEFUL</p>
          <h2 id="consultation-title">
            Bring us one workflow.
            <br />
            See where JCEE could fit.
          </h2>
          <p>
            Walk through Evidence Engine with us, then discuss what you want
            to build, connect, or improve. The first conversation is free;
            paid work follows an agreed scope.
          </p>
        </div>
        <div>
          <a className="customer-button" href="/consultation?interest=evidence-engine">
            Request a demo ↗
          </a>
          <p id="evidence" className="customer-note customer-evidence-note">
            <span id="evidence-frontier" />
            <span id="current-progress" />
            <span id="technology" />
            Integrations are tested for your workflow before production use.
            Our published tests cover specific configurations.{" "}
            <a href="/registry">See results in the Public Registry ↗</a>
          </p>
        </div>
      </section>
      <div id="company">
        <BrandFooter backToTopHref="#top" />
      </div>
    </main>
  );
}
