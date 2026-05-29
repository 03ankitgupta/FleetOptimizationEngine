# Fleet Allocation Optimizer

A local full-stack logistics simulation that assigns delivery trucks to delivery orders and compares two allocation strategies:
- **Greedy** (sequential local optimization)
- **Iterative Hungarian** (repeated batched global matching)

The project is designed for interview/assignment review: clear algorithm behavior, explainable outcomes, map visualization, side-by-side comparison metrics, and automated tests.

---

## Problem Statement

Given a fleet of trucks and a set of delivery orders, assign trucks to orders while respecting operational constraints and minimizing assignment cost (primarily travel-to-pickup distance, adjusted by penalties/weights).

The system demonstrates how **local** decision-making (Greedy) differs from **batched global** decision-making (Iterative Hungarian) under realistic constraints:
- availability
- capability compatibility
- capacity limits
- working-hour feasibility
- delivery time-window feasibility

---

## Architecture Overview

### Backend (`app/`)
- FastAPI REST API
- In-memory repositories (`TruckRepository`, `OrderRepository`)
- Allocation orchestration service
- Two algorithms (`greedy.py`, `hungarian.py`)
- Scoring and feasibility service (`scoring_service.py`)
- Mock data generator (Bangalore coordinates)

### Frontend (`ui-app/`)
- React + TypeScript + Vite
- Tailwind-based dashboard UI
- Leaflet map for trucks/orders/assignment links
- Recharts comparison visuals
- Modal-driven CRUD/update/delete workflows

### Analysis & Reviewer Artifacts (`analysis/`)
- Algorithm tradeoff writeups
- User guide
- Real screenshots of current UI

---

## Tech Stack

### Frontend
- React
- TypeScript
- Vite
- TailwindCSS
- React-Leaflet
- Axios
- Recharts

### Backend
- FastAPI
- Python 3.11+
- NumPy
- SciPy (`linear_sum_assignment`)
- Pydantic
- Pytest

---

## Setup & Run

## Backend

```bash
cd app
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend docs:
- Swagger: `http://127.0.0.1:8000/docs`
- Health: `http://127.0.0.1:8000/health`

## Frontend

```bash
cd ui-app
npm install
npm run dev
```

UI URL:
- `http://127.0.0.1:5173` (or Vite-hosted localhost URL)

---

## Testing

### Backend tests
```bash
cd app
python -m pytest -q
```

### Frontend tests
```bash
cd ui-app
npm test -- --run
```

The current repository includes algorithm, API, form, and dashboard smoke-level test coverage.

---

## API Overview

### Trucks
- `GET /api/trucks`
- `POST /api/trucks`
- `PUT /api/trucks/{truck_id}`
- `DELETE /api/trucks/{truck_id}`

### Orders
- `GET /api/orders`
- `POST /api/orders`
- `PUT /api/orders/{order_id}`
- `DELETE /api/orders/{order_id}`

### Allocation
- `POST /api/allocate/greedy`
- `POST /api/allocate/hungarian`
- `POST /api/allocate/compare`

### Utilities
- `GET /api/metrics`
- `GET /api/settings`
- `PUT /api/settings`
- `POST /api/mock-data/regenerate`

### Allocation response shape
`/api/allocate/greedy` and `/api/allocate/hungarian` return:
- `algorithm`
- `assignments[]`
- `unassigned_order_ids[]`
- `metrics`
- `truck_routes[]`

`/api/allocate/compare` returns:
- `greedy` allocation result
- `hungarian` allocation result
- `per_order_differences[]`
- `summary_deltas`
- `insights[]`

---

## Algorithms (Current Implementation)

## 1) Greedy Allocation

File: `app/app/algorithms/greedy.py`

Behavior:
- Processes orders sequentially (input order as provided).
- For each order, scans all projected truck states.
- Filters infeasible pairs using scoring-service hard constraints.
- Chooses the minimum score feasible truck.
- Updates projected truck state immediately after assignment:
  - `current_location = order.delivery_location`
  - `current_load += order.load_size`
  - `worked_hours += estimated duration`
  - `next_available_at = projected completion`

Interpretation:
- Local optimizer (best immediate decision per order)
- Truck reuse supported within same run

## 2) Iterative Hungarian Allocation

File: `app/app/algorithms/hungarian.py`

Behavior:
- Builds a cost matrix for current round using feasible truck/order pairs.
- Uses `scipy.optimize.linear_sum_assignment` each round.
- Assigns matched pairs from that round.
- Updates projected truck state after each assignment (load/location/time).
- Removes assigned orders, repeats until no additional feasible matches.

Interpretation:
- **Iterative batched-global**, not one-shot global across all rounds.
- Global optimum per round’s matrix.
- Truck reuse occurs across rounds.

## Hard constraints and scoring hooks

File: `app/app/services/scoring_service.py`

