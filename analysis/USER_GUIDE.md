# Fleet Allocation Optimizer — User Guide

This guide explains how to operate the current Fleet Allocation Optimizer UI and how to interpret what you see as a reviewer.

- Application URL: `http://127.0.0.1:5173`
- Backend API URL: `http://127.0.0.1:8000`

---

## 1) Overview

Fleet Allocation Optimizer is a local simulation dashboard for assigning trucks to delivery orders and comparing:
- **Greedy** sequential local assignment
- **Iterative Hungarian** repeated batched global matching

It is built for transparency:
- visible constraints
- per-order/truck explanations
- side-by-side comparison metrics

---

## 2) Application Layout

The UI is split into four zones:
1. **Top Navbar**: app title, fleet chips, settings shortcut
2. **Left Sidebar**: truck/order actions, engine controls, mock data, legend, route toggles
3. **Center Map**: truck/order markers + assignment links + explanation panel
4. **Right Metrics + Bottom Comparison**: algorithm metrics and detailed compare section

Screenshot:

![Dashboard Landing](screenshots/01-dashboard-landing-state.png)

---

## 3) Dashboard Walkthrough

### Left Sidebar groups
- **Trucks**: Add / Update / Delete
- **Orders**: Add / Update / Delete
- **Engines**: Run Greedy, Run Hungarian, Compare Algorithms, Planning Assumptions
- **Mock Data**: Regenerate Mock Data

### Route legend and toggles
- Marker legend: truck, unassigned truck, assigned order, unassigned order
- Route toggles:
  - Greedy routes
  - Hungarian routes

Toggles are enabled once that algorithm has produced results.

---

## 4) Add Truck

1. Expand **Trucks**.
2. Click **Add Truck**.
3. Fill fields (ID, capacity, availability, capabilities, location, load, working hours).
4. Click **Save Truck**.

After save, a toast prompts rerun of algorithms.

Screenshot:

![Add Truck Form](screenshots/10-add-truck-form.png)

---

## 5) Add Order

1. Expand **Orders**.
2. Click **Add Order**.
3. Fill fields (ID, pickup/delivery coordinates, load, type, priority, time window).
4. Click **Save Order**.

After save, rerun is required to refresh plan results.

Screenshot:

![Add Order Form](screenshots/11-add-order-form.png)

---

## 6) Update / Delete Trucks and Orders

### Update
- Select existing ID from assisted input.
- Current values auto-populate.
- Edit and submit.
- If no value changed, UI shows **“No change to update.”**

### Delete
- Multi-select checkboxes with live search.
- Selection summary is shown above list.
- Confirmation appears in-app (not browser native).
- On success, rerun prompt toast is shown.

---

## 7) Run Greedy

1. In **Engines**, click **Run Greedy**.
2. Wait for completion toast.
3. Greedy metrics populate and orange links appear when Greedy route toggle is on.

Screenshot:

![Greedy Results](screenshots/20-greedy-results.png)

---

## 8) Run Hungarian

1. Click **Run Hungarian**.
2. Wait for completion toast.
3. Hungarian metrics populate and green links appear when Hungarian route toggle is on.

Screenshot:

![Hungarian Results](screenshots/21-hungarian-results.png)

---

## 9) Run Compare

1. Click **Compare Algorithms**.
2. System executes both algorithms.
3. Bottom comparison section shows:
   - winner cards
   - grouped bar chart
   - compare insights
   - assignment-difference table

Screenshot:

![Comparison Results](screenshots/22-comparison-results.png)

---

## 10) Regenerate Mock Data

1. Expand **Mock Data**.
2. Click **Regenerate Mock Data**.
3. Enter truck/order counts.
4. Submit to regenerate new scenario.

Defaults are typically 10 trucks / 20 orders for readability.

Screenshot:

![Regenerate Mock Data](screenshots/12-regenerate-mock-data-modal.png)

---

## 11) Interpreting Metrics

Per algorithm card:
- **Total Distance**: sum of truck→pickup assignment distance
- **Fulfillment %**: assigned orders / total orders
- **Utilization %**: projected load across fleet capacity
- **Execution**: runtime for that algorithm run
- **Unassigned Orders/Trucks**: workload and feasibility gaps

Comparison section additionally summarizes deltas between algorithms.

---

## 12) Interpreting the Map

### Marker meaning
- `🚚`: truck
- `⚠️🚚`: unassigned truck in visible algorithm layers
- `📦`: order pickup
- `⚠️📦`: unassigned order in visible algorithm layers

### Route meaning
- Solid amber line: Greedy assignment link (truck location to order pickup)
- Solid green line: Hungarian assignment link

### Fit control
- **Fit All Markers** button zooms map to include all truck/order points.

---

## 13) Truck/Order Explanation Panels

Click a marker to open explanation panel.

### Truck panel includes
- assigned/unassigned status per visible algorithm
- assigned orders list
- closest distance among assignments
- base vs projected capacity
- capability and availability context
- first assignment explanation sentence

Screenshot:

![Truck Explanation Panel](screenshots/30-truck-explanation-panel.png)

### Order panel includes
- fulfillment/unassigned status per visible algorithm
- assigned truck (if any)
- distance and reason text
- for unassigned orders, blocker counters:
  - availability blocked
  - capability mismatch
  - capacity shortfall
  - working-hours blocked
  - feasible trucks remaining

Screenshot:

![Order Explanation Panel](screenshots/31-order-explanation-panel.png)

---

## 14) Interpreting Compare Insights

The compare panel combines API-provided (or derived fallback) summary values:
- extra fulfilled orders
- deadhead reduction
- utilization delta
- average score delta

It also provides a per-order difference table (Greedy vs Hungarian status/truck).

---

## 15) Current Limitations (Important for Reviewers)

- This is **not** a full VRP route optimizer.
- Route visualization is assignment-link level, not full stop-by-stop path simulation.
- Distances in allocation scoring are haversine-based, not road-network ETA.
- State is in-memory and resets when backend process restarts.

---

## 16) Screenshot Index

- `screenshots/01-dashboard-landing-state.png`
- `screenshots/02-map-trucks-visible.png`
- `screenshots/03-map-orders-visible.png`
- `screenshots/10-add-truck-form.png`
- `screenshots/11-add-order-form.png`
- `screenshots/12-regenerate-mock-data-modal.png`
- `screenshots/20-greedy-results.png`
- `screenshots/21-hungarian-results.png`
- `screenshots/22-comparison-results.png`
- `screenshots/30-truck-explanation-panel.png`
- `screenshots/31-order-explanation-panel.png`
