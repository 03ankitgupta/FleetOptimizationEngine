import numpy as np
from scipy.optimize import linear_sum_assignment

from app.models.assignment import Assignment
from app.models.order import Order
from app.models.projected_truck_state import ProjectedTruckState
from app.models.truck import Truck
from app.services.scoring_service import ScoringService


def run_iterative_hungarian(
    trucks: list[Truck], orders: list[Order], scoring_service: ScoringService
) -> tuple[list[Assignment], list[str]]:
    if not trucks or not orders:
        return [], [order.id for order in orders]

    assignments: list[Assignment] = []
    unassigned_orders = orders.copy()
    states = [ProjectedTruckState(truck=truck.model_copy(deep=True)) for truck in trucks]
    penalty = 1e6
    round_number = 1

    while unassigned_orders:
        max_dim = max(len(states), len(unassigned_orders))
        cost_matrix = np.full((max_dim, max_dim), penalty, dtype=float)

        for truck_idx, state in enumerate(states):
            truck = state.truck
            for order_idx, order in enumerate(unassigned_orders):
                if not scoring_service.is_compatible(truck, order):
                    continue
                if scoring_service.exceeds_working_hours(
                    truck, order, state.worked_hours, from_location=truck.current_location
                ):
                    continue
                violates_window, _, _ = scoring_service.violates_time_window(
                    truck, order, state.next_available_at, from_location=truck.current_location
                )
                if violates_window:
                    continue
                cost_matrix[truck_idx, order_idx] = scoring_service.score(
                    truck, order, from_location=truck.current_location
                )

        row_indices, col_indices = linear_sum_assignment(cost_matrix)
        matched_order_indices: set[int] = set()

        for row, col in zip(row_indices, col_indices):
            if row >= len(states) or col >= len(unassigned_orders):
                continue
            if cost_matrix[row, col] >= penalty:
                continue
            state = states[row]
            truck = state.truck
            order = unassigned_orders[col]
            distance = scoring_service.estimate_distance(truck, order, from_location=truck.current_location)
            matched_order_indices.add(col)
            assignments.append(
                Assignment(
                    truck_id=truck.id,
                    order_id=order.id,
                    score=round(cost_matrix[row, col], 3),
                    estimated_distance=round(distance, 3),
                    explanation=(
                        f"Truck {truck.id} selected by Hungarian global matching in round {round_number} "
                        f"for {order.required_delivery_type.lower()} order {order.id}."
                    ),
                )
            )
            _, _, completion_at = scoring_service.violates_time_window(
                truck, order, state.next_available_at, from_location=truck.current_location
            )
            state.next_available_at = completion_at
            state.worked_hours += scoring_service.estimate_order_duration_hours(
                truck, order, from_location=truck.current_location
            )
            state.assigned_order_ids_in_sequence.append(order.id)
            truck.current_load += order.load_size
            truck.current_location = order.delivery_location

        if not matched_order_indices:
            break

        unassigned_orders = [order for index, order in enumerate(unassigned_orders) if index not in matched_order_indices]
        round_number += 1

    unassigned = [order.id for order in unassigned_orders]
    return assignments, unassigned


def run_hungarian(trucks: list[Truck], orders: list[Order], scoring_service: ScoringService) -> tuple[list[Assignment], list[str]]:
    return run_iterative_hungarian(trucks, orders, scoring_service)
