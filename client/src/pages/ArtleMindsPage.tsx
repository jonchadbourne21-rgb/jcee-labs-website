import { useState } from "react";
import { ArrowLeft, ArrowRight, Box, ScanLine, MoveRight, Hand } from "lucide-react";
import EditorialLayout from "@/components/EditorialLayout";
import replay from "@/content/artleReplay.json";
import "./artle-minds.css";

const minds = [
  { name: "ARTLE", role: "Manipulation", status: "Simulation result", detail: "Grasp, carry and release an object. The replay below shows one recorded transfer.", icon: Hand },
  { name: "ALCO", role: "Comparative manipulation", status: "Research track", detail: "Compare how different grasp strategies handle the same manipulation task.", icon: Box },
  { name: "VELA", role: "Transport & handoffs", status: "Research track", detail: "Move an item between stations and study what establishes a successful handoff.", icon: MoveRight },
  { name: "ALVI", role: "Inspection", status: "Research track", detail: "Inspect objects and work areas and report what was observed or remains uncertain.", icon: ScanLine },
];

const phases = [
  ["Start", "The 20 g object starts on the pickup pad."],
  ["Lift", "The fingers lift the object before the arm moves sideways."],
  ["Carry", "The arm moves sideways. Both fingers retain contact through the carry."],
  ["Lower", "The hand lowers the object toward the receiving tray."],
  ["Release", "The controller starts releasing. The simulator observes 0.179 N of tray support at that instant."],
  ["Verify", "The observed endpoint was 0.249 mm from the horizontal target. This is the placement measurement, not a report that a release was requested."],
] as const;

const graphX = (seconds: number) => 48 + seconds * 55;
const graphY = (mm: number) => 166 - mm * 1.05;
const graphLine = (ordinate: 1 | 2) =>
  replay.points.map(p => `${graphX(p[0])},${graphY(p[ordinate])}`).join(" ");

