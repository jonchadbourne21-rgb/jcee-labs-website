import type { ReactNode, ComponentProps } from "react";
import { ArrowUpRight } from "lucide-react";
import "./wds-components.css";

/** Native actions keep application-specific classes and behavior. */
export function WdsAction({ busy = false, disabled, ...props }: ComponentProps<"button"> & {busy?:boolean}) {
  return <button {...props} disabled={disabled || busy} aria-busy={busy || undefined} />;
}
/** Native label/control structure; browser validation remains authoritative. */
export function WdsField({htmlFor, children}: {htmlFor:string;children:ReactNode}) {
  return <label className="wds-field" htmlFor={htmlFor}>{children}</label>;
}
export type WdsOutcome = "Uncertain" | "Held" | "Observed";
export function WdsStatus({status}: {status:WdsOutcome}) {
  return <span className={`je-status je-status-${status.toLowerCase()}`}><span aria-hidden="true" />{status}</span>;
}
export function WdsEvidenceRecord({status,title,id,system,time,selected,onClick,symbol,chevron}: {
  status:WdsOutcome;title:string;id:string;system:string;time:string;selected:boolean;onClick:()=>void;symbol:ReactNode;chevron:ReactNode;
}) {
  return <button type="button" className={`je-record-row ${selected ? 'selected' : ''}`} onClick={onClick} aria-pressed={selected}>
    <span className={`je-record-symbol ${status.toLowerCase()}`}>{symbol}</span>
    <span className="je-record-name"><strong>{title}</strong><small><span className="je-record-id" data-wds-type="data">{id}</span><span className="je-record-separator">·</span>{system}</small></span>
    <span className="je-record-state"><WdsStatus status={status}/><small data-wds-type="data">{time} / EXAMPLE</small></span>{chevron}
  </button>;
}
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
    <a className="wds-link" href="/products">Explore all products and technology <ArrowUpRight size={16} aria-hidden="true" /></a>
    <p className="wds-kicker">02 / WHERE IT APPLIES</p>
    <h2>Built for the real work.</h2>
    <WdsShowcaseGrid>
      <WdsShowcase kicker="INDUSTRIAL DISTRIBUTION / IN DEVELOPMENT" title="Order Intelligence" description="Explore our tested synthetic order workflow, find discrepancies and review the outcome. Begin with a proposed read-only evaluation." href="/solutions/distribution" label="Explore industry solution" />
      <WdsShowcase kicker="ENGINEERING" title="Build around your business" description="Scoped custom software and systems integration." href="/services" label="Explore services" />
      <WdsShowcase kicker="RESEARCH" title="See the work behind it" description="Published research, experiments and the Public Registry." href="/research" label="Explore research" />
    </WdsShowcaseGrid>
    <div className="editorial-actions"><a className="wds-link" href="/experiences/order-intelligence">Try Order Intelligence <ArrowUpRight size={16} aria-hidden="true" /></a><a className="wds-link" href="/work">Explore our work <ArrowUpRight size={16} aria-hidden="true" /></a></div>
  </section>;
}
