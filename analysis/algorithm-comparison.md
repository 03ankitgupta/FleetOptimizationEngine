# Greedy vs Iterative Hungarian — Implementation-Aligned Analysis

This document explains how allocation currently works in `FleetOptimizationEngine` and how to interpret Greedy vs Iterative Hungarian outcomes in practical operations.

---

## 1) Local vs Iterative Batched-Global Behavior

## Greedy (`app/app/algorithms/greedy.py`)
- Processes orders sequentially.
- For each order, evaluates all trucks against feasibility and score.
- Chooses the best feasible truck immediately.
- Updates that truck’s projected state (location, load, next-available time, worked hours).

This is a **local optimizer**: each assignment is optimal for the current step, not for the full remaining problem.

## Iterative Hungarian (`app/app/algorithms/hungarian.py`)
- Builds a cost matrix for the current round.
- Uses `scipy.optimize.linear_sum_assignment` to get round-optimal pairing.
- Applies assignments, updates projected truck states.
- Removes assigned orders and repeats.

This is **iterative batched-global** optimization:
- global for each round matrix
- not one-shot globally optimal across all future rounds together

---

## 2) Why Truck Reuse Matters in Real Logistics

In real dispatch operations, trucks are reusable assets over a shift.

This implementation models reuse by evolving projected truck state after each assignment:
- `current_location` moves to assigned order delivery location
- `current_load` increases by load size
- `next_available_at` and `worked_hours` advance based on travel + service + delivery durations

Without this, later assignments would unrealistically score every truck from its original location/time.

---

## 3) Constraint and Time-Window Realism

Implemented in `app/app/services/scoring_service.py`.

Hard constraints are configurable via settings toggles:
- availability
- capacity
- delivery type compatibility
- working hours
- delivery time window

Time-window feasibility:
- Parses `HH:MM-HH:MM`
- Calculates travel-to-pickup, service duration, delivery leg
- Rejects assignment if projected arrival/completion exceed window (when toggle enabled)

This raises operational realism versus pure distance-only matching.

---

## 4) Where Hungarian Is Typically Stronger

Iterative Hungarian usually performs better when:
- many candidate trucks can serve many orders
- the order mix creates cross-coupled assignment choices
- a per-round global matrix can prevent locally attractive but globally costly pairings

Commonly observed gains:
- lower total travel-to-pickup distance
- better aggregate score across assignments

---

## 5) Where Greedy Is Operationally Useful

Greedy remains useful when:
- decisions must be fast and easy to explain
- dispatch is highly incremental/streaming
- operators prefer deterministic local rules

Greedy can be easier to reason about on a per-order basis, even when it is less globally efficient.

---

## 6) Computational Tradeoffs

## Greedy
- Roughly `O(T * O)` per full pass in this structure.
- Lower overhead, simpler implementation.

## Iterative Hungarian
- Solves assignment on matrices each round (`linear_sum_assignment`).
- More expensive than Greedy due to repeated matrix optimization.
- Typically still practical for moderate fleet sizes in dashboard demos.

---

## 7) Metrics Interpretation Caveat

The project reports:
- total travel distance (truck→pickup)
- average assignment score
- utilization % (projected load / total capacity)
- unassigned orders
- execution time
- fulfillment rate

These are assignment-level metrics, not full route-optimization KPIs.

---

## 8) Practical Deployment Interpretation

Current system is best interpreted as:
- an **explainable dispatch assignment engine**
- with realistic feasibility constraints and truck reuse
- suitable for comparing local vs iterative batched-global strategies

It is **not** a full vehicle routing and scheduling platform yet.

---

## 9) Important Limitation: Not a Full VRP Solver

Even with projected route state tracking, this implementation does not solve:
- stop sequence optimization across multiple future orders
- route path minimization over full tours
- dynamic traffic/network-time-aware travel

Map visuals intentionally prioritize assignment readability over full route planning detail.

---

## 10) Recommended Reviewer Framing

A fair framing for this repository:
- strong local simulation of constrained assignment logic
- clear side-by-side comparison between Greedy and Iterative Hungarian
- truthful separation between assignment optimization and full route optimization

This makes it a credible interview/portfolio project for dispatch optimization fundamentals.
