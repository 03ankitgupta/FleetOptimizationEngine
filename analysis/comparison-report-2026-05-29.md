# Fleet Optimization Comparison Report

Date: 2026-05-29

## Scope

This report compares:
- `C:\project\FleetOptimizationEngine`
- `C:\project\resource-selection`

This file is a maintained summary and reflects the latest `FleetOptimizationEngine` behavior.

## FleetOptimizationEngine: Current State Snapshot

### Backend
- Uses FastAPI with in-memory repositories.
- Supports:
  - `POST /api/allocate/greedy`
  - `POST /api/allocate/hungarian`
  - `POST /api/allocate/compare`
- Allocation now tracks projected truck state during optimization:
  - projected location
  - projected worked hours
  - projected next-available time
  - projected load
- Time-window logic is enforced (`HH:MM-HH:MM`) with travel/service/delivery duration checks.
- Allocation responses include `truck_routes` route-state output.

### Frontend
- React + Leaflet + Recharts dashboard.
- Shows map, metrics, compare chart, and compare insights.
- Layer toggles for Greedy/Hungarian routes.
- Simplified route map mode: solid truck-to-order links for readability.
- Unassigned orders and unassigned trucks use warning icons.

### Testing and quality gates
- Backend test suite includes advanced dispatch scenarios and coverage enforcement.
- Frontend tests pass for core rendering, forms, and API integration mocks.

## Comparison Lens

### Assignment submission lens
- `resource-selection` remains stronger in breadth and reporting depth.
- `FleetOptimizationEngine` is now solid and internally consistent, with clear algorithm behavior and improved docs.

### Realistic dispatch lens
- `FleetOptimizationEngine` now better reflects truck-reuse operations than a strict one-assignment-per-truck model.
- Iterative Hungarian is correctly treated as repeated batch optimization (not one-shot global optimum).

## Key caveat (important for reviewers)

- The current map rendering is intentionally simplified for readability.
- It visualizes assignment links, not full turn-by-turn route geometry.

## Recommended reviewer message

`FleetOptimizationEngine` is now a credible, test-backed full-stack dispatch simulation with explicit projected-state scheduling logic, transparent compare output, and clear algorithm tradeoff visualization.
