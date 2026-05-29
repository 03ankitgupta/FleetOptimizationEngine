import { Location } from "../types/domain";

export function haversine_km(source: Location, destination: Location): number {
  const radius = 6371;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const sourceLat = toRad(source.lat);
  const sourceLng = toRad(source.lng);
  const destinationLat = toRad(destination.lat);
  const destinationLng = toRad(destination.lng);
  const deltaLat = destinationLat - sourceLat;
  const deltaLng = destinationLng - sourceLng;
  const halfChord =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(sourceLat) * Math.cos(destinationLat) * Math.sin(deltaLng / 2) ** 2;
  const angularDistance = 2 * Math.atan2(Math.sqrt(halfChord), Math.sqrt(1 - halfChord));
  return radius * angularDistance;
}
