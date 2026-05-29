from app.models.order import Order, OrderPriority
from app.models.settings import OptimizationSettings
from app.models.truck import Location, Truck
from app.utils.distance import haversine_km


class ScoringService:
    priority_factor = {OrderPriority.LOW: 1.0, OrderPriority.MEDIUM: 1.2, OrderPriority.HIGH: 1.5}
    average_speed_kmph = 30.0
    service_duration_hours = 0.25

    def __init__(self, settings: OptimizationSettings | None = None) -> None:
        self.settings = settings or OptimizationSettings()
        self.average_speed_kmph = self.settings.average_speed_kmph
        self.service_duration_hours = self.settings.service_duration_hours

    def update_settings(self, settings: OptimizationSettings) -> None:
        self.settings = settings
        self.average_speed_kmph = self.settings.average_speed_kmph
        self.service_duration_hours = self.settings.service_duration_hours

    def is_compatible(self, truck: Truck, order: Order) -> bool:
        constraints = self.settings.hard_constraints
        has_capacity = truck.capacity - truck.current_load >= order.load_size
        has_type = order.required_delivery_type in truck.supported_delivery_types
        if constraints.enforce_availability and not truck.availability:
            return False
        if constraints.enforce_capacity and not has_capacity:
            return False
        if constraints.enforce_delivery_type and not has_type:
            return False
        return True

    def parse_time_window_hours(self, delivery_time_window: str) -> tuple[float, float]:
        start_raw, end_raw = [item.strip() for item in delivery_time_window.split("-", maxsplit=1)]
        start_hour, start_minute = [int(item) for item in start_raw.split(":")]
        end_hour, end_minute = [int(item) for item in end_raw.split(":")]
        start = start_hour + start_minute / 60
        end = end_hour + end_minute / 60
        return start, end

    def estimate_order_duration_hours(self, truck: Truck, order: Order, from_location: Location | None = None) -> float:
        origin = from_location or truck.current_location
        distance_to_pickup = haversine_km(origin, order.pickup_location)
        trip_distance = haversine_km(order.pickup_location, order.delivery_location)
        return (distance_to_pickup / self.average_speed_kmph) + self.service_duration_hours + (
            trip_distance / self.average_speed_kmph
        )

    def exceeds_working_hours(
        self, truck: Truck, order: Order, worked_hours: float = 0.0, from_location: Location | None = None
    ) -> bool:
        if not self.settings.hard_constraints.enforce_working_hours:
            return False
        projected_hours = worked_hours + self.estimate_order_duration_hours(truck, order, from_location)
        return projected_hours > truck.max_working_hours

    def violates_time_window(
        self, truck: Truck, order: Order, next_available_at: float, from_location: Location | None = None
    ) -> tuple[bool, float, float]:
        start_window, end_window = self.parse_time_window_hours(order.delivery_time_window)
        origin = from_location or truck.current_location
        distance_to_pickup = haversine_km(origin, order.pickup_location)
        travel_to_pickup_hours = distance_to_pickup / self.average_speed_kmph
        trip_distance = haversine_km(order.pickup_location, order.delivery_location)
        delivery_leg_hours = trip_distance / self.average_speed_kmph
        arrival_at_pickup = next_available_at + travel_to_pickup_hours
        start_service_at = max(arrival_at_pickup, start_window)
        completion_at = start_service_at + self.service_duration_hours + delivery_leg_hours
        violates = False
        if self.settings.hard_constraints.enforce_time_window:
            violates = arrival_at_pickup > end_window or completion_at > end_window
        return violates, start_service_at, completion_at

    def estimate_distance(self, truck: Truck, order: Order, from_location: Location | None = None) -> float:
        origin = from_location or truck.current_location
        return haversine_km(origin, order.pickup_location)

    def score(self, truck: Truck, order: Order, from_location: Location | None = None) -> float:
        weights = self.settings.score_weights
        distance = self.estimate_distance(truck, order, from_location)
        capacity_left = max(truck.capacity - truck.current_load - order.load_size, 0.0)
        capacity_penalty = capacity_left / max(truck.capacity, 1.0)
        utilization_ratio = truck.current_load / truck.capacity
        under_utilization_penalty = max(0.0, 0.5 - utilization_ratio)
        imbalance_penalty = abs(0.7 - utilization_ratio)
        weighted_distance = (
            distance
            * weights.distance_weight
            * self.priority_factor[order.priority]
            * weights.priority_weight
        )
        return (
            weighted_distance
            + capacity_penalty * weights.capacity_penalty_weight
            + under_utilization_penalty * weights.underutilization_penalty_weight
            + imbalance_penalty * weights.imbalance_penalty_weight
        )
