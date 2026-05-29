from time import perf_counter

from app.algorithms.greedy import run_greedy
from app.algorithms.hungarian import run_iterative_hungarian
from app.models.assignment import (
    AllocationComparison,
    AllocationResult,
    Assignment,
    CompareSummaryDeltas,
    Metrics,
    OrderDifference,
    TruckRouteState,
)
from app.models.order import Order
from app.models.settings import OptimizationSettings
from app.models.truck import Truck
from app.services.scoring_service import ScoringService
from app.utils.distance import haversine_km


class AllocationService:
    def __init__(self) -> None:
        self._settings = OptimizationSettings()
        self.scoring_service = ScoringService(settings=self._settings)
        self._latest_results: dict[str, AllocationResult] = {}

    def get_settings(self) -> OptimizationSettings:
        return self._settings

    def update_settings(self, settings: OptimizationSettings) -> OptimizationSettings:
        self._settings = settings
        self.scoring_service.update_settings(settings)
        self._latest_results = {}
        return self._settings

    def allocate_greedy(self, trucks: list[Truck], orders: list[Order]) -> AllocationResult:
        return self._run("greedy", trucks, orders, run_greedy)

    def allocate_hungarian(self, trucks: list[Truck], orders: list[Order]) -> AllocationResult:
        return self._run("hungarian", trucks, orders, run_iterative_hungarian)

    def _run(self, name: str, trucks: list[Truck], orders: list[Order], runner) -> AllocationResult:
        start = perf_counter()
        assignments, unassigned = runner(trucks, orders, self.scoring_service)
        elapsed = (perf_counter() - start) * 1000
        metrics = self._build_metrics(assignments, unassigned, trucks, orders, elapsed)
        truck_routes = self._build_truck_routes(assignments, trucks, orders)
        result = AllocationResult(
            algorithm=name, assignments=assignments, unassigned_order_ids=unassigned, metrics=metrics, truck_routes=truck_routes
        )
        self._latest_results[name] = result
        return result

    def _build_metrics(
        self, assignments: list[Assignment], unassigned: list[str], trucks: list[Truck], orders: list[Order], execution_time_ms: float
    ) -> Metrics:
        total_distance = sum(item.estimated_distance for item in assignments)
        average_score = sum(item.score for item in assignments) / len(assignments) if assignments else 0.0
        total_capacity = sum(truck.capacity for truck in trucks)
        order_by_id = {order.id: order for order in orders}
        projected_load_by_truck = {truck.id: truck.current_load for truck in trucks}
        for assignment in assignments:
            assigned_order = order_by_id.get(assignment.order_id)
            if not assigned_order:
                continue
            projected_load_by_truck[assignment.truck_id] = projected_load_by_truck.get(assignment.truck_id, 0.0) + assigned_order.load_size
        projected_total_load = sum(projected_load_by_truck.values())
        utilization = (projected_total_load / total_capacity * 100) if total_capacity else 0.0
        fulfillment_rate = ((len(orders) - len(unassigned)) / len(orders) * 100) if orders else 0.0
        return Metrics(
            total_travel_distance=round(total_distance, 3),
            average_assignment_score=round(average_score, 3),
            utilization_percentage=round(utilization, 2),
            unassigned_orders=len(unassigned),
            execution_time_ms=round(execution_time_ms, 3),
            fulfillment_rate=round(fulfillment_rate, 2),
        )

    def latest_metrics(self) -> dict[str, Metrics]:
        return {name: result.metrics for name, result in self._latest_results.items()}

    def compare_algorithms(self, trucks: list[Truck], orders: list[Order]) -> AllocationComparison:
        greedy = self.allocate_greedy(trucks, orders)
        hungarian = self.allocate_hungarian(trucks, orders)
        greedy_by_order = {item.order_id: item for item in greedy.assignments}
        hungarian_by_order = {item.order_id: item for item in hungarian.assignments}
        per_order_differences: list[OrderDifference] = []
        for order in orders:
            greedy_assignment = greedy_by_order.get(order.id)
            hungarian_assignment = hungarian_by_order.get(order.id)
            per_order_differences.append(
                OrderDifference(
                    order_id=order.id,
                    greedy_status="FULFILLED" if greedy_assignment else "UNASSIGNED",
                    hungarian_status="FULFILLED" if hungarian_assignment else "UNASSIGNED",
                    greedy_truck_id=greedy_assignment.truck_id if greedy_assignment else None,
                    hungarian_truck_id=hungarian_assignment.truck_id if hungarian_assignment else None,
                    greedy_score=greedy_assignment.score if greedy_assignment else None,
                    hungarian_score=hungarian_assignment.score if hungarian_assignment else None,
                    greedy_distance=greedy_assignment.estimated_distance if greedy_assignment else None,
                    hungarian_distance=hungarian_assignment.estimated_distance if hungarian_assignment else None,
                )
            )

        greedy_fulfilled = len(greedy.assignments)
        hungarian_fulfilled = len(hungarian.assignments)
        summary_deltas = CompareSummaryDeltas(
            extra_fulfilled_orders_hungarian_vs_greedy=hungarian_fulfilled - greedy_fulfilled,
            reduced_deadhead_distance_km_hungarian_vs_greedy=round(
                greedy.metrics.total_travel_distance - hungarian.metrics.total_travel_distance, 3
            ),
            utilization_delta_percentage_hungarian_vs_greedy=round(
                hungarian.metrics.utilization_percentage - greedy.metrics.utilization_percentage, 3
            ),
            average_score_delta_hungarian_vs_greedy=round(
                greedy.metrics.average_assignment_score - hungarian.metrics.average_assignment_score, 3
            ),
        )
        insights = [
            f"Hungarian fulfilled {max(0, summary_deltas.extra_fulfilled_orders_hungarian_vs_greedy)} extra orders vs greedy."
            if summary_deltas.extra_fulfilled_orders_hungarian_vs_greedy >= 0
            else f"Greedy fulfilled {abs(summary_deltas.extra_fulfilled_orders_hungarian_vs_greedy)} extra orders vs hungarian.",
            f"Deadhead distance improvement (greedy - hungarian): {summary_deltas.reduced_deadhead_distance_km_hungarian_vs_greedy} km.",
            f"Utilization delta (hungarian - greedy): {summary_deltas.utilization_delta_percentage_hungarian_vs_greedy}%.",
            f"Average score delta (greedy - hungarian): {summary_deltas.average_score_delta_hungarian_vs_greedy}.",
        ]
        return AllocationComparison(
            greedy=greedy,
            hungarian=hungarian,
            per_order_differences=per_order_differences,
            summary_deltas=summary_deltas,
            insights=insights,
        )

    def _build_truck_routes(self, assignments: list[Assignment], trucks: list[Truck], orders: list[Order]) -> list[TruckRouteState]:
        order_by_id = {order.id: order for order in orders}
        truck_state: dict[str, dict] = {}
        for truck in trucks:
            truck_state[truck.id] = {
                "truck": truck,
                "current_location": truck.current_location,
                "cumulative_working_time_hours": 0.0,
                "assigned_order_ids_in_sequence": [],
            }

        for assignment in assignments:
            state = truck_state.get(assignment.truck_id)
            order = order_by_id.get(assignment.order_id)
            if not state or not order:
                continue
            current_location = state["current_location"]
            distance_to_pickup = haversine_km(current_location, order.pickup_location)
            delivery_distance = haversine_km(order.pickup_location, order.delivery_location)
            duration_hours = (
                distance_to_pickup / self.scoring_service.average_speed_kmph
                + self.scoring_service.service_duration_hours
                + delivery_distance / self.scoring_service.average_speed_kmph
            )
            state["cumulative_working_time_hours"] += duration_hours
            state["current_location"] = order.delivery_location
            state["assigned_order_ids_in_sequence"].append(order.id)

        routes: list[TruckRouteState] = []
        for truck_id, state in truck_state.items():
            truck = state["truck"]
            worked = state["cumulative_working_time_hours"]
            routes.append(
                TruckRouteState(
                    truck_id=truck_id,
                    current_location=state["current_location"],
                    cumulative_working_time_hours=round(worked, 3),
                    remaining_shift_time_hours=round(max(0.0, truck.max_working_hours - worked), 3),
                    assigned_order_ids_in_sequence=state["assigned_order_ids_in_sequence"],
                )
            )
        return routes
