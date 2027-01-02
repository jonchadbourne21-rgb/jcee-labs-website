import React, { useEffect, useId, useReducer, useRef } from "react";
import "./workflow-inbox.css";

export type WorkflowInboxStage = 0 | 1 | 2;

export type WorkflowInboxProps = {
  stage?: WorkflowInboxStage;
  interactive?: boolean;
  className?: string;
  compact?: boolean;
  onStageChange?: (stage: WorkflowInboxStage) => void;
};

type Folder = "inbox" | "draft" | "review";
type ReviewState = "unreviewed" | "reviewed" | "changed";

type WorkflowInboxState = {
  activeStage: WorkflowInboxStage;
  draft: string;
  review: ReviewState;
  focusWithin: boolean;
  pendingStage: WorkflowInboxStage | null;
};

type WorkflowInboxAction =
  | { type: "select" | "chapter"; stage: WorkflowInboxStage }
  | { type: "edit"; value: string }
  | { type: "focus" | "blur" | "review" };

const initialDraft =
  "Thanks for checking in. We’re verifying whether your Friday appointment at 2:00 p.m. was booked. We’ll follow up when we can confirm it.";

export function createWorkflowInboxState(stage: WorkflowInboxStage): WorkflowInboxState {
  return {
    activeStage: stage,
    draft: initialDraft,
    review: "unreviewed",
    focusWithin: false,
    pendingStage: null,
  };
}

/** Local illustration state. A sample review never verifies the requested facts. */
export function workflowInboxReducer(
  state: WorkflowInboxState,
  action: WorkflowInboxAction,
): WorkflowInboxState {
  switch (action.type) {
    case "select":
      return { ...state, activeStage: action.stage, pendingStage: null };
    case "chapter":
      // Scroll can change the illustration after the user leaves its controls.
      return state.focusWithin
        ? { ...state, pendingStage: action.stage }
        : { ...state, activeStage: action.stage, pendingStage: null };
    case "focus":
      return state.focusWithin ? state : { ...state, focusWithin: true };
    case "blur":
      return {
        ...state,
        focusWithin: false,
        activeStage: state.pendingStage ?? state.activeStage,
        pendingStage: null,
      };
    case "edit":
      return action.value === state.draft
        ? state
        : {
            ...state,
            draft: action.value,
            review: state.review === "unreviewed" ? "unreviewed" : "changed",
          };
    case "review":
      return { ...state, review: state.review === "reviewed" ? "unreviewed" : "reviewed" };
  }
}

/** Notify a parent only about an explicit choice, never a scroll/prop update. */
export function selectWorkflowInboxStage(
  stage: WorkflowInboxStage,
  dispatch: (action: WorkflowInboxAction) => void,
  onStageChange?: WorkflowInboxProps["onStageChange"],
) {
  dispatch({ type: "select", stage });
  onStageChange?.(stage);
}

function FolderIcon({ folder }: { folder: Folder }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {folder === "inbox" && (
        <>
          <path d="M4 4h16v16H4z" />
          <path d="M4 13h5l2 3h2l2-3h5" />
        </>
      )}
      {folder === "draft" && (
        <>
          <path d="M13 4H5v16h14v-8" />
          <path d="m12 12 7-7 2 2-7 7-3 1z" />
        </>
      )}
      {folder === "review" && (
        <>
          <path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z" />
          <path d="m8 12 3 3 5-6" />
        </>
      )}
    </svg>
  );
}

const folders: { label: string; icon: Folder; stage: WorkflowInboxStage }[] = [
  { label: "Inbox", icon: "inbox", stage: 0 },
  { label: "Drafts", icon: "draft", stage: 1 },
  { label: "Review", icon: "review", stage: 2 },
];

