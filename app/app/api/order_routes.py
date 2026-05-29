from fastapi import APIRouter, HTTPException

from app.api.dependencies import order_repository
from app.models.order import Order

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.get("", response_model=list[Order])
def list_orders() -> list[Order]:
    return order_repository.list()


@router.post("", response_model=Order)
def create_order(order: Order) -> Order:
    try:
        return order_repository.create(order)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


@router.put("/{order_id}", response_model=Order)
def update_order(order_id: str, order: Order) -> Order:
    try:
        return order_repository.update(order_id, order)
    except ValueError as error:
        raise HTTPException(status_code=404 if "not found" in str(error).lower() else 400, detail=str(error)) from error


@router.delete("/{order_id}")
def delete_order(order_id: str) -> dict[str, str]:
    try:
        order_repository.delete(order_id)
        return {"status": "deleted"}
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
