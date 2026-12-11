import { describe, expect, it } from "vitest";
import { scenarios,replayView,makeReplayRecord } from "./orderIntelligenceReplay";
describe("source-result order replay",()=>{
  it("retains all nine observed source paths and final outcomes",()=>{
    expect(scenarios.map(s=>[s.id,s.status,s.verdict,s.dispatch])).toEqual([
      ["lost_reply_committed","Observed","PASS",1],["lost_reply_missing","Uncertain","MISSING_ORDER",1],["observer_unavailable","Uncertain",null,1],["field_mismatch","Held","FIELD_MISMATCH",1],["duplicate_order","Held","DUPLICATE_ORDER",1],["ppa","Observed","PASS",1],["acknowledged","Observed","PASS",1],["withdrawn","Held",null,0],["no_permission","Held",null,0]
    ]);
    for(const s of scenarios){const v=replayView(s,s.path.length);expect(v.status).toBe(s.status);expect(v.dispatch).toBe(s.dispatch);expect(v.trace).toEqual(s.trace);expect(v.next).toBeUndefined();expect(makeReplayRecord(s,s.path.length).externalEffects).toBe(0);}
  });
  it("withholds observation before target review and never exposes a repeat command",()=>{
    for(const s of scenarios)for(let n=0;n<s.path.length;n++){const v=replayView(s,n);expect(v.observation).toBe("NOT_CHECKED");expect(v.checks).toEqual([]);expect(v.verdict).toBeNull();if(v.executed.includes("submit"))expect(v.next).not.toBe("submit");}
  });
  it("shows the actual field mismatch, holds without permission, and labels exported replay records",()=>{
    const s=scenarios.find(x=>x.id==="field_mismatch")!;
    expect(s.checks.filter(x=>x.result==="FAIL").map(x=>x.field)).toEqual(["ship_via_account"]);
    for(const id of ["withdrawn","no_permission"]){const s=scenarios.find(x=>x.id===id)!;expect(replayView(s,s.path.length).dispatch).toBe(0);expect(replayView(s,s.path.length).status).toBe("Held");}
    expect(makeReplayRecord(s,s.path.length)).toMatchObject({kind:"SOURCE_RESULT_REPLAY_NOT_EXECUTION_RECEIPT",externalEffects:0,automaticRetry:false});
  });
});
