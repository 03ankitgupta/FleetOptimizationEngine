from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import allocation_routes, order_routes, truck_routes
from app.api.dependencies import order_repository, truck_repository
from app.utils.mock_data import generate_orders, generate_trucks

app = FastAPI(title="Fleet Allocation Optimizer")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(truck_routes.router)
app.include_router(order_routes.router)
app.include_router(allocation_routes.router)


@app.on_event("startup")
def startup_event() -> None:
    if not truck_repository.list():
        truck_repository.replace_all(generate_trucks(10))
    if not order_repository.list():
        order_repository.replace_all(generate_orders(20))


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
