import { useState } from "react";
import EditorialLayout from "@/components/EditorialLayout";
import { WdsAction } from "@/components/WdsComponents";
import { useProductTheme } from "@/components/magicpath/useProductTheme";
import { scenarios, fields, commandLabel, replayView, makeReplayRecord } from "@/lib/orderIntelligenceReplay";
import "./order-intelligence-replay.css";

export default function OrderIntelligencePage() {
  const [id,setId] = useState(scenarios[0].id);
  const [cursor,setCursor] = useState(0);
  const {theme,toggleTheme}=useProductTheme();
  const scenario=scenarios.find(s=>s.id===id) ?? scenarios[0];
  const view=replayView(scenario,cursor);
  const record=makeReplayRecord(scenario,cursor);
  function download() {
    const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)+"\n"],{type:"application/json"}));
    const a=document.createElement("a"); a.href=url; a.download="order-intelligence-sample-replay.json"; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <EditorialLayout current="products" workplaceScene="orders" eyebrow="Interactive walkthrough"
    title="Order Intelligence"
    description="Compare what a team ordered with what its system recorded. Replay a missing reply or a mismatch to see when the team can move forward.">
    <section className="editorial-section demo-workbench demo-workbench-orders" id="walkthrough">
      <div className="je-app oi-replay" data-wds-theme={theme} aria-label="Order Intelligence sample replay">
        <div className="oi-head"><div><p className="oi-kicker">ORDER INTELLIGENCE / SYNTHETIC WALKTHROUGH</p><h2>Review the outcome.</h2></div><WdsAction type="button" onClick={toggleTheme} aria-pressed={theme==="light"}>{theme==="light"?"Dark theme":"Light theme"}</WdsAction></div>
        <p className="oi-boundary">Replay of selected results from our tested synthetic prototype. The browser does not execute the private runtime, create real permission, connect to an ERP, or perform an external action.</p>
        <div className="oi-controls"><label htmlFor="oi-scenario">Choose a recorded scenario<select id="oi-scenario" value={id} onChange={e=>{setId(e.target.value);setCursor(0)}}>{scenarios.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><WdsAction type="button" onClick={()=>setCursor(0)}>Reset replay</WdsAction></div>
        <ol className="oi-stages" aria-label="Recorded workflow steps">
          <li data-complete="true">01 <strong>Receive</strong></li>
          {scenario.path.map((c,i)=><li key={c+i} data-complete={i<cursor}><span>{String(i+2).padStart(2,"0")}</span> <strong>{commandLabel[c].replace("Replay ","")}</strong></li>)}
        </ol>
        <div className="oi-metrics"><div><span>Recorded simulated submissions</span><strong id="oi-dispatch">{view.dispatch}</strong></div><div><span>External effects</span><strong>0</strong></div><div><span>Comparison</span><strong id="oi-verdict">{view.verdict?.replaceAll("_"," ") ?? "Not checked"}</strong></div></div>
        <div className="oi-grid"><div className="oi-panel"><p className="oi-kicker">SAMPLE ORDER / REVIEW</p><h3>{scenario.title}</h3><p>Compare the seven contracted business fields and order presence. No customer information is used in this public replay.</p><dl><dt>Demo permission</dt><dd>{view.permission}</dd><dt>Recorded submission reply</dt><dd id="oi-response">{view.response.replaceAll("_"," ")}</dd><dt>Recorded target observation</dt><dd id="oi-observation">{view.observation.replaceAll("_"," ")}</dd></dl>{view.next?<WdsAction className="oi-primary" type="button" onClick={()=>setCursor(n=>Math.min(n+1,scenario.path.length))}>{commandLabel[view.next]}</WdsAction>:<p className="oi-complete">Replay complete. No automatic retry.</p>}</div>
        <div className="oi-panel"><p className="oi-kicker">EVIDENCE RECORD / LOCAL REPLAY</p><h3>What is known?</h3><span id="oi-status" className={"oi-status "+view.status.toLowerCase()}>{view.status}</span><p id="oi-outcome" role="status" aria-live="polite">{view.message}</p><h3>Recorded field checks</h3>{view.checks.length?<ul id="oi-checks" className="oi-checks">{view.checks.map(c=><li key={c.field}><span>{fields.find(([f])=>f===c.field)?.[1] ?? c.field}</span><span className={"oi-check "+c.result.toLowerCase()}>{c.result==="PASS"?"Match":"Needs review"}</span></li>)}</ul>:<p id="oi-checks">No comparison available at this step.</p>}</div></div>
        <div className="oi-panel"><div className="oi-head"><h3>Recorded workflow trace</h3><WdsAction type="button" disabled={!view.done} onClick={download}>Download replay record</WdsAction></div><ol id="oi-trace">{view.trace.map((event,i)=><li key={event+i}><code>{String(i+1).padStart(2,"0")}</code> {event.replaceAll("_"," ")}</li>)}</ol><details><summary>Inspect replay JSON</summary><pre>{JSON.stringify(record,null,2)}</pre></details><p className="oi-note">This file is a presentation of source-run outcomes, not an original execution receipt or proof of a real order.</p></div>
      </div>
    </section>
    <section className="editorial-section"><p className="editorial-kicker">SEE THE APPLICATION IN CONTEXT</p><h2>Bring us your order workflow.</h2><p>Our private synthetic application was tested on December 11, 2026. A guided demonstration can show the actual local application. Any real-system evaluation requires an agreed scope, approved data and separate qualification.</p><div className="editorial-actions"><a className="editorial-button" href="/consultation">Request a guided conversation →</a><a className="editorial-text-link" href="/solutions/distribution">See the distribution solution →</a><a className="editorial-text-link" href="/work">See the recorded work →</a></div></section>
  </EditorialLayout>;
}
