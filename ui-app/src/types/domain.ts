export type Priority = "LOW" | "MEDIUM" | "HIGH";

export interface Location {
  lat: number;
  lng: number;
}

export interface Truck {
  id: string;
  current_location: Location;
  capacity: number;
  availability: boolean;
  supported_delivery_types: string[];
  current_load: number;
  max_working_hours: number;
}

export interface Order {
  id: string;
  pickup_location: Location;
  delivery_location: Location;
  load_size: number;
  required_delivery_type: string;
  priority: Priority;
  delivery_time_window: string;
}

export interface Assignment {
  truck_id: string;
  order_id: string;
  score: number;
  estimated_distance: number;
  explanation: string;
}

export interface Metrics {
  total_travel_distance: number;
  average_assignment_score: number;
  utilization_percentage: number;
  unassigned_orders: number;
  execution_time_ms: number;
  fulfillment_rate: number;
}

export interface TruckRouteState {
  truck_id: string;
  current_location: Location;
  cumulative_working_time_hours: number;
  remaining_shift_time_hours: number;
  assigned_order_ids_in_sequence: string[];
}

export interface AllocationResult {
  algorithm: "greedy" | "hungarian" | string;
  assignments: Assignment[];
  unassigned_order_ids: string[];
  metrics: Metrics;
  truck_routes: TruckRouteState[];
}

export interface OrderDifference {
  order_id: string;
  greedy_status: string;
  hungarian_status: string;
  greedy_truck_id: string | null;
  hungarian_truck_id: string | null;
  greedy_score: number | null;
  hungarian_score: number | null;
  greedy_distance: number | null;
  hungarian_distance: number | null;
}

export interface CompareSummaryDeltas {
  extra_fulfilled_orders_hungarian_vs_greedy: number;
  reduced_deadhead_distance_km_hungarian_vs_greedy: number;
  utilization_delta_percentage_hungarian_vs_greedy: number;
  average_score_delta_hungarian_vs_greedy: number;
}

export interface AllocationComparison {
  greedy: AllocationResult;
  hungarian: AllocationResult;
  per_order_differences: OrderDifference[];
  summary_deltas: CompareSummaryDeltas;
  insights: string[];
}

export interface ScoreWeights {
  distance_weight: number;
  priority_weight: number;
  capacity_penalty_weight: number;
  underutilization_penalty_weight: number;
  imbalance_penalty_weight: number;
}

export interface HardConstraintToggles {
  enforce_availability: boolean;
  enforce_capacity: boolean;
  enforce_delivery_type: boolean;
  enforce_working_hours: boolean;
  enforce_time_window: boolean;
}

export interface OptimizationSettings {
  average_speed_kmph: number;
  service_duration_hours: number;
  score_weights: ScoreWeights;
  hard_constraints: HardConstraintToggles;
}