export default function ArtleMindsPage() {
  const [phase, setPhase] = useState(0);
  const [witness, setWitness] = useState<"trace" | "command">("trace");
  const [t, x, z] = replay.points[replay.anchors[phase]];
  const shown = witness === "trace";
  return (
    <EditorialLayout current="research" eyebrow="JCEE WORLDLAB / EMBODIED INTELLIGENCE"
      title="ARTLE Minds" description="A research program for robot manipulation, transport, and inspection. Start with a recorded transfer and see how we tell a requested action from a verified result.">
      <div className="artle-minds">
        <section className="editorial-section" aria-labelledby="artle-roles">
          <p className="editorial-kicker">THE RESEARCH PROGRAM</p>
          <h2 id="artle-roles">Four minds. Different jobs.</h2>
          <div className="artle-grid">{minds.map(({ name, role, status, detail, icon: Icon }) =>
            <article className="artle-card" key={name}>
              <Icon aria-hidden size={22} />
              <p className="artle-status">{status}</p>
              <h3>{name}</h3><p className="artle-role">{role}</p><p>{detail}</p>
            </article>
          )}</div>
        </section>
        <section className="editorial-section" aria-labelledby="artle-replay" id="replay">
          <p className="editorial-kicker">RECORDED MUJOCO SIMULATION · ARTLE ONLY</p>
          <h2 id="artle-replay">Did the object make it to the tray?</h2>
          <p className="editorial-intro">Replay a saved simulation trace from pickup through placement. This is not a live robot or a new physics run.</p>
          <dl className="artle-metrics"><div><dt>Object mass</dt><dd>{replay.result.massG} g</dd></div><div><dt>Finger friction</dt><dd>{replay.result.friction.toFixed(2)}</dd></div><div><dt>Placement error</dt><dd>{shown ? `${replay.result.placementMm.toFixed(3)} mm` : "Not shown"}</dd></div></dl>
          <div className="artle-exhibit">
            <fieldset><legend>Evidence view</legend>
              <label><input type="radio" name="artle-evidence" checked={shown} onChange={() => setWitness("trace")} /> Recorded trace</label>
              <label><input type="radio" name="artle-evidence" checked={!shown} onChange={() => setWitness("command")} /> Release command only</label>
            </fieldset>
            {shown ? <>
              <div className="artle-steps" role="group" aria-label="Replay stages">{phases.map(([label], i) =>
                <button type="button" aria-pressed={i === phase} key={label} onClick={() => setPhase(i)}>{i + 1}. {label}</button>
              )}</div>
              <figure className="artle-graph">
                <svg viewBox="0 0 540 207" role="img" aria-label="Two sampled traces: sideways position and height of the object over simulation time. The selected stage has a vertical marker.">
                  <path d="M48 28V166H518" stroke="#87a29d" fill="none" />
                  {[0, 50, 100].map(mm => <g key={mm}><path d={`M48 ${graphY(mm)}H518`} stroke="#344944" /><text x="39" y={graphY(mm)+3} textAnchor="end">{mm}</text></g>)}
                  {[0, 2, 4, 6, 8].map(sec => <text key={sec} x={graphX(sec)} y="184" textAnchor="middle">{sec}</text>)}
                  <text x="48" y="17">Position (mm)</text><text x="518" y="201" textAnchor="end">Time (s)</text>
                  <polyline points={graphLine(1)} stroke="#a0f3d2" strokeWidth="3" fill="none" />
                  <polyline points={graphLine(2)} stroke="#92c9ff" strokeWidth="3" strokeDasharray="6 4" fill="none" />
                  <line x1={graphX(t)} x2={graphX(t)} y1="26" y2="166" stroke="#eef9f6" strokeDasharray="3 4" />
                  <circle cx={graphX(t)} cy={graphY(x)} r="5" fill="#a0f3d2" />
                  <circle cx={graphX(t)} cy={graphY(z)} r="5" fill="#92c9ff" />
                </svg>
                <figcaption><span>━ Sideways position</span><span>┅ Object height</span><span>Sampled from saved trace</span></figcaption>
              </figure>
              <div className="artle-readback" aria-live="polite" aria-atomic="true">
                <strong>{phases[phase][0]} · {t.toFixed(3)} s</strong>
                <p>{phases[phase][1]}</p>
                <p>Recorded position: {x.toFixed(2)} mm sideways · {z.toFixed(2)} mm high.</p>
              </div>
              <div className="artle-paging">
                <button type="button" disabled={phase===0} onClick={() => setPhase(phase-1)}><ArrowLeft aria-hidden size={16} /> Previous</button>
                <button type="button" disabled={phase===phases.length-1} onClick={() => setPhase(phase+1)}>Next <ArrowRight aria-hidden size={16} /></button>
              </div>
            </> : <div className="artle-readback" role="status">
              <strong>Placement unresolved from this view</strong>
              <p>Release started at {replay.result.releaseS.toFixed(3)} s. A release command cannot tell us where the object ended up.</p>
              <p>Teaching view: the observed trace is hidden from the same recorded run. This is not a second experiment.</p>
            </div>}
          </div>
          {shown && <details className="artle-details"><summary>What this run establishes</summary>
            <p>The unchanged feedback controller placed the object within {replay.result.placementMm.toFixed(3)} mm horizontally. In the same scene, replaying the original applied commands also passed ({replay.result.replayMm.toFixed(3)} mm). These results don’t establish a feedback advantage.</p>
            <p>The resolved fingertip sliding coefficient was 0.40 at both fingertips. Tray and pickup-pad contact parameters matched the baseline. The replay is a sampled view of one recorded transfer through its placement measurement, not a new run.</p>
            <p>One object, one trajectory and one simulation scene. This result does not establish hardware performance, broader robustness, or performance by ALCO, VELA or ALVI.</p>
          </details>}
          <div className="editorial-actions">
            <a className="editorial-text-link" href="/research#builds-and-experiments">Back to builds &amp; experiments →</a>
            <a className="editorial-text-link" href="/experiences/evidence-engine">Explore Evidence Engine →</a>
          </div>
        </section>
      </div>
    </EditorialLayout>
  );
}
