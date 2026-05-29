from enum import Enum
import re

from pydantic import BaseModel, Field
from pydantic import field_validator

from app.models.truck import Location


class OrderPriority(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class Order(BaseModel):
    id: str = Field(min_length=1)
    pickup_location: Location
    delivery_location: Location
    load_size: float = Field(gt=0)
    required_delivery_type: str = Field(min_length=1)
    priority: OrderPriority
    delivery_time_window: str = Field(min_length=1)

    @field_validator("delivery_time_window")
    @classmethod
    def validate_time_window(cls, value: str) -> str:
        pattern = re.compile(r"^\d{2}:\d{2}\s*-\s*\d{2}:\d{2}$")
        if not pattern.match(value):
            raise ValueError("delivery_time_window must be in HH:MM-HH:MM format.")
        start_raw, end_raw = [item.strip() for item in value.split("-", maxsplit=1)]
        start_hour, start_minute = [int(item) for item in start_raw.split(":")]
        end_hour, end_minute = [int(item) for item in end_raw.split(":")]
        if not (0 <= start_hour <= 23 and 0 <= end_hour <= 23 and 0 <= start_minute <= 59 and 0 <= end_minute <= 59):
            raise ValueError("delivery_time_window contains invalid time values.")
        start_total = start_hour * 60 + start_minute
        end_total = end_hour * 60 + end_minute
        if end_total <= start_total:
            raise ValueError("delivery_time_window end must be after start.")
        return f"{start_hour:02d}:{start_minute:02d}-{end_hour:02d}:{end_minute:02d}"
