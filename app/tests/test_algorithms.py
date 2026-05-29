from app.algorithms.greedy import run_greedy
from app.algorithms.hungarian import run_hungarian
from app.models.order import Order, OrderPriority
from app.models.truck import Location, Truck
from app.services.scoring_service import ScoringService


def _sample_data() -> tuple[list[Truck], list[Order]]:
    trucks = [
        Truck(
            id="T-1",
            current_location=Location(lat=12.971, lng=77.594),
            capacity=40,
            availability=True,
            supported_delivery_types=["GENERAL", "REFRIGERATED"],
            current_load=5,
            max_working_hours=8,
        ),
        Truck(
            id="T-2",
            current_location=Location(lat=12.975, lng=77.600),
            capacity=60,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=10,
            max_working_hours=8,
        ),
    ]
    orders = [
        Order(
            id="O-1",
            pickup_location=Location(lat=12.972, lng=77.595),
            delivery_location=Location(lat=12.980, lng=77.605),
            load_size=10,
            required_delivery_type="GENERAL",
            priority=OrderPriority.MEDIUM,
            delivery_time_window="08:00-12:00",
        ),
        Order(
            id="O-2",
            pickup_location=Location(lat=12.973, lng=77.596),
            delivery_location=Location(lat=12.981, lng=77.606),
            load_size=20,
            required_delivery_type="REFRIGERATED",
            priority=OrderPriority.HIGH,
            delivery_time_window="12:00-16:00",
        ),
    ]
    return trucks, orders


def test_greedy_assigns_with_explanation() -> None:
    trucks, orders = _sample_data()
    scoring = ScoringService()
    assignments, unassigned = run_greedy(trucks, orders, scoring)
    assert len(assignments) >= 1
    assert assignments[0].explanation
    assert isinstance(unassigned, list)


def test_hungarian_returns_valid_assignments() -> None:
    trucks, orders = _sample_data()
    scoring = ScoringService()
    assignments, unassigned = run_hungarian(trucks, orders, scoring)
    assert len(assignments) >= 1
    assigned_ids = {assignment.order_id for assignment in assignments}
    assert assigned_ids.isdisjoint(set(unassigned))


def test_hungarian_supports_multiple_orders_per_truck() -> None:
    scoring = ScoringService()
    trucks = [
        Truck(
            id="T-1",
            current_location=Location(lat=12.971, lng=77.594),
            capacity=100,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=0,
            max_working_hours=8,
        )
    ]
    orders = [
        Order(
            id="O-1",
            pickup_location=Location(lat=12.972, lng=77.595),
            delivery_location=Location(lat=12.980, lng=77.605),
            load_size=10,
            required_delivery_type="GENERAL",
            priority=OrderPriority.MEDIUM,
            delivery_time_window="08:00-20:00",
        ),
        Order(
            id="O-2",
            pickup_location=Location(lat=12.973, lng=77.596),
            delivery_location=Location(lat=12.981, lng=77.606),
            load_size=20,
            required_delivery_type="GENERAL",
            priority=OrderPriority.HIGH,
            delivery_time_window="08:00-20:00",
        ),
    ]
    assignments, unassigned = run_hungarian(trucks, orders, scoring)
    assert len(assignments) == 2
    assert not unassigned
