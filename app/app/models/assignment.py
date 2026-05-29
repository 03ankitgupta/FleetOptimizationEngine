from pydantic import BaseModel, Field


from app.models.truck import Location


class Assignment(BaseModel):
    truck_id: str = Field(min_length=1)
    order_id: str = Field(min_length=1)
    score: float
    estimated_distance: float = Field(ge=0)
    explanation: str = Field(min_length=1)


class Metrics(BaseModel):
    total_travel_distance: float
    average_assignment_score: float
    utilization_percentage: float
    unassigned_orders: int
    execution_time_ms: float
    fulfillment_rate: float


class TruckRouteState(BaseModel):
    truck_id: str
    current_location: Location
    cumulative_working_time_hours: float
    remaining_shift_time_hours: float
    assigned_order_ids_in_sequence: list[str]


class AllocationResult(BaseModel):
    algorithm: str
    assignments: list[Assignment]
    unassigned_order_ids: list[str]
    metrics: Metrics
    truck_routes: list[TruckRouteState]


class OrderDifference(BaseModel):
    order_id: str
    greedy_status: str
    hungarian_status: str
    greedy_truck_id: str | None
    hungarian_truck_id: str | None
    greedy_score: float | None
    hungarian_score: float | None
    greedy_distance: float | None
    hungarian_distance: float | None


class CompareSummaryDeltas(BaseModel):
    extra_fulfilled_orders_hungarian_vs_greedy: int
    reduced_deadhead_distance_km_hungarian_vs_greedy: float
    utilization_delta_percentage_hungarian_vs_greedy: float
    average_score_delta_hungarian_vs_greedy: float


class AllocationComparison(BaseModel):
    greedy: AllocationResult
    hungarian: AllocationResult
    per_order_differences: list[OrderDifference]
    summary_deltas: CompareSummaryDeltas
    insights: list[str]
