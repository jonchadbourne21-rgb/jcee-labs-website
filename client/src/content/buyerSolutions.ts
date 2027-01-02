export const buyerSolutionGroups = [
  {
    "title": "Govern AI actions",
    "categories": [
      {
        "id": "agent-governance",
        "example": {"headline": "Give the agent rules it can follow.", "case": "An agent prepares a billing change. Your policy decides which steps can proceed and when someone has to approve.", "facts": [["Action", "Prepare a billing change"], ["Rule", "Approval before submission"], ["Decision", "Route for approval"]]},
        "title": "AI Agent Governance",
        "description": "Set rules for what AI agents can do in your business. Choose which actions need approval and what evidence your team needs to review the result.",
        "href": "/solutions#assessment",
        "label": "See what the assessment includes"
      },
      {
        "id": "human-approval",
        "example": {"headline": "Give the reviewer the decision and its context.", "case": "A refund request needs a person. Put the amount, reason, and proposed next step together so they can make the call.", "facts": [["Request", "Refund an invoice"], ["Reviewer", "Finance lead"], ["Decision", "Pending review"]]},
        "title": "Human-in-the-Loop Automation",
        "description": "Route refunds, account changes, and other exceptions to the right person before the workflow makes a change.",
        "href": "/solutions#assessment",
        "label": "See the human review deliverables"
      },
      {
        "id": "agent-authorization",
        "example": {"headline": "Tie the permission to this action.", "case": "A team approves one account update. The workflow checks the account, allowed change, and expiry when it attempts the update.", "facts": [["Scope", "One account"], ["Action", "Update billing contact"], ["Validity", "Until 3:00 p.m."]]},
        "title": "Fine-Grained Agent Authorization",
        "description": "Give an agent permission for a specific action, account, destination, or amount. Define when approval expires and how withdrawal is handled.",
        "href": "/technology#detail-authorization",
        "label": "Explore permission checks"
      }
    ]
  },
  {
    "title": "Recover and verify work",
    "categories": [
      {
        "id": "recovery-audit",
        "example": {"headline": "Find out what happened after the reply went missing.", "case": "A booking request times out. Review the original attempt and look for a matching calendar record before closing the request.", "facts": [["Attempt", "Booking requested"], ["Reply", "Timed out"], ["Result", "Needs a calendar check"]]},
        "title": "Workflow Recovery & Audit Trails",
        "description": "When a system stops responding, check whether the action went through before retrying. See who approved it, what was attempted, and what still needs review.",
        "href": "/experiences/evidence-engine",
        "label": "Explore a sample action record"
      },
      {
        "id": "durable-execution",
        "example": {"headline": "Pick up from the last known state.", "case": "An approval workflow is interrupted after sending an update. Use the saved attempt and the destination record to choose the next step.", "facts": [["Checkpoint", "Update sent"], ["Observation", "Reply missing"], ["Next step", "Check the destination"]]},
        "title": "Durable Execution",
        "description": "Give interrupted workflows a clear way to resume. Keep a record of the attempted action and use the connected system\u2019s evidence to decide whether to resume, retry, or hold.",
        "href": "/technology#detail-durable-recovery",
        "label": "See how recovery works"
      },
      {
        "id": "agent-testing",
        "example": {"headline": "Test the exceptions your team actually sees.", "case": "Rehearse a duplicate request, an expired approval, and a lost reply. Agree what the workflow should do before putting it in front of customers.", "facts": [["Case", "Duplicate request"], ["Expected", "Avoid another submission"], ["Review", "Confirm the outcome"]]},
        "title": "AI Agent Testing & Evaluation",
        "description": "Test the cases that can derail an automated workflow, including expired approvals, duplicate requests, lost replies, and conflicting records.",
        "href": "/solutions#assessment",
        "label": "See what the assessment includes"
      }
    ]
  },
  {
    "title": "Find order exceptions",
    "categories": [
      {
        "id": "order-reconciliation",
        "example": {"headline": "See where the order and the system disagree.", "case": "Compare the submitted purchase order with the ERP record. Give the reviewer the specific mismatch instead of a generic error.", "facts": [["Purchase order", "25 units"], ["ERP record", "20 units"], ["Exception", "Quantity differs"]]},
        "title": "Order Reconciliation & Exception Management",
        "description": "Compare purchase orders with ERP records. Flag missing orders, duplicates, and discrepancies so your team can decide what needs correction.",
        "href": "/experiences/order-intelligence",
        "label": "Try the order review walkthrough"
      }
    ]
  },
  {
    "title": "Check the sources AI uses",
    "categories": [
      {
        "id": "knowledge-governance",
        "example": {"headline": "Show the source behind the answer.", "case": "An assistant cites a policy when answering a support question. The reviewer can check which edition applied and whether a newer version exists.", "facts": [["Source", "Returns policy"], ["Edition used", "Version 3"], ["Review", "Check it is current"]]},
        "title": "AI Knowledge Governance",
        "description": "See which source and policy version informed an AI recommendation. Check whether that source is current before your team relies on it.",
        "href": "/technology#detail-governed-knowledge",
        "label": "See how source versions are tracked"
      }
    ]
  }
] as const;

export const featuredBuyerSolutions = [
  buyerSolutionGroups[0].categories[0],
  buyerSolutionGroups[1].categories[0],
  buyerSolutionGroups[2].categories[0],
] as const;
