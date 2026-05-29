from fastapi.testclient import TestClient

from app.api.dependencies import order_repository, truck_repository
from app.main import app
from app.utils.mock_data import generate_orders, generate_trucks


def reset_data() -> None:
    truck_repository.replace_all(generate_trucks(20))
    order_repository.replace_all(generate_orders(40))


def test_client() -> TestClient:
    reset_data()
    return TestClient(app)
