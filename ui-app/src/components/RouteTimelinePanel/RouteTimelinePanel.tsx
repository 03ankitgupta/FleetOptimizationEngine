import { AllocationResult } from "../../types/domain";

interface RouteTimelinePanelProps {
  title: string;
  colorClass: string;
  result: AllocationResult | null;
  selectedTruckId: string | null;
  onSelectTruck: (truckId: string) => void;
  onHoverTruck?: (truckId: string | null) => void;
}

export function RouteTimelinePanel({ title, colorClass, result, selectedTruckId, onSelectTruck, onHoverTruck }: RouteTimelinePanelProps) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-md">
      <h3 className={`mb-3 text-base font-semibold ${colorClass}`}>{title}</h3>
      {!result ? (
        <p className="text-sm text-slate-500">Run the algorithm to view route sequence.</p>
      ) : (
        <div className="max-h-64 space-y-2 overflow-auto text-xs">
          {result.truck_routes.filter((route) => route.assigned_order_ids_in_sequence.length > 0).length === 0 && (
            <p className="text-slate-500">No assigned truck routes.</p>
          )}
          {result.truck_routes
            .filter((route) => route.assigned_order_ids_in_sequence.length > 0)
            .map((route) => (
              <button
                key={route.truck_id}
                type="button"
                onClick={() => onSelectTruck(route.truck_id)}
                onMouseEnter={() => onHoverTruck?.(route.truck_id)}
                onMouseLeave={() => onHoverTruck?.(null)}
                className={`w-full rounded border p-2 text-left ${
                  selectedTruckId === route.truck_id ? "border-sky-400 bg-sky-50" : "border-slate-200"
                }`}
              >
                <p className="font-semibold">{route.truck_id}</p>
                <p>{`Stops: ${route.assigned_order_ids_in_sequence.length}`}</p>
                <p>{`Worked: ${route.cumulative_working_time_hours}h`}</p>
                <p>{`Remaining shift: ${route.remaining_shift_time_hours}h`}</p>
                <p>{`Sequence: ${route.assigned_order_ids_in_sequence.join(" -> ")}`}</p>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
