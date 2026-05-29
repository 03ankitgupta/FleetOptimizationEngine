from app.models.assignment import Assignment
from app.models.order import Order, OrderPriority
from app.models.truck import Location, Truck
from app.services.allocation_service import AllocationService


def test_utilization_uses_projected_post_allocation_loads() -> None:
    service = AllocationService()
    trucks = [
        Truck(
            id="T-1",
            current_location=Location(lat=12.9716, lng=77.5946),
            capacity=100,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=10,
            max_working_hours=8,
        ),
        Truck(
            id="T-2",
            current_location=Location(lat=12.9716, lng=77.5946),
            capacity=100,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=0,
            max_working_hours=8,
        ),
    ]
    orders = [
        Order(
            id="O-1",
            pickup_location=Location(lat=12.972, lng=77.595),
            delivery_location=Location(lat=12.980, lng=77.610),
            load_size=20,
            required_delivery_type="GENERAL",
            priority=OrderPriority.MEDIUM,
            delivery_time_window="08:00-12:00",
        )
    ]
    assignments = [
        Assignment(
            truck_id="T-1",
            order_id="O-1",
            score=1.0,
            estimated_distance=1.0,
            explanation="test",
        )
    ]
    metrics = service._build_metrics(assignments, [], trucks, orders, 1.0)
    assert metrics.utilization_percentage == 15.0
