# Styles by responsibility

`apps/web/src/app/globals.css` is the single global entry point. Explicit cascade layers pin precedence in development and production: foundation → workshop → business → workbench. Scenic landing styles are deliberately local to the landing and use an `l-` namespace.

The shared foundation owns tokens, document defaults, controls, records, shell and responsive/print behavior, in that order (`packages/ui/src/styles/`). General containment and hidden-field spacing belong to primitives; product components must not append global button, input or body patches. Business layout imports focused conversation, studio and pricing composition files. Workbench owns task-first desk/portal compositions. Responsive conditions stay with their owning composition.

The consolidation preserves distinct fallback declarations and explicitly removes only superseded or exact duplicates. Do not merge media blocks across intervening rules merely to reduce line count: cascade order is behavior. New breakpoint fixes should update the owning rule rather than append a chronological override. Verify both themes and the short/narrow layout after changes.

The browser suite measures visible control bounds, document width and reachable save controls, captures both examples, and checks network/empty states. These checks do not constitute a full visual-accessibility audit or native browser zoom coverage.

The task-first workbench rules were consolidated by selector and breakpoint. A before/after comparison of all computed CSS properties on the desk/portal task components found zero changed values across both themes and 1440×900, 720×450 and 390×664. This is evidence for that consolidation, not a pixel comparison of every component.
