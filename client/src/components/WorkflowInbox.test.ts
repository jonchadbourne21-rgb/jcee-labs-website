import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import WorkflowInbox, {
  createWorkflowInboxState,
  selectWorkflowInboxStage,
  workflowInboxReducer,
} from "./WorkflowInbox";

describe("illustrative email workspace", () => {
  it("keeps an edited draft through folder and scroll chapter changes", () => {
    const edited = "Please hold this request until the quantity and date are checked.";
    let state = workflowInboxReducer(createWorkflowInboxState(1), { type: "edit", value: edited });
    state = workflowInboxReducer(state, { type: "select", stage: 0 });
    state = workflowInboxReducer(state, { type: "select", stage: 2 });
    state = workflowInboxReducer(state, { type: "chapter", stage: 0 });
    state = workflowInboxReducer(state, { type: "chapter", stage: 1 });
    expect(state.draft).toBe(edited);
    expect(state.activeStage).toBe(1);
    expect(state.review).toBe("unreviewed");
  });

  it("requires a new sample review after an edit, including reverting to the original text", () => {
    let state = createWorkflowInboxState(2);
    const original = state.draft;
    state = workflowInboxReducer(state, { type: "review" });
    expect(state.review).toBe("reviewed");
    state = workflowInboxReducer(state, { type: "edit", value: "Changed reply" });
    expect(state.review).toBe("changed");
    state = workflowInboxReducer(state, { type: "edit", value: original });
    state = workflowInboxReducer(state, { type: "select", stage: 1 });
    state = workflowInboxReducer(state, { type: "chapter", stage: 2 });
    expect(state.review).toBe("changed");
    state = workflowInboxReducer(state, { type: "review" });
    expect(state.review).toBe("reviewed");
    state = workflowInboxReducer(state, { type: "review" });
    expect(state.review).toBe("unreviewed");
  });

  it("defers the latest scroll chapter while a workspace control has focus", () => {
    let state = createWorkflowInboxState(1);
    state = workflowInboxReducer(state, { type: "focus" });
    state = workflowInboxReducer(state, { type: "edit", value: "Work in progress" });
    state = workflowInboxReducer(state, { type: "chapter", stage: 2 });
    state = workflowInboxReducer(state, { type: "chapter", stage: 0 });
    expect(state.activeStage).toBe(1);
    expect(state.pendingStage).toBe(0);
    expect(state.draft).toBe("Work in progress");
    state = workflowInboxReducer(state, { type: "blur" });
    expect(state.activeStage).toBe(0);
    expect(state.focusWithin).toBe(false);
    expect(state.pendingStage).toBeNull();
    expect(state.draft).toBe("Work in progress");
  });

  it("honors an explicit folder selection over an already queued scroll change", () => {
    let state = workflowInboxReducer(createWorkflowInboxState(1), { type: "focus" });
    state = workflowInboxReducer(state, { type: "chapter", stage: 0 });
    state = workflowInboxReducer(state, { type: "select", stage: 2 });
    state = workflowInboxReducer(state, { type: "blur" });
    expect(state.activeStage).toBe(2);
    expect(state.pendingStage).toBeNull();
  });

  it("syncs an explicit choice to the parent so a previous chapter can be selected again", () => {
    let parentStage: 0 | 1 | 2 = 0;
    let state = workflowInboxReducer(createWorkflowInboxState(parentStage), { type: "focus" });
    const notifyParent = vi.fn((next: 0 | 1 | 2) => { parentStage = next; });
    selectWorkflowInboxStage(2, action => { state = workflowInboxReducer(state, action); }, notifyParent);
    expect(parentStage).toBe(2);
    expect(state.activeStage).toBe(2);
    expect(notifyParent).toHaveBeenCalledTimes(1);
    expect(notifyParent).toHaveBeenCalledWith(2);

    // The parent reflects the folder choice while the workspace still has focus.
    state = workflowInboxReducer(state, { type: "chapter", stage: parentStage });
    state = workflowInboxReducer(state, { type: "blur" });
    // Clicking the first chapter now changes the parent's previous value of 2.
    parentStage = 0;
    state = workflowInboxReducer(state, { type: "chapter", stage: parentStage });
    expect(state.activeStage).toBe(0);
    expect(notifyParent).toHaveBeenCalledTimes(1);
  });

  it("renders labelled local-only controls and unresolved calendar and booking checks", () => {
    const markup = renderToStaticMarkup(createElement(WorkflowInbox, { stage: 2 }));
    const editorId = markup.match(/<textarea[^>]*id="([^"]+)"/)?.[1];
    expect(editorId).toBeTruthy();
    expect(markup).toContain(`for="${editorId}"`);
    expect(markup).toContain('src="/brand/vydrall-receipt-profile.png"');
    expect(markup).toContain("Calendar unverified");
    expect(markup).toContain("Booking unconfirmed");
    expect(markup).toContain("No inbox is connected and no messages are sent.");
    expect(markup).toContain('role="status"');
    expect(markup).toContain('data-stage="2"');
    expect(markup).not.toMatch(/<form\b|type="submit"/);
  });

  it("preserves a read-only illustration when interactivity is disabled", () => {
    const markup = renderToStaticMarkup(createElement(WorkflowInbox, { stage: 1, interactive: false, compact: true }));
    expect(markup).toContain('data-compact="true"');
    expect(markup).toContain('data-interactive="false"');
    expect(markup).not.toMatch(/<textarea\b/i);
    expect(markup).toContain('class="air-inbox-readonly-draft"');
    expect(markup).toContain("We’re verifying whether your Friday appointment");
    const folderButtons = [...markup.matchAll(/<button[^>]*class="air-inbox-nav-button"[^>]*>/g)];
    expect(folderButtons).toHaveLength(3);
    expect(folderButtons.every(([button]) => button.includes('disabled=""'))).toBe(true);
  });
});