Feasibility checks are controlled by settings toggles:
- `enforce_availability`
- `enforce_capacity`
- `enforce_delivery_type`
- `enforce_working_hours`
- `enforce_time_window`

Time-window handling:
- Parses `delivery_time_window` as `HH:MM-HH:MM`.
- Computes travel-to-pickup + service + delivery-leg duration.
- Checks if projected arrival/completion violate the order’s window.

Scoring terms (weighted):
- distance term (with priority multiplier)
- capacity left penalty
- underutilization penalty
- imbalance penalty

Configurable through `GET/PUT /api/settings`.

---

## Multi-Order Truck Reuse and Route State

The system supports assigning multiple orders to the same truck over one run (when constraints allow).

Where this is represented:
- Algorithm projected state in-memory during optimization (`ProjectedTruckState`)
- Output route summary in `truck_routes[]`:
  - `current_location`
  - `cumulative_working_time_hours`
  - `remaining_shift_time_hours`
  - `assigned_order_ids_in_sequence`

Important UI note:
- The map currently visualizes **assignment links** (truck location to order pickup), not full route geometry sequencing.

---

## What the System Optimizes (and What It Does Not)

Optimizes:
- Feasible assignment quality under configured constraints
- Travel-to-pickup cost + penalty-based scoring
- Comparative insight between local and iterative batched-global allocation

Does not currently optimize:
- Full multi-stop Vehicle Routing Problem (VRP)
- Turn-by-turn road-network travel times
- Dynamic traffic or stochastic dispatch events
- Persistent storage/history beyond process memory

---

## Metrics Explained

Returned in each allocation result:
- `total_travel_distance`: sum of assignment truck-to-pickup distances
- `average_assignment_score`: average of assignment score values
- `utilization_percentage`: projected total load / total fleet capacity
- `unassigned_orders`: count of unassigned orders
- `execution_time_ms`: algorithm runtime for the run
- `fulfillment_rate`: assigned orders / total orders

Compare endpoint additionally gives:
- fulfilled-order delta
- deadhead distance delta
- utilization delta
- average-score delta
- per-order assignment differences

---

## UI Walkthrough (Current)

Main dashboard includes:
- Dark top nav with fleet chips and settings access
- Collapsible left action groups:
  - Trucks: Add / Update / Delete
  - Orders: Add / Update / Delete
  - Engines: Run Greedy / Run Hungarian / Compare Algorithms / Planning Assumptions
  - Mock Data: Regenerate
- Center map with markers and assignment links
- Right metrics panel for Greedy and Hungarian
- Bottom comparison section (appears after results)

Interaction notes:
- Algorithm runs occur only on button click.
- After CRUD/delete/settings changes, user is prompted to rerun engines.
- Route visibility toggles are per algorithm and enabled when that algorithm has results.

---

## Screenshots (Real, Current UI)

### Dashboard landing
![Dashboard Landing](analysis/screenshots/01-dashboard-landing-state.png)

### Greedy and Hungarian run examples
![Greedy Results](analysis/screenshots/20-greedy-results.png)
![Hungarian Results](analysis/screenshots/21-hungarian-results.png)

### Comparison view
![Comparison Results](analysis/screenshots/22-comparison-results.png)

### Explanation panels
![Truck Explanation](analysis/screenshots/30-truck-explanation-panel.png)
![Order Explanation](analysis/screenshots/31-order-explanation-panel.png)

### Key modals
![Add Truck](analysis/screenshots/10-add-truck-form.png)
![Add Order](analysis/screenshots/11-add-order-form.png)
![Regenerate Mock Data](analysis/screenshots/12-regenerate-mock-data-modal.png)

---

## Assumptions and Limitations

- In-memory state only (process-lifetime persistence).
- Distances are haversine-based in optimization/scoring.
- Time windows are same-day `HH:MM-HH:MM` strings.
- Route visualization is simplified assignment-link rendering.
- Iterative Hungarian is batched-round global matching, not full-horizon route optimization.
- UI currently includes some emoji-based iconography; visual behavior depends on local font support.

---

## Future Improvements

- Full VRP solver integration (multi-stop route optimization)
- Road-network travel-time integration
- Enhanced scheduling semantics (date-aware windows, SLAs)
- Scenario save/load and historical benchmarking
- richer test scenarios for larger synthetic fleets

---

## Additional Docs

- User Guide: [`analysis/USER_GUIDE.md`](analysis/USER_GUIDE.md)
- Algorithm analysis: [`analysis/algorithm-comparison.md`](analysis/algorithm-comparison.md)
- Comparative review notes:
  - [`analysis/comparison-report-2026-05-29.md`](analysis/comparison-report-2026-05-29.md)
  - [`analysis/comparison-report-addendum-real-world-logistics-2026-05-29.md`](analysis/comparison-report-addendum-real-world-logistics-2026-05-29.md)
