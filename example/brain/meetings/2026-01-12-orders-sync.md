# Online orders sync · 2026-01-12

**Source:** [transcript](raw/2026-01-12-orders-sync.txt)
**Participants:** Dana (product), Sam (developer)
**Workstreams:** [online-orders](../workstreams/online-orders/README.md)

## What happened
- Pickup slots go from 30 to 15 minutes: "the 30-minute ones were overflowing" (Dana).
- Capacity stays at 6 orders per slot: "Keep 6 for now, we'll see after two weekends" (Dana).
- Full slots stay visible: "Show them greyed out with 'full'" (Dana).
- SMS when an order is ready: only a feasibility check, "Not now, just tell me if it's possible" (Dana).

## Decisions
- [D-002](../decisions/D-002-pickup-slots-15-min.md) · 15-minute pickup slots, max 6 orders, full slots shown as "full" (supersedes D-001)

## Requests
- R-001 · pickup slots of 15 minutes in checkout · deadline: 2026-01-23 (stated by Sam)
- R-002 · check whether an SMS can be sent when an order is ready · deadline: not set

## Ambiguous
- "we'll see after two weekends": no date or criterion to revisit the capacity of 6. *Inference:* review after 2026-01-25.
