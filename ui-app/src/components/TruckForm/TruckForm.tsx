import { FormEvent, useState } from "react";
import { Truck } from "../../types/domain";

interface TruckFormProps {
  onSubmit: (truck: Truck) => Promise<void>;
  onClose: () => void;
}

const defaultTruck: Truck = {
  id: "",
  current_location: { lat: 12.9716, lng: 77.5946 },
  capacity: 40,
  availability: true,
  supported_delivery_types: ["GENERAL"],
  current_load: 0,
  max_working_hours: 8
};

export function TruckForm({ onSubmit, onClose }: TruckFormProps) {
  const [truck, setTruck] = useState<Truck>(defaultTruck);
  const [error, setError] = useState("");

  const parseSubmitError = (value: unknown) => {
    if (typeof value === "object" && value !== null && "response" in value) {
      const response = (value as { response?: { data?: { detail?: unknown } } }).response;
      const detail = response?.data?.detail;
      if (typeof detail === "string") {
        return detail;
      }
      if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0] as { msg?: string };
        if (first?.msg) {
          return first.msg;
        }
      }
    }
    if (value instanceof Error) {
      return value.message;
    }
    return "Unable to save truck. Please verify inputs and try again.";
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!truck.id || truck.capacity <= 0) {
      setError("Truck id and positive capacity are required.");
      return;
    }
    try {
      setError("");
      await onSubmit(truck);
      setTruck(defaultTruck);
    } catch (submitError) {
      setError(parseSubmitError(submitError));
    }
  };

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <div>
        <label className="mb-1 block text-sm font-medium">Truck ID</label>
        <input className="w-full rounded border p-2" placeholder="e.g. T-21" value={truck.id} onChange={(e) => setTruck({ ...truck, id: e.target.value })} />
        <p className="mt-1 text-xs text-slate-500">Unique identifier. Suggested format: T-##</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Capacity</label>
        <input className="w-full rounded border p-2" type="number" placeholder="e.g. 40" value={truck.capacity} onChange={(e) => setTruck({ ...truck, capacity: Number(e.target.value) })} />
        <p className="mt-1 text-xs text-slate-500">Total load truck can carry.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Current Latitude</label>
        <input className="w-full rounded border p-2" type="number" placeholder="e.g. 12.9716" value={truck.current_location.lat} onChange={(e) => setTruck({ ...truck, current_location: { ...truck.current_location, lat: Number(e.target.value) } })} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Current Longitude</label>
        <input className="w-full rounded border p-2" type="number" placeholder="e.g. 77.5946" value={truck.current_location.lng} onChange={(e) => setTruck({ ...truck, current_location: { ...truck.current_location, lng: Number(e.target.value) } })} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Supported Delivery Types</label>
        <input className="w-full rounded border p-2" placeholder="e.g. GENERAL, REFRIGERATED" value={truck.supported_delivery_types.join(",")} onChange={(e) => setTruck({ ...truck, supported_delivery_types: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
        <p className="mt-1 text-xs text-slate-500">Comma-separated values such as GENERAL, FRAGILE, BULK.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Max Working Hours</label>
        <input className="w-full rounded border p-2" type="number" placeholder="e.g. 10 to 12" value={truck.max_working_hours} onChange={(e) => setTruck({ ...truck, max_working_hours: Number(e.target.value) })} />
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex gap-2">
        <button className="w-full rounded bg-primary px-3 py-2 font-medium text-white hover:bg-sky-700" type="submit">
          Save Truck
        </button>
        <button className="w-full rounded bg-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-300" type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </form>
  );
}
