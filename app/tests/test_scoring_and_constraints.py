from app.models.order import Order, OrderPriority
from app.models.truck import Location, Truck
from app.services.scoring_service import ScoringService


def test_scoring_rejects_incompatible_type() -> None:
    scoring = ScoringService()
    truck = Truck(
        id="T-1",
        current_location=Location(lat=12.97, lng=77.59),
        capacity=50,
        availability=True,
        supported_delivery_types=["GENERAL"],
        current_load=10,
        max_working_hours=8,
    )
    order = Order(
        id="O-1",
        pickup_location=Location(lat=12.98, lng=77.60),
        delivery_location=Location(lat=12.99, lng=77.61),
        load_size=20,
        required_delivery_type="REFRIGERATED",
        priority=OrderPriority.HIGH,
        delivery_time_window="08:00-12:00",
    )
    assert not scoring.is_compatible(truck, order)


def test_exceeds_working_hours_constraint() -> None:
    scoring = ScoringService()
    truck = Truck(
        id="T-2",
        current_location=Location(lat=12.50, lng=77.00),
        capacity=50,
        availability=True,
        supported_delivery_types=["GENERAL"],
        current_load=10,
        max_working_hours=0.1,
    )
    order = Order(
        id="O-2",
        pickup_location=Location(lat=13.30, lng=78.10),
        delivery_location=Location(lat=13.35, lng=78.15),
        load_size=10,
        required_delivery_type="GENERAL",
        priority=OrderPriority.LOW,
        delivery_time_window="08:00-12:00",
    )
    assert scoring.exceeds_working_hours(truck, order)


def test_violates_time_window_constraint() -> None:
    scoring = ScoringService()
    truck = Truck(
        id="T-3",
        current_location=Location(lat=12.50, lng=77.00),
        capacity=50,
        availability=True,
        supported_delivery_types=["GENERAL"],
        current_load=10,
        max_working_hours=8,
    )
    order = Order(
        id="O-3",
        pickup_location=Location(lat=13.30, lng=78.10),
        delivery_location=Location(lat=13.35, lng=78.15),
        load_size=10,
        required_delivery_type="GENERAL",
        priority=OrderPriority.LOW,
        delivery_time_window="08:00-08:10",
    )
    violates, _, _ = scoring.violates_time_window(truck, order, 0.0)
    assert violates
