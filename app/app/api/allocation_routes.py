from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.api.dependencies import allocation_service, order_repository, truck_repository
from app.models.assignment import AllocationComparison, AllocationResult, Metrics
from app.models.settings import OptimizationSettings
from app.utils.mock_data import generate_orders, generate_trucks

router = APIRouter(tags=["allocation"])


class RegenerateRequest(BaseModel):
    truck_count: int = Field(default=20, gt=0)
    order_count: int = Field(default=40, gt=0)


@router.post("/api/allocate/greedy", response_model=AllocationResult)
def allocate_greedy() -> AllocationResult:
    return allocation_service.allocate_greedy(truck_repository.list(), order_repository.list())


@router.post("/api/allocate/hungarian", response_model=AllocationResult)
def allocate_hungarian() -> AllocationResult:
    return allocation_service.allocate_hungarian(truck_repository.list(), order_repository.list())


@router.post("/api/allocate/compare", response_model=AllocationComparison)
def compare_allocations() -> AllocationComparison:
    return allocation_service.compare_algorithms(truck_repository.list(), order_repository.list())


@router.get("/api/metrics", response_model=dict[str, Metrics])
def metrics() -> dict[str, Metrics]:
    return allocation_service.latest_metrics()


@router.get("/api/settings", response_model=OptimizationSettings)
def get_settings() -> OptimizationSettings:
    return allocation_service.get_settings()


@router.put("/api/settings", response_model=OptimizationSettings)
def update_settings(payload: OptimizationSettings) -> OptimizationSettings:
    return allocation_service.update_settings(payload)


@router.post("/api/mock-data/regenerate")
def regenerate_mock_data(payload: RegenerateRequest) -> dict[str, int]:
    trucks = generate_trucks(payload.truck_count)
    orders = generate_orders(payload.order_count)
    truck_repository.replace_all(trucks)
    order_repository.replace_all(orders)
    return {"trucks": len(trucks), "orders": len(orders)}
