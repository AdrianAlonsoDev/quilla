# 0005 · Business language first, technical definitions second

Accepted 2026-11-13 after user review.

The first release exposed the underlying request/offer/agreement/case abstractions as the product. It looked coherent but failed to explain and reproduce the maritime business. Owners were expected to edit JSON.

Keep the reusable domain and immutable snapshots, but expose concrete workflows: travel/professional/review, policies, claims, messages, business setup and route prices. Ordinary owners work with forms and a review queue. Advanced users may inspect or export declarative JSON. Server-side validation and role checks remain identical for both entry points.

Claims may exist before a policy, so the policy relationship is optional. Questions and claims share the conversation infrastructure; they remain distinguishable in navigation and lists. Read cursors are per authenticated member, monotonic, and bounded to messages they can see. Inbox previews never include private notes. Read receipts mean a visible conversation was opened, not a promise that a human understood its content.

Reference behavior is reconstructed from remote static evidence. Commercial claims, company branding, unsafe configuration and undocumented production assumptions are not imported. Demo rates and the four-country catalogue are explicitly synthetic. Existing illustrations remain original assets with recorded provenance.
