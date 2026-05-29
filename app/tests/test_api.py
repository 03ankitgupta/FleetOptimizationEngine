from fastapi.testclient import TestClient

from app.api.dependencies import order_repository, truck_repository
from app.main import app
from app.models.order import Order, OrderPriority
from app.models.truck import Location, Truck


def _reset_small_data() -> None:
    truck_repository.replace_all(
        [
            Truck(
                id="T-100",
                current_location=Location(lat=12.9716, lng=77.5946),
                capacity=50,
                availability=True,
                supported_delivery_types=["GENERAL"],
                current_load=0,
                max_working_hours=8,
            )
        ]
    )
    order_repository.replace_all(
        [
            Order(
                id="O-100",
                pickup_location=Location(lat=12.972, lng=77.595),
                delivery_location=Location(lat=12.980, lng=77.610),
                load_size=10,
                required_delivery_type="GENERAL",
                priority=OrderPriority.MEDIUM,
                delivery_time_window="08:00-12:00",
            )
        ]
    )


def test_truck_crud_and_validation() -> None:
    client = TestClient(app)
    _reset_small_data()

    create_response = client.post(
        "/api/trucks",
        json={
            "id": "T-101",
            "current_location": {"lat": 12.97, "lng": 77.59},
            "capacity": 35,
            "availability": True,
            "supported_delivery_types": ["GENERAL"],
            "current_load": 5,
            "max_working_hours": 8,
        },
    )
    assert create_response.status_code == 200

    invalid_response = client.post(
        "/api/trucks",
        json={
            "id": "T-102",
            "current_location": {"lat": 12.97, "lng": 77.59},
            "capacity": -1,
            "availability": True,
            "supported_delivery_types": ["GENERAL"],
            "current_load": 0,
            "max_working_hours": 8,
        },
    )
    assert invalid_response.status_code == 422


def test_allocation_endpoints() -> None:
    client = TestClient(app)
    _reset_small_data()
    greedy = client.post("/api/allocate/greedy")
    hungarian = client.post("/api/allocate/hungarian")
    assert greedy.status_code == 200
    assert hungarian.status_code == 200
    assert "metrics" in greedy.json()
    metrics = client.get("/api/metrics")
    assert metrics.status_code == 200
    compare = client.post("/api/allocate/compare")
    assert compare.status_code == 200
    payload = compare.json()
    assert "greedy" in payload
    assert "hungarian" in payload
    assert "per_order_differences" in payload
    assert "summary_deltas" in payload
    assert "insights" in payload


def test_order_time_window_validation() -> None:
    client = TestClient(app)
    response = client.post(
        "/api/orders",
        json={
            "id": "O-invalid-window",
            "pickup_location": {"lat": 12.97, "lng": 77.59},
            "delivery_location": {"lat": 12.98, "lng": 77.60},
            "load_size": 10,
            "required_delivery_type": "GENERAL",
            "priority": "LOW",
            "delivery_time_window": "8am-12pm",
        },
    )
    assert response.status_code == 422
