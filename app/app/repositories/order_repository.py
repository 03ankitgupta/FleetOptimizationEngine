from __future__ import annotations

from app.models.order import Order


class OrderRepository:
    def __init__(self) -> None:
        self._orders: list[Order] = []

    def list(self) -> list[Order]:
        return self._orders.copy()

    def get(self, order_id: str) -> Order | None:
        return next((order for order in self._orders if order.id == order_id), None)

    def create(self, order: Order) -> Order:
        if self.get(order.id):
            raise ValueError(f"Order with id '{order.id}' already exists.")
        self._orders.append(order)
        return order

    def update(self, order_id: str, updated: Order) -> Order:
        index = next((idx for idx, order in enumerate(self._orders) if order.id == order_id), -1)
        if index == -1:
            raise ValueError(f"Order with id '{order_id}' not found.")
        if updated.id != order_id and self.get(updated.id):
            raise ValueError(f"Order with id '{updated.id}' already exists.")
        self._orders[index] = updated
        return updated

    def delete(self, order_id: str) -> None:
        order = self.get(order_id)
        if not order:
            raise ValueError(f"Order with id '{order_id}' not found.")
        self._orders.remove(order)

    def replace_all(self, orders: list[Order]) -> None:
        self._orders = orders.copy()
