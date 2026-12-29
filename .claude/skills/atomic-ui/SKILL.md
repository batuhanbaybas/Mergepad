---
name: atomic-ui
description: Build accessible React UI using the project's Atomic Design system without weakening feature-based ownership.
---
# Atomic UI

## Base library
The design system is built on shadcn/ui and Tailwind CSS v4. Add primitives with `npx shadcn@latest add <name>` (they land in `src/components/ui/atoms/`) and compose them; theme through the tokens in `src/styles/global.css`.

## Placement
- Atoms: buttons, badges, icons, inputs, labels, separators, typography primitives.
- Molecules: search field, filter control, avatar group, status indicator, compact metadata row.
- Organisms: inbox toolbar, PR summary panel, diff viewer shell, review composer.
- Templates: reusable page composition and layout slots.
- Feature-specific UI remains in its feature folder. Do not move a component to shared UI only because it has multiple JSX elements.

## Component rules
- Components should have one clear responsibility and typed props.
- Prefer composition and slots over boolean-prop explosions.
- Avoid embedding API calls, provider logic, persistence, or Tauri commands in shared UI.
- Keep styling consistent through design tokens and shared primitives.
- Ensure keyboard navigation, semantic roles, labels, focus visibility, and sensible empty/error states.
- Do not create abstractions for one-off UI unless they establish a deliberate design-system primitive.

## Review
Before adding a shared component, search for an existing equivalent. Before changing a primitive, check its consumers and avoid breaking unrelated features.
