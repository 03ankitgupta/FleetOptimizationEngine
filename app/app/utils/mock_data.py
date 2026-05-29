import random

from app.models.order import Order, OrderPriority
from app.models.truck import Location, Truck

BANGALORE_CENTER = (12.9716, 77.5946)
DELIVERY_TYPES = ["GENERAL", "REFRIGERATED", "FRAGILE", "BULK"]


def _random_location(spread: float = 0.15) -> Location:
    lat = BANGALORE_CENTER[0] + random.uniform(-spread, spread)
    lng = BANGALORE_CENTER[1] + random.uniform(-spread, spread)
    return Location(lat=lat, lng=lng)


def generate_trucks(count: int = 20) -> list[Truck]:
    trucks: list[Truck] = []
    for idx in range(1, count + 1):
        capacity = random.randint(20, 80)
        current_load = random.randint(0, int(capacity * 0.6))
        supported = random.sample(DELIVERY_TYPES, k=random.randint(1, len(DELIVERY_TYPES)))
        trucks.append(
            Truck(
                id=f"T-{idx:02d}",
                current_location=_random_location(),
                capacity=capacity,
                availability=random.choice([True, True, True, False]),
                supported_delivery_types=supported,
                current_load=current_load,
                max_working_hours=random.uniform(10, 12),
            )
        )
    return trucks


def generate_orders(count: int = 40) -> list[Order]:
    orders: list[Order] = []
    priorities = [OrderPriority.LOW, OrderPriority.MEDIUM, OrderPriority.HIGH]
    broad_windows = ["08:00-20:00", "08:00-18:00", "10:00-20:00"]
    tighter_windows = ["08:00-12:00", "12:00-16:00", "16:00-20:00", "09:00-14:00"]
    for idx in range(1, count + 1):
        if random.random() < 0.7:
            window = random.choice(broad_windows)
        else:
            window = random.choice(tighter_windows)
        orders.append(
            Order(
                id=f"O-{idx:03d}",
                pickup_location=_random_location(0.18),
                delivery_location=_random_location(0.18),
                load_size=random.randint(5, 35),
                required_delivery_type=random.choice(DELIVERY_TYPES),
                priority=random.choice(priorities),
                delivery_time_window=window,
            )
        )
    return orders
