from app.models.assignment import Assignment
from app.models.order import Order
from app.models.projected_truck_state import ProjectedTruckState
from app.models.truck import Truck
from app.services.scoring_service import ScoringService


def run_greedy(trucks: list[Truck], orders: list[Order], scoring_service: ScoringService) -> tuple[list[Assignment], list[str]]:
    assignments: list[Assignment] = []
    unassigned: list[str] = []
    states = {
        truck.id: ProjectedTruckState(truck=truck.model_copy(deep=True))
        for truck in trucks
    }

    for order in orders:
        best_state: ProjectedTruckState | None = None
        best_score = float("inf")
        best_distance = 0.0
        best_completion = 0.0
        best_duration = 0.0

        for state in states.values():
            truck = state.truck
            if not scoring_service.is_compatible(truck, order):
                continue
            if scoring_service.exceeds_working_hours(
                truck, order, state.worked_hours, from_location=truck.current_location
            ):
                continue
            violates_window, _, completion_at = scoring_service.violates_time_window(
                truck, order, state.next_available_at, from_location=truck.current_location
            )
            if violates_window:
                continue
            candidate_score = scoring_service.score(truck, order, from_location=truck.current_location)
            if candidate_score < best_score:
                best_score = candidate_score
                best_state = state
                best_distance = scoring_service.estimate_distance(truck, order, from_location=truck.current_location)
                best_completion = completion_at
                best_duration = scoring_service.estimate_order_duration_hours(
                    truck, order, from_location=truck.current_location
                )

        if not best_state:
            unassigned.append(order.id)
            continue

        best_truck = best_state.truck
        best_truck.current_load += order.load_size
        best_truck.current_location = order.delivery_location
        best_state.worked_hours += best_duration
        best_state.next_available_at = best_completion
        best_state.assigned_order_ids_in_sequence.append(order.id)
        explanation = (
            f"Truck {best_truck.id} assigned because it was the nearest valid "
            f"{order.required_delivery_type.lower()} truck with sufficient capacity."
        )
        assignments.append(
            Assignment(
                truck_id=best_truck.id,
                order_id=order.id,
                score=round(best_score, 3),
                estimated_distance=round(best_distance, 3),
                explanation=explanation,
            )
        )

    return assignments, unassigned
