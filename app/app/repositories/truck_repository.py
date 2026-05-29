from __future__ import annotations

from app.models.truck import Truck


class TruckRepository:
    def __init__(self) -> None:
        self._trucks: list[Truck] = []

    def list(self) -> list[Truck]:
        return self._trucks.copy()

    def get(self, truck_id: str) -> Truck | None:
        return next((truck for truck in self._trucks if truck.id == truck_id), None)

    def create(self, truck: Truck) -> Truck:
        if self.get(truck.id):
            raise ValueError(f"Truck with id '{truck.id}' already exists.")
        self._trucks.append(truck)
        return truck

    def update(self, truck_id: str, updated: Truck) -> Truck:
        index = next((idx for idx, truck in enumerate(self._trucks) if truck.id == truck_id), -1)
        if index == -1:
            raise ValueError(f"Truck with id '{truck_id}' not found.")
        if updated.id != truck_id and self.get(updated.id):
            raise ValueError(f"Truck with id '{updated.id}' already exists.")
        self._trucks[index] = updated
        return updated

    def delete(self, truck_id: str) -> None:
        truck = self.get(truck_id)
        if not truck:
            raise ValueError(f"Truck with id '{truck_id}' not found.")
        self._trucks.remove(truck)

    def replace_all(self, trucks: list[Truck]) -> None:
        self._trucks = trucks.copy()
