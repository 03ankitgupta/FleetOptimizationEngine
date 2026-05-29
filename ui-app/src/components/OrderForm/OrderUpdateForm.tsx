import { FormEvent, useMemo, useState } from "react";
import { Order } from "../../types/domain";

interface OrderUpdateFormProps {
  orders: Order[];
  onSubmit: (orderId: string, order: Order) => Promise<void>;
  onClose: () => void;
}

const parseSubmitError = (value: unknown) => {
  if (typeof value === "object" && value !== null && "response" in value) {
    const response = (value as { response?: { data?: { detail?: unknown } } }).response;
    const detail = response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { msg?: string };
      if (first?.msg) return first.msg;
    }
  }
  if (value instanceof Error) return value.message;
  return "Unable to update order. Please verify inputs and try again.";
};

export function OrderUpdateForm({ orders, onSubmit, onClose }: OrderUpdateFormProps) {
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<Order | null>(null);
  const [original, setOriginal] = useState<Order | null>(null);
  const [error, setError] = useState("");

  const orderIds = useMemo(() => orders.map((item) => item.id), [orders]);

  const handleSelectId = (value: string) => {
    setSelectedId(value);
    const order = orders.find((item) => item.id === value);
    if (!order) {
      setDraft(null);
      setOriginal(null);
      return;
    }
    const copy = JSON.parse(JSON.stringify(order)) as Order;
    setDraft(copy);
    setOriginal(copy);
    setError("");
  };

  const hasChanges = draft && original && JSON.stringify(draft) !== JSON.stringify(original);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft || !original) {
      setError("Please select a valid Order ID.");
      return;
    }
    if (!hasChanges) {
      setError("No change to update.");
      return;
    }
    if (
      draft.load_size <= 0 ||
      draft.pickup_location.lat < -90 ||
      draft.pickup_location.lat > 90 ||
      draft.pickup_location.lng < -180 ||
      draft.pickup_location.lng > 180 ||
      draft.delivery_location.lat < -90 ||
      draft.delivery_location.lat > 90 ||
      draft.delivery_location.lng < -180 ||
      draft.delivery_location.lng > 180
    ) {
      setError("Please enter valid load and latitude/longitude values.");
      return;
    }
    try {
      setError("");
      await onSubmit(original.id, draft);
    } catch (submitError) {
      setError(parseSubmitError(submitError));
    }
  };

  return (
    <form className="grid grid-cols-1 gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Order ID</label>
        <input
          className="w-full rounded border p-2 disabled:bg-slate-100"
          list="order-id-options"
          placeholder="Select or type Order ID"
          value={selectedId}
          disabled={Boolean(draft)}
          onChange={(event) => handleSelectId(event.target.value)}
        />
        <datalist id="order-id-options">
          {orderIds.map((id) => (
            <option key={id} value={id} />
          ))}
        </datalist>
        <p className="mt-1 text-xs text-slate-500">Suggested format: O-###</p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Load Size</label>
        <input className="w-full rounded border p-2 disabled:bg-slate-100" type="number" disabled={!draft} value={draft?.load_size ?? ""} onChange={(event) => draft && setDraft({ ...draft, load_size: Number(event.target.value) })} />
        <p className="mt-1 text-xs text-slate-500">Must be a positive number (example: 5, 12, 25).</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Required Delivery Type</label>
        <input className="w-full rounded border p-2 disabled:bg-slate-100" disabled={!draft} value={draft?.required_delivery_type ?? ""} onChange={(event) => draft && setDraft({ ...draft, required_delivery_type: event.target.value })} />
        <p className="mt-1 text-xs text-slate-500">Common values: GENERAL, REFRIGERATED, FRAGILE, BULK.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Pickup Latitude</label>
        <input className="w-full rounded border p-2 disabled:bg-slate-100" type="number" disabled={!draft} value={draft?.pickup_location.lat ?? ""} onChange={(event) => draft && setDraft({ ...draft, pickup_location: { ...draft.pickup_location, lat: Number(event.target.value) } })} />
        <p className="mt-1 text-xs text-slate-500">Valid range: -90 to 90.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Pickup Longitude</label>
        <input className="w-full rounded border p-2 disabled:bg-slate-100" type="number" disabled={!draft} value={draft?.pickup_location.lng ?? ""} onChange={(event) => draft && setDraft({ ...draft, pickup_location: { ...draft.pickup_location, lng: Number(event.target.value) } })} />
        <p className="mt-1 text-xs text-slate-500">Valid range: -180 to 180.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Delivery Latitude</label>
        <input className="w-full rounded border p-2 disabled:bg-slate-100" type="number" disabled={!draft} value={draft?.delivery_location.lat ?? ""} onChange={(event) => draft && setDraft({ ...draft, delivery_location: { ...draft.delivery_location, lat: Number(event.target.value) } })} />
        <p className="mt-1 text-xs text-slate-500">Valid range: -90 to 90.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Delivery Longitude</label>
        <input className="w-full rounded border p-2 disabled:bg-slate-100" type="number" disabled={!draft} value={draft?.delivery_location.lng ?? ""} onChange={(event) => draft && setDraft({ ...draft, delivery_location: { ...draft.delivery_location, lng: Number(event.target.value) } })} />
        <p className="mt-1 text-xs text-slate-500">Valid range: -180 to 180.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Priority</label>
        <select className="w-full rounded border p-2 disabled:bg-slate-100" disabled={!draft} value={draft?.priority ?? ""} onChange={(event) => draft && setDraft({ ...draft, priority: event.target.value as Order["priority"] })}>
          <option value="">Select</option>
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
        </select>
        <p className="mt-1 text-xs text-slate-500">Use HIGH for urgent orders, LOW for flexible ones.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Delivery Time Window</label>
        <input className="w-full rounded border p-2 disabled:bg-slate-100" disabled={!draft} value={draft?.delivery_time_window ?? ""} onChange={(event) => draft && setDraft({ ...draft, delivery_time_window: event.target.value })} />
        <p className="mt-1 text-xs text-slate-500">Use 24-hour format HH:MM-HH:MM</p>
      </div>

      {error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}
      <div className="flex gap-2 md:col-span-2">
        <button className="w-full rounded bg-sky-700 px-3 py-2 font-medium text-white hover:bg-sky-800 disabled:bg-slate-400" type="submit" disabled={!draft}>
          Update Order
        </button>
        <button className="w-full rounded bg-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-300" type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </form>
  );
}
