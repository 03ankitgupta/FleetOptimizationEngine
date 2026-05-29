from dataclasses import dataclass, field

from app.models.truck import Truck


@dataclass
class ProjectedTruckState:
    truck: Truck
    next_available_at: float = 0.0
    worked_hours: float = 0.0
    assigned_order_ids_in_sequence: list[str] = field(default_factory=list)
