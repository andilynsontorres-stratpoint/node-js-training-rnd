# UI / design-system scope

This repository has **no Figma export** and no front end. The architecture document lists
"Any front end" as not addressed in the PRD, and `docs/designs/` is empty. Therefore Day 0 does
not generate design tokens, Tailwind configuration, components, page layouts, or iconography.

When a UI is introduced, re-run `/scaffold`'s EVALUATE step with the actual Figma export:
read the full design-system `.dc.html` (not a derived summary), check sibling token files, prefer
specific file-path statements over generic swatches, and convert colors to the target stack's
native format (Tailwind v4: `hsl()`, never raw oklch/hex).

Day 0 UI fidelity checklist items are marked N/A, not passed, until such an export exists.
