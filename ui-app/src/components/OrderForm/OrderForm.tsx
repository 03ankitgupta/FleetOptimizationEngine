import { FormEvent, useState } from "react";
import { Order } from "../../types/domain";

interface OrderFormProps {
  onSubmit: (order: Order) => Promise<void>;
  onClose: () => void;
}

const defaultOrder: Order = {
  id: "",
  pickup_location: { lat: 12.9716, lng: 77.5946 },
  delivery_location: { lat: 12.9816, lng: 77.6046 },
  load_size: 10,
  required_delivery_type: "GENERAL",
  priority: "MEDIUM",
  delivery_time_window: "08:00-12:00"
};

export function OrderForm({ onSubmit, onClose }: OrderFormProps) {
  const [order, setOrder] = useState<Order>(defaultOrder);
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
    return "Unable to save order. Please verify inputs and try again.";
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!order.id || order.load_size <= 0) {
      setError("Order id and positive load size are required.");
      return;
    }
    if (
      order.pickup_location.lat < -90 ||
      order.pickup_location.lat > 90 ||
      order.pickup_location.lng < -180 ||
      order.pickup_location.lng > 180 ||
      order.delivery_location.lat < -90 ||
      order.delivery_location.lat > 90 ||
      order.delivery_location.lng < -180 ||
      order.delivery_location.lng > 180
    ) {
      setError("Please enter valid latitude/longitude values.");
      return;
    }
    try {
      setError("");
      await onSubmit(order);
      setOrder(defaultOrder);
    } catch (submitError) {
      setError(parseSubmitError(submitError));
    }
  };

  return (
    <form className="grid grid-cols-1 gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Order ID</label>
        <input className="w-full rounded border p-2" placeholder="e.g. O-101" value={order.id} onChange={(e) => setOrder({ ...order, id: e.target.value })} />
        <p className="mt-1 text-xs text-slate-500">Unique identifier. Suggested format: O-###</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Load Size</label>
        <input className="w-full rounded border p-2" type="number" placeholder="e.g. 10" value={order.load_size} onChange={(e) => setOrder({ ...order, load_size: Number(e.target.value) })} />
        <p className="mt-1 text-xs text-slate-500">Must be a positive number (example: 5, 12, 25).</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Required Delivery Type</label>
        <input className="w-full rounded border p-2" placeholder="e.g. GENERAL or REFRIGERATED" value={order.required_delivery_type} onChange={(e) => setOrder({ ...order, required_delivery_type: e.target.value })} />
        <p className="mt-1 text-xs text-slate-500">Common values: GENERAL, REFRIGERATED, FRAGILE, BULK.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Pickup Latitude</label>
        <input className="w-full rounded border p-2" type="number" placeholder="e.g. 12.9716" value={order.pickup_location.lat} onChange={(e) => setOrder({ ...order, pickup_location: { ...order.pickup_location, lat: Number(e.target.value) } })} />
        <p className="mt-1 text-xs text-slate-500">Valid range: -90 to 90.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Pickup Longitude</label>
        <input className="w-full rounded border p-2" type="number" placeholder="e.g. 77.5946" value={order.pickup_location.lng} onChange={(e) => setOrder({ ...order, pickup_location: { ...order.pickup_location, lng: Number(e.target.value) } })} />
        <p className="mt-1 text-xs text-slate-500">Valid range: -180 to 180.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Delivery Latitude</label>
        <input className="w-full rounded border p-2" type="number" placeholder="e.g. 12.9816" value={order.delivery_location.lat} onChange={(e) => setOrder({ ...order, delivery_location: { ...order.delivery_location, lat: Number(e.target.value) } })} />
        <p className="mt-1 text-xs text-slate-500">Valid range: -90 to 90.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Delivery Longitude</label>
        <input className="w-full rounded border p-2" type="number" placeholder="e.g. 77.6046" value={order.delivery_location.lng} onChange={(e) => setOrder({ ...order, delivery_location: { ...order.delivery_location, lng: Number(e.target.value) } })} />
        <p className="mt-1 text-xs text-slate-500">Valid range: -180 to 180.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Priority</label>
        <select className="w-full rounded border p-2" value={order.priority} onChange={(e) => setOrder({ ...order, priority: e.target.value as Order["priority"] })}>
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
        </select>
        <p className="mt-1 text-xs text-slate-500">Use HIGH for urgent orders, LOW for flexible ones.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Delivery Time Window</label>
        <input className="w-full rounded border p-2" placeholder="e.g. 08:00-20:00" value={order.delivery_time_window} onChange={(e) => setOrder({ ...order, delivery_time_window: e.target.value })} />
        <p className="mt-1 text-xs text-slate-500">Use 24-hour format HH:MM-HH:MM</p>
      </div>
      {error && <p className="text-sm text-red-500 md:col-span-2">{error}</p>}
      <div className="flex gap-2 md:col-span-2">
        <button className="w-full rounded bg-primary px-3 py-2 font-medium text-white hover:bg-sky-700" type="submit">
          Save Order
        </button>
        <button className="w-full rounded bg-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-300" type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </form>
  );
}
