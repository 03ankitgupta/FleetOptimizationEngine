from app.repositories.order_repository import OrderRepository
from app.repositories.truck_repository import TruckRepository
from app.services.allocation_service import AllocationService

truck_repository = TruckRepository()
order_repository = OrderRepository()
allocation_service = AllocationService()
