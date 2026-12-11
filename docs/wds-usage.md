# WorldLab Design System — WDS 1.0 candidate usage
Source: WDS-1.0-F0; Figma master OVjzKZQOoButlPqOQVNIkl, version 2431543821401324097. Parent PR 112, commit 0b0a26efadd490df652114ec617fc8d989cb51dc.

## Brand
Use the existing approved compact wordmarks in client/public/brand/jcee-worldlab-compact-dark.svg and jcee-worldlab-compact-light.svg. Select for background contrast as CoreHeader does. Preserve aspect ratio, orbital geometry, lettering and original asset colors; do not redraw, stretch, recolor or overlay text. Keep surrounding space clear. Orbital graphics are supporting motifs, not substitutes for the wordmark. Marketing uses the dark institutional palette; product surfaces support Light and Dark. Use the tagline Intelligence that leaves receipts.

## Foundations
design/worldlab.tokens.json is the source of truth; generate CSS with pnpm foundations:generate and verify with pnpm foundations:check. Use semantic roles rather than literal palette values. Space Grotesk for display, DM Sans for body, IBM Plex Mono for technical data. Preserve existing responsive breakpoints, focus visibility and reduced-motion rules. Use 44px minimum interactive targets where the shared control token applies. Status labels must remain readable without color.

## Components
See docs/wds-reference-screen-map.json for Figma node mappings. WdsShowcase presents a product, solution, service or research item with a real destination; WdsShowcaseGrid provides responsive grouping; WdsMetric pairs a measured number with its scope; WdsWorkflowStep retains ordered-list semantics. Reuse CoreHeader and BrandFooter for navigation and brand identity, existing ui/button and marketing actions for controls, ConsultationPreview for form behavior, and JCEEWorldLabEvidenceEngine for the existing review queue, record details, statuses and theme controls. Do not replace established interaction behavior with static Figma specimens. Keep keyboard focus, accessible names, disabled states and error text. Existing code mappings are not a claim of complete variant parity.

## Imagery and claims
Use actual screenshots for actual software; label illustrative workflows and fictional records. Distinguish recorded synthetic test results from customer outcomes. No live ERP connection is implied by the distribution example. Do not use decorative graphics as evidence of execution. Preserve existing source citations, disclosures and demo paths.

## Acceptance
Run pnpm release:check and both static site variants on the exact candidate. Inspect desktop and mobile reference views and compare implemented components to their Figma counterparts. Record mismatches, not assumed parity. Keep the versioned Figma checkpoint and exact Git source lineage together.

## Component implementation checkpoint
The nine component families map to existing native header/footer and shared WdsAction, WdsField, WdsStatus, WdsEvidenceRecord, WdsMetric, WdsShowcase and WdsWorkflowStep. Theme-dependent evidence records/statuses use the existing WDS product CSS. Actions retain application-specific class names and native keyboard behavior; busy state is exposed and prevents repeat activation. Consultation fields retain browser validation and form IDs. Catalog remains immediately after the hero and before the workflow story; the portfolio follows the story. The reference screens are design specifications, not pixel-for-pixel captures. Final browser qualification remains authoritative.
