import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import "./wds-components.css";

export function WdsShowcase({ kicker, title, description, href, label }: {
  kicker: string; title: string; description: string; href: string; label: string;
}) {
  return <article className="wds-showcase">
    <p className="wds-kicker">{kicker}</p>
    <h3>{title}</h3><p className="wds-description">{description}</p>
    <a className="wds-link" href={href}>{label}<ArrowUpRight size={16} aria-hidden="true" /></a>
  </article>;
}
export function WdsShowcaseGrid({children}: {children: ReactNode}) {
  return <div className="wds-showcase-grid">{children}</div>;
}
export function WdsMetric({value,label}: {value:string;label:string}) {
  return <div className="wds-metric"><strong>{value}</strong><span>{label}</span></div>;
}
export function WdsWorkflowStep({index,title,children}: {index:string;title:string;children:ReactNode}) {
  return <li><span>{index}</span><h3>{title}</h3><p>{children}</p></li>;
}
export function WdsPortfolio() {
  return <section className="customer-shell wds-portfolio" id="products" aria-labelledby="wds-portfolio-title">
    <p className="wds-kicker">01 / WHAT WE INVENT</p>
    <h2 id="wds-portfolio-title">Inventing technology. Engineering solutions.</h2>
    <WdsShowcaseGrid>
      <WdsShowcase kicker="PRODUCT / REVIEW" title="Evidence Engine" description="Review authorization, recorded activity and unresolved outcomes. Explore fictional sample records." href="/experiences/evidence-engine" label="Explore sample demo" />
      <WdsShowcase kicker="LANGUAGE / EXECUTION" title="VOW" description="Explore our execution language and runtime." href="/vow" label="Explore VOW" />
      <WdsShowcase kicker="INFRASTRUCTURE" title="JCEE-INFRA" description="Authorization, execution and evidence infrastructure. See the engineering scope." href="/capabilities/infrastructure" label="Engineering overview" />
    </WdsShowcaseGrid>
    <p className="wds-kicker">02 / WHERE IT APPLIES</p>
    <h2>Built for the real work.</h2>
    <WdsShowcaseGrid>
      <WdsShowcase kicker="INDUSTRIAL DISTRIBUTION / IN DEVELOPMENT" title="Order Intelligence" description="Compare purchase orders and sales orders, identify exceptions and preserve their context. Begin with a proposed read-only evaluation." href="/solutions/distribution" label="Explore industry solution" />
      <WdsShowcase kicker="ENGINEERING" title="Build around your business" description="Scoped custom software and systems integration." href="/solutions#build" label="Explore services" />
      <WdsShowcase kicker="RESEARCH" title="See the work behind it" description="Published research, experiments and the Public Registry." href="/research" label="Explore research" />
    </WdsShowcaseGrid>
  </section>;
}
