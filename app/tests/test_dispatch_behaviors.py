from app.algorithms.greedy import run_greedy
from app.algorithms.hungarian import run_iterative_hungarian
from app.models.order import Order, OrderPriority
from app.models.truck import Location, Truck
from app.services.allocation_service import AllocationService
from app.services.scoring_service import ScoringService


def test_iterative_hungarian_reuses_truck_across_rounds() -> None:
    scoring = ScoringService()
    trucks = [
        Truck(
            id="T-1",
            current_location=Location(lat=12.971, lng=77.594),
            capacity=100,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=0,
            max_working_hours=12,
        )
    ]
    orders = [
        Order(
            id="O-1",
            pickup_location=Location(lat=12.972, lng=77.595),
            delivery_location=Location(lat=12.980, lng=77.605),
            load_size=10,
            required_delivery_type="GENERAL",
            priority=OrderPriority.LOW,
            delivery_time_window="08:00-20:00",
        ),
        Order(
            id="O-2",
            pickup_location=Location(lat=12.973, lng=77.596),
            delivery_location=Location(lat=12.981, lng=77.606),
            load_size=20,
            required_delivery_type="GENERAL",
            priority=OrderPriority.MEDIUM,
            delivery_time_window="08:00-20:00",
        ),
    ]
    assignments, unassigned = run_iterative_hungarian(trucks, orders, scoring)
    assert len(assignments) == 2
    assert not unassigned
    assert all(item.truck_id == "T-1" for item in assignments)


def test_time_window_conflict_rejects_assignment() -> None:
    scoring = ScoringService()
    trucks = [
        Truck(
            id="T-1",
            current_location=Location(lat=12.500, lng=77.000),
            capacity=80,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=0,
            max_working_hours=12,
        )
    ]
    orders = [
        Order(
            id="O-1",
            pickup_location=Location(lat=13.300, lng=78.100),
            delivery_location=Location(lat=13.350, lng=78.150),
            load_size=10,
            required_delivery_type="GENERAL",
            priority=OrderPriority.LOW,
            delivery_time_window="08:00-08:10",
        )
    ]
    greedy_assignments, greedy_unassigned = run_greedy(trucks, orders, scoring)
    hungarian_assignments, hungarian_unassigned = run_iterative_hungarian(trucks, orders, scoring)
    assert not greedy_assignments and greedy_unassigned == ["O-1"]
    assert not hungarian_assignments and hungarian_unassigned == ["O-1"]


def test_truck_route_location_updates_after_assignment() -> None:
    service = AllocationService()
    trucks = [
        Truck(
            id="T-1",
            current_location=Location(lat=12.971, lng=77.594),
            capacity=60,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=0,
            max_working_hours=12,
        )
    ]
    orders = [
        Order(
            id="O-1",
            pickup_location=Location(lat=12.972, lng=77.595),
            delivery_location=Location(lat=12.999, lng=77.650),
            load_size=10,
            required_delivery_type="GENERAL",
            priority=OrderPriority.MEDIUM,
            delivery_time_window="08:00-20:00",
        )
    ]
    result = service.allocate_greedy(trucks, orders)
    route = next(item for item in result.truck_routes if item.truck_id == "T-1")
    assert route.current_location.lat == orders[0].delivery_location.lat
    assert route.current_location.lng == orders[0].delivery_location.lng
    assert route.assigned_order_ids_in_sequence == ["O-1"]


def test_capacity_exhaustion_after_multiple_orders() -> None:
    scoring = ScoringService()
    trucks = [
        Truck(
            id="T-1",
            current_location=Location(lat=12.971, lng=77.594),
            capacity=20,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=0,
            max_working_hours=12,
        )
    ]
    orders = [
        Order(
            id="O-1",
            pickup_location=Location(lat=12.972, lng=77.595),
            delivery_location=Location(lat=12.980, lng=77.605),
            load_size=15,
            required_delivery_type="GENERAL",
            priority=OrderPriority.LOW,
            delivery_time_window="08:00-20:00",
        ),
        Order(
            id="O-2",
            pickup_location=Location(lat=12.973, lng=77.596),
            delivery_location=Location(lat=12.981, lng=77.606),
            load_size=10,
            required_delivery_type="GENERAL",
            priority=OrderPriority.LOW,
            delivery_time_window="08:00-20:00",
        ),
    ]
    assignments, unassigned = run_greedy(trucks, orders, scoring)
    assert len(assignments) == 1
    assert unassigned == ["O-2"]


def test_greedy_and_iterative_hungarian_diverge() -> None:
    scoring = ScoringService()
    trucks = [
        Truck(
            id="T-1",
            current_location=Location(lat=12.971, lng=77.594),
            capacity=15,
            availability=True,
            supported_delivery_types=["GENERAL", "FRAGILE"],
            current_load=0,
            max_working_hours=12,
        ),
        Truck(
            id="T-2",
            current_location=Location(lat=12.985, lng=77.620),
            capacity=60,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=0,
            max_working_hours=12,
        ),
    ]
    orders = [
        Order(
            id="O-1",
            pickup_location=Location(lat=12.972, lng=77.595),
            delivery_location=Location(lat=12.976, lng=77.605),
            load_size=10,
            required_delivery_type="GENERAL",
            priority=OrderPriority.LOW,
            delivery_time_window="08:00-20:00",
        ),
        Order(
            id="O-2",
            pickup_location=Location(lat=12.973, lng=77.596),
            delivery_location=Location(lat=12.981, lng=77.606),
            load_size=10,
            required_delivery_type="FRAGILE",
            priority=OrderPriority.LOW,
            delivery_time_window="08:00-20:00",
        ),
    ]
    greedy_assignments, _ = run_greedy(trucks, orders, scoring)
    hungarian_assignments, _ = run_iterative_hungarian(trucks, orders, scoring)
    assert len(greedy_assignments) == 1
    assert len(hungarian_assignments) == 2


def test_metrics_and_explanations_regression() -> None:
    service = AllocationService()
    trucks = [
        Truck(
            id="T-1",
            current_location=Location(lat=12.971, lng=77.594),
            capacity=80,
            availability=True,
            supported_delivery_types=["GENERAL"],
            current_load=10,
            max_working_hours=12,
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
        )
    ]
    compare = service.compare_algorithms(trucks, orders)
    assert compare.greedy.metrics.fulfillment_rate >= 0
    assert compare.hungarian.metrics.fulfillment_rate >= 0
    assert compare.greedy.assignments[0].explanation
    assert compare.hungarian.assignments[0].explanation
