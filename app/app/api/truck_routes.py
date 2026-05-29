from fastapi import APIRouter, HTTPException

from app.api.dependencies import truck_repository
from app.models.truck import Truck

router = APIRouter(prefix="/api/trucks", tags=["trucks"])


@router.get("", response_model=list[Truck])
def list_trucks() -> list[Truck]:
    return truck_repository.list()


@router.post("", response_model=Truck)
def create_truck(truck: Truck) -> Truck:
    try:
        return truck_repository.create(truck)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


@router.put("/{truck_id}", response_model=Truck)
def update_truck(truck_id: str, truck: Truck) -> Truck:
    try:
        return truck_repository.update(truck_id, truck)
    except ValueError as error:
        raise HTTPException(status_code=404 if "not found" in str(error).lower() else 400, detail=str(error)) from error


@router.delete("/{truck_id}")
def delete_truck(truck_id: str) -> dict[str, str]:
    try:
        truck_repository.delete(truck_id)
        return {"status": "deleted"}
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