/** A fictional, local-only workspace. Edits last for this mounted illustration. */
export default function WorkflowInbox({
  stage = 0,
  interactive = true,
  className,
  compact = false,
  onStageChange,
}: WorkflowInboxProps) {
  const [state, dispatch] = useReducer(workflowInboxReducer, stage, createWorkflowInboxState);
  const folderButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const panelId = `${id}-panel`;
  const headingId = `${id}-heading`;
  const draftId = `${id}-draft`;
  const draftHelpId = `${id}-draft-help`;
  const statusId = `${id}-status`;
  const { activeStage, draft, review } = state;
  const reviewed = review === "reviewed";

  useEffect(() => {
    dispatch({ type: "chapter", stage });
  }, [stage]);

  function selectStage(next: WorkflowInboxStage, moveFocus = false) {
    selectWorkflowInboxStage(next, dispatch, onStageChange);
    // Only a deliberate click moves focus, to a control that remains mounted.
    if (moveFocus) folderButtons.current[next]?.focus({ preventScroll: true });
  }

  const title = ["A customer request", "A reply to work from", "Your review comes next"][activeStage];
  const reviewStatus = reviewed
    ? "Marked reviewed in this example only. The booking remains unverified. Nothing was sent."
    : review === "changed"
      ? "Draft changed. Review it again. The booking remains unverified. Nothing was sent."
      : "Review changes this example only. The booking remains unverified. Nothing is sent.";

  return (
    <section
      className={["air-inbox", className].filter(Boolean).join(" ")}
      data-stage={activeStage}
      data-reviewed={reviewed ? "true" : "false"}
      data-interactive={interactive ? "true" : "false"}
      data-compact={compact ? "true" : "false"}
      aria-label="Illustrative email workspace"
      onFocusCapture={() => dispatch({ type: "focus" })}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          dispatch({ type: "blur" });
        }
      }}
    >
      <header className="air-inbox-topbar">
        <span className="air-inbox-brand">
          <img className="vydrall-receipt-mark" src="/brand/vydrall-receipt-profile.png" width="40" height="40" alt="" />
          Vydrall workspace
        </span>
        <span className="air-inbox-sample">Illustration · fictional data</span>
      </header>

      <div className="air-inbox-layout">
        <nav className="air-inbox-sidebar" aria-label="Sample workspace folders">
          <p className="air-inbox-sidebar-label">Your workspace</p>
          {folders.map((folder) => (
            <button
              className="air-inbox-nav-button"
              key={folder.icon}
              ref={(button) => { folderButtons.current[folder.stage] = button; }}
              type="button"
              aria-pressed={activeStage === folder.stage}
              aria-controls={panelId}
              data-active={activeStage === folder.stage ? "true" : "false"}
              disabled={!interactive}
              onClick={() => selectStage(folder.stage)}
            >
              <FolderIcon folder={folder.icon} />
              <span>{folder.label}</span>
              <span className="air-inbox-count" aria-hidden="true">1</span>
            </button>
          ))}
          <p className="air-inbox-sidebar-note">One request.<br />Everything in context.</p>
        </nav>

        <div className="air-inbox-content" id={panelId} aria-labelledby={headingId}>
          <div className="air-inbox-heading">
            <div>
              <p className="air-inbox-eyebrow">BK-4471</p>
              <h3 id={headingId}>{title}</h3>
            </div>
            <span className="air-inbox-badge" data-tone="neutral">Sample</span>
          </div>

          <div className="air-inbox-workarea">
            <article className="air-inbox-message" aria-label="Fictional customer email">
              <div className="air-inbox-message-header">
                <span className="air-inbox-avatar" aria-hidden="true">AM</span>
                <div className="air-inbox-person">
                  <strong>Avery Morgan</strong>
                  <span>Fictional customer</span>
                </div>
                <span className="air-inbox-message-time">10:24 AM</span>
              </div>
              <div className="air-inbox-body">
                <h4>Did my appointment get booked?</h4>
                <p>
                  I asked for <strong>Friday at 2:00 p.m.</strong> The page stopped responding before I saw a confirmation. Do I need to book again?
                </p>
              </div>
            </article>

            <div className="air-inbox-stage-panel">
              <div className="air-inbox-request-details" hidden={activeStage !== 0}>
                <dl className="air-inbox-facts">
                  <div><dt>Booking request</dt><dd>BK-4471</dd></div>
                  <div><dt>Requested time</dt><dd>Friday, 2:00 p.m.</dd></div>
                  <div><dt>System reply</dt><dd>Timed out</dd></div>
                </dl>
                <p className="air-inbox-hint">Check the scheduling record before making another request.</p>
                <button
                  className="air-inbox-action air-inbox-action-secondary"
                  type="button"
                  hidden={!interactive}
                  onClick={() => selectStage(1, true)}
                >
                  View sample draft <span aria-hidden="true">↗</span>
                </button>
              </div>

              {/* Keep the editor mounted across stages so its text and caret survive. */}
              <article className="air-inbox-draft" hidden={activeStage === 0} aria-label="Illustrative draft reply">
                <div className="air-inbox-draft-header">
                  {interactive ? <label className="air-inbox-draft-label" htmlFor={draftId}>
                    <FolderIcon folder="draft" /> Draft reply
                  </label> : <span className="air-inbox-draft-label"><FolderIcon folder="draft" /> Draft reply</span>}
                  <span className="air-inbox-badge" data-tone="warm">Not sent</span>
                </div>
                <dl className="air-inbox-email-meta">
                  <div><dt>To</dt><dd>Avery Morgan · fictional customer</dd></div>
                  <div><dt>Subject</dt><dd>Re: Friday appointment</dd></div>
                </dl>
                {interactive ? <textarea
                  className="air-inbox-editor"
                  id={draftId}
                  value={draft}
                  onChange={(event) => dispatch({ type: "edit", value: event.target.value })}
                  aria-describedby={`${draftHelpId} ${statusId}`}
                  spellCheck={false}
                /> : <p className="air-inbox-readonly-draft">{draft}</p>}
                <p className="air-inbox-draft-note" id={draftHelpId}>
                  {interactive ? "Try editing this draft. " : "Sample draft. "}
                  Changes stay in this preview until you leave the page.
                </p>
                <button
                  className="air-inbox-action air-inbox-action-secondary"
                  type="button"
                  hidden={activeStage !== 1 || !interactive}
                  onClick={() => selectStage(2, true)}
                >
                  See what needs review <span aria-hidden="true">→</span>
                </button>

                <div className="air-inbox-review" hidden={activeStage !== 2} aria-label="Sample human review">
                  <div className="air-inbox-review-heading">
                    <strong>A quick check, then your decision.</strong>
                    <span className="air-inbox-badge" data-tone={reviewed ? "green" : "warm"}>
                      {reviewed ? "Sample reviewed" : "Needs review"}
                    </span>
                  </div>
                  <div className="air-inbox-review-item">
                    <span>Requested time · Friday, 2:00 p.m.</span>
                    <span>Calendar unverified</span>
                  </div>
                  <div className="air-inbox-review-item">
                    <span>Original request · reply timed out</span>
                    <span>Booking unconfirmed</span>
                  </div>
                  <button
                    className="air-inbox-action"
                    type="button"
                    disabled={!interactive}
                    aria-pressed={reviewed}
                    onClick={() => dispatch({ type: "review" })}
                  >
                    {reviewed ? "Reset sample review" : "Mark sample reviewed"}
                    <span aria-hidden="true">{reviewed ? "↺" : "✓"}</span>
                  </button>
                </div>

                <p className="air-inbox-status" id={statusId} role="status" aria-live="polite" aria-atomic="true">
                  {reviewStatus}
                </p>
              </article>
            </div>
          </div>
        </div>
      </div>

      <footer className="air-inbox-footer">
        <span className="air-inbox-footer-dot" aria-hidden="true" />
        Sample only. No inbox is connected and no messages are sent.
      </footer>
    </section>
  );
}
