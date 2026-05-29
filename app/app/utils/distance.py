from math import atan2, cos, radians, sin, sqrt

from app.models.truck import Location


def haversine_km(source: Location, destination: Location) -> float:
    radius = 6371.0
    source_lat = radians(source.lat)
    source_lng = radians(source.lng)
    destination_lat = radians(destination.lat)
    destination_lng = radians(destination.lng)
    delta_lat = destination_lat - source_lat
    delta_lng = destination_lng - source_lng
    half_chord = sin(delta_lat / 2) ** 2 + cos(source_lat) * cos(destination_lat) * sin(delta_lng / 2) ** 2
    angular_distance = 2 * atan2(sqrt(half_chord), sqrt(1 - half_chord))
    return radius * angular_distance
