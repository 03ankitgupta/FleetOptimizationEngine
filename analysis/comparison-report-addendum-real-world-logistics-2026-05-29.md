# Comparison Addendum: Real-World Logistics View

Date: 2026-05-29

## Purpose

This addendum evaluates the implementation using a practical logistics lens:

> Trucks are reusable operational assets over a shift, not single-use assignment slots.

## Updated interpretation

### What FleetOptimizationEngine now does well
- Reuses trucks across multiple orders in both algorithms.
- Enforces schedule realism using:
  - delivery windows
  - projected truck availability time
  - projected worked hours
- Uses projected truck location while assigning subsequent orders.
- Returns route-state output (`truck_routes`) for explainability.

### Why this matters operationally
- Better reflects shift-based dispatch behavior.
- Prevents misleading assignment quality from static-location assumptions.
- Improves trust in “why unassigned” outcomes under real constraints.

## Important algorithm framing

- `Greedy`: sequential local optimizer with truck reuse.
- `Iterative Hungarian`: repeated per-round global matching with truck reuse.
- `Iterative Hungarian` is not a one-shot full-horizon global optimizer.

## Practical conclusion

Under a real-world dispatch lens, the current `FleetOptimizationEngine` is materially more operationally credible than earlier versions and suitable for interview-grade demonstration of:
- local vs batched-global tradeoffs,
- route-feasible scheduling constraints,
- explainable assignment outcomes.
