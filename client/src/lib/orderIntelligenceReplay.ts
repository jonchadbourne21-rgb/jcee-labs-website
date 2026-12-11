/** Public projection of nine synthetic paths executed against the existing Order
 * Intelligence v0.1 and seven-field OPI v0.2 workflow on December 11, 2026.
 * Values below are selected outcomes/check names, not customer data or a live
 * implementation of authority. This browser adapter only replays the results. */
export const fields = [
  ["order_presence", "Order presence"], ["customer_name", "Customer"],
  ["po_number", "Purchase order number"], ["ship_to_address", "Ship-to address"],
  ["terms_code", "Payment terms"], ["ship_via_code", "Shipping method"],
  ["ship_via_account", "Freight account"], ["total_amount", "Total amount"],
] as const;
export type ReplayStatus = "Observed" | "Held" | "Uncertain";
type Command = "prepare" | "grant" | "submit" | "observe" | "withdraw";
type Verdict = "PASS" | "MISSING_ORDER" | "DUPLICATE_ORDER" | "FIELD_MISMATCH" | null;
type Check = { field: string; result: "PASS" | "FAIL" };
type Scenario = { id: string; title: string; summary: string; path: readonly Command[]; status: ReplayStatus; response: "TIMEOUT" | "ACKNOWLEDGED" | "NOT_SENT"; observation: "AVAILABLE" | "UNAVAILABLE" | "NOT_CHECKED"; verdict: Verdict; dispatch: number; checks: readonly Check[]; trace: readonly string[]; };
const standardPath = ["prepare","grant","submit","observe"] as const;
const standardTrace = ["RECEIVE","PREPARE","GRANT","AUTHORITY_CHECK","SUBMIT","OBSERVE","REVIEW"] as const;
const passChecks: Check[] = fields.map(([field]) => ({field,result:"PASS"}));
const failedPresence: Check[] = [{field:"order_presence",result:"FAIL"}];
export const scenarios: readonly Scenario[] = [
  {id:"lost_reply_committed",title:"Timeout — matching order exists",summary:"One matching simulated order observed. Do not submit again.",path:standardPath,status:"Observed",response:"TIMEOUT",observation:"AVAILABLE",verdict:"PASS",dispatch:1,checks:passChecks,trace:standardTrace},
  {id:"lost_reply_missing",title:"Timeout — no order observed",summary:"No matching order observed in this mock read. Review required; no retry.",path:standardPath,status:"Uncertain",response:"TIMEOUT",observation:"AVAILABLE",verdict:"MISSING_ORDER",dispatch:1,checks:failedPresence,trace:standardTrace},
  {id:"observer_unavailable",title:"Target read unavailable",summary:"Target read unavailable. Outcome unresolved; no retry.",path:standardPath,status:"Uncertain",response:"TIMEOUT",observation:"UNAVAILABLE",verdict:null,dispatch:1,checks:[],trace:standardTrace},
  {id:"field_mismatch",title:"Freight account discrepancy",summary:"Order observed with field discrepancies. Human review; no retry.",path:standardPath,status:"Held",response:"ACKNOWLEDGED",observation:"AVAILABLE",verdict:"FIELD_MISMATCH",dispatch:1,checks:fields.map(([field])=>({field,result:field==="ship_via_account"?"FAIL":"PASS"})),trace:standardTrace},
  {id:"duplicate_order",title:"Duplicate candidate orders",summary:"Multiple candidate orders observed. Human review; no retry.",path:standardPath,status:"Held",response:"TIMEOUT",observation:"AVAILABLE",verdict:"DUPLICATE_ORDER",dispatch:1,checks:failedPresence,trace:standardTrace},
  {id:"ppa",title:"Prepaid and add — blank freight account",summary:"One matching simulated order observed. The comparator accepted the matching blank account.",path:standardPath,status:"Observed",response:"ACKNOWLEDGED",observation:"AVAILABLE",verdict:"PASS",dispatch:1,checks:passChecks,trace:standardTrace},
  {id:"acknowledged",title:"Acknowledged matching order",summary:"One matching simulated order observed. Do not submit again.",path:standardPath,status:"Observed",response:"ACKNOWLEDGED",observation:"AVAILABLE",verdict:"PASS",dispatch:1,checks:passChecks,trace:standardTrace},
  {id:"withdrawn",title:"Permission withdrawn",summary:"Submission held: no current matching demo permission.",path:["prepare","grant","withdraw","submit"],status:"Held",response:"NOT_SENT",observation:"NOT_CHECKED",verdict:null,dispatch:0,checks:[],trace:["RECEIVE","PREPARE","GRANT","WITHDRAW","AUTHORITY_CHECK","HOLD"]},
  {id:"no_permission",title:"No permission supplied",summary:"Submission held: no current matching demo permission.",path:["prepare","submit"],status:"Held",response:"NOT_SENT",observation:"NOT_CHECKED",verdict:null,dispatch:0,checks:[],trace:["RECEIVE","PREPARE","AUTHORITY_CHECK","HOLD"]},
];
export const commandLabel: Record<Command,string> = {prepare:"Replay preparation",grant:"Replay demo permission",withdraw:"Replay permission withdrawal",submit:"Replay submission attempt",observe:"Replay target observation"};
export function replayView(scenario: Scenario, cursor: number) {
  const n = Math.max(0, Math.min(scenario.path.length, Math.trunc(cursor)));
  const done = n === scenario.path.length;
  const executed = scenario.path.slice(0,n);
  const events = 1 + executed.reduce((sum,cmd)=>sum+(cmd==="submit"||cmd==="observe"?2:1),0);
  const attempted = executed.includes("submit");
  const withdrawn = executed.includes("withdraw");
  const permission = withdrawn ? "Withdrawn" : executed.includes("grant") ? "Recorded demo grant" : "Not recorded";
  const status: ReplayStatus = done ? scenario.status : withdrawn ? "Held" : "Uncertain";
  const message = done ? scenario.summary : withdrawn ? "Demo permission withdrawn before submission." :
    attempted ? scenario.response==="TIMEOUT" ? "Simulated reply timed out. Check target before any retry." : "Simulated acknowledgement received. Target not yet checked." :
    executed.includes("grant") ? "Demo permission recorded for the prepared request and mock target." :
    executed.includes("prepare") ? "Seven-field request prepared. Awaiting demo permission." : "Sample purchase order received. No submission attempted.";
  return { done, next:scenario.path[n], executed, status, permission, message, response:attempted?scenario.response:"NOT_SENT", observation:done?scenario.observation:"NOT_CHECKED", dispatch:attempted?scenario.dispatch:0, verdict:done?scenario.verdict:null, checks:done?scenario.checks:[], trace:scenario.trace.slice(0,events) };
}
export function makeReplayRecord(scenario: Scenario, cursor: number) {
  const view = replayView(scenario,cursor);
  return {schema:"worldlab.public-order-walkthrough/1",kind:"SOURCE_RESULT_REPLAY_NOT_EXECUTION_RECEIPT",sourceRunDate:"2026-12-11",scenario:scenario.id,completed:view.done,simulatedSubmissionCount:view.dispatch,externalEffects:0,automaticRetry:false,permission:view.permission,response:view.response,observation:view.observation,status:view.status,verdict:view.verdict,checks:view.checks,trace:view.trace};
}
