# US-001 · 15-minute pickup slots

**Workstream:** online-orders · **Status:** draft
**Source:** [minutes 2026-01-12](../../../../meetings/2026-01-12-orders-sync.md) · "Show them greyed out with 'full'"
**Decisions that apply:** D-002

## Story
As a customer, I want to pick a pickup time in 15-minute slots, so that I wait less when the bakery is busy.

## Acceptance criteria
1. **Given** the bakery opens at 08:00, **when** I open checkout, **then** I see slots at 08:00, 08:15, 08:30 and so on.
2. **Given** a slot already has 6 orders, **when** I see the slot list, **then** that slot is greyed out, labelled "full" and cannot be selected.
3. **Given** a slot has 5 orders, **when** I place an order in it, **then** the slot becomes full for the next customer.

## Not in this story
- SMS when the order is ready (R-002 is only a feasibility check).
