from pydantic import BaseModel, Field, field_validator


class Location(BaseModel):
    lat: float
    lng: float

    @field_validator("lat")
    @classmethod
    def validate_lat(cls, value: float) -> float:
        if value < -90 or value > 90:
            raise ValueError("Latitude must be between -90 and 90.")
        return value

    @field_validator("lng")
    @classmethod
    def validate_lng(cls, value: float) -> float:
        if value < -180 or value > 180:
            raise ValueError("Longitude must be between -180 and 180.")
        return value


class Truck(BaseModel):
    id: str = Field(min_length=1)
    current_location: Location
    capacity: float = Field(gt=0)
    availability: bool
    supported_delivery_types: list[str] = Field(min_length=1)
    current_load: float = Field(ge=0)
    max_working_hours: float = Field(gt=0)
