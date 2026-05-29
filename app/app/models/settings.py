from pydantic import BaseModel, Field


class ScoreWeights(BaseModel):
    distance_weight: float = Field(default=1.0, gt=0)
    priority_weight: float = Field(default=1.0, ge=0)
    capacity_penalty_weight: float = Field(default=10.0, ge=0)
    underutilization_penalty_weight: float = Field(default=8.0, ge=0)
    imbalance_penalty_weight: float = Field(default=4.0, ge=0)


class HardConstraintToggles(BaseModel):
    enforce_availability: bool = True
    enforce_capacity: bool = True
    enforce_delivery_type: bool = True
    enforce_working_hours: bool = True
    enforce_time_window: bool = True


class OptimizationSettings(BaseModel):
    average_speed_kmph: float = Field(default=30.0, gt=0)
    service_duration_hours: float = Field(default=0.25, ge=0)
    score_weights: ScoreWeights = Field(default_factory=ScoreWeights)
    hard_constraints: HardConstraintToggles = Field(default_factory=HardConstraintToggles)
