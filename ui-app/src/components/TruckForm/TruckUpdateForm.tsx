import { FormEvent, useMemo, useState } from "react";
import { Truck } from "../../types/domain";

interface TruckUpdateFormProps {
  trucks: Truck[];
  onSubmit: (truckId: string, truck: Truck) => Promise<void>;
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
  return "Unable to update truck. Please verify inputs and try again.";
};

export function TruckUpdateForm({ trucks, onSubmit, onClose }: TruckUpdateFormProps) {
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<Truck | null>(null);
  const [original, setOriginal] = useState<Truck | null>(null);
  const [typesInput, setTypesInput] = useState("");
  const [error, setError] = useState("");

  const truckIds = useMemo(() => trucks.map((item) => item.id), [trucks]);

  const handleSelectId = (value: string) => {
    setSelectedId(value);
    const truck = trucks.find((item) => item.id === value);
    if (!truck) {
      setDraft(null);
      setOriginal(null);
      setTypesInput("");
      return;
    }
    const copy = JSON.parse(JSON.stringify(truck)) as Truck;
    setDraft(copy);
    setOriginal(copy);
    setTypesInput(copy.supported_delivery_types.join(", "));
    setError("");
  };

  const hasChanges = draft && original && JSON.stringify(draft) !== JSON.stringify(original);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft || !original) {
      setError("Please select a valid Truck ID.");
      return;
    }
    if (!hasChanges) {
      setError("No change to update.");
      return;
    }
    if (
      draft.capacity <= 0 ||
      draft.current_location.lat < -90 ||
      draft.current_location.lat > 90 ||
      draft.current_location.lng < -180 ||
      draft.current_location.lng > 180
    ) {
      setError("Please enter valid values for capacity and location.");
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
        <label className="mb-1 block text-sm font-medium">Truck ID</label>
        <input
          className="w-full rounded border p-2 disabled:bg-slate-100"
          list="truck-id-options"
          placeholder="Select or type Truck ID"
          value={selectedId}
          disabled={Boolean(draft)}
          onChange={(event) => handleSelectId(event.target.value)}
        />
        <datalist id="truck-id-options">
          {truckIds.map((id) => (
            <option key={id} value={id} />
          ))}
        </datalist>
        <p className="mt-1 text-xs text-slate-500">Suggested format: T-##</p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Capacity</label>
        <input
          className="w-full rounded border p-2 disabled:bg-slate-100"
          type="number"
          disabled={!draft}
          value={draft?.capacity ?? ""}
          onChange={(event) => draft && setDraft({ ...draft, capacity: Number(event.target.value) })}
        />
        <p className="mt-1 text-xs text-slate-500">Positive number. Example: 40.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Current Latitude</label>
        <input
          className="w-full rounded border p-2 disabled:bg-slate-100"
          type="number"
          disabled={!draft}
          value={draft?.current_location.lat ?? ""}
          onChange={(event) =>
            draft &&
            setDraft({
              ...draft,
              current_location: { ...draft.current_location, lat: Number(event.target.value) }
            })
          }
        />
        <p className="mt-1 text-xs text-slate-500">Valid range: -90 to 90.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Current Longitude</label>
        <input
          className="w-full rounded border p-2 disabled:bg-slate-100"
          type="number"
          disabled={!draft}
          value={draft?.current_location.lng ?? ""}
          onChange={(event) =>
            draft &&
            setDraft({
              ...draft,
              current_location: { ...draft.current_location, lng: Number(event.target.value) }
            })
          }
        />
        <p className="mt-1 text-xs text-slate-500">Valid range: -180 to 180.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Availability</label>
        <select
          className="w-full rounded border p-2 disabled:bg-slate-100"
          disabled={!draft}
          value={draft ? String(draft.availability) : ""}
          onChange={(event) => draft && setDraft({ ...draft, availability: event.target.value === "true" })}
        >
          <option value="">Select</option>
          <option value="true">Available</option>
          <option value="false">Unavailable</option>
        </select>
        <p className="mt-1 text-xs text-slate-500">Set unavailable to block new assignments.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Supported Delivery Types</label>
        <input
          className="w-full rounded border p-2 disabled:bg-slate-100"
          disabled={!draft}
          value={typesInput}
          onChange={(event) => {
            setTypesInput(event.target.value);
            if (!draft) return;
            setDraft({
              ...draft,
              supported_delivery_types: event.target.value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean)
            });
          }}
        />
        <p className="mt-1 text-xs text-slate-500">Comma-separated: GENERAL, REFRIGERATED, FRAGILE, BULK.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Current Load</label>
        <input
          className="w-full rounded border p-2 disabled:bg-slate-100"
          type="number"
          disabled={!draft}
          value={draft?.current_load ?? ""}
          onChange={(event) => draft && setDraft({ ...draft, current_load: Number(event.target.value) })}
        />
        <p className="mt-1 text-xs text-slate-500">Current used capacity on truck.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Max Working Hours</label>
        <input
          className="w-full rounded border p-2 disabled:bg-slate-100"
          type="number"
          disabled={!draft}
          value={draft?.max_working_hours ?? ""}
          onChange={(event) => draft && setDraft({ ...draft, max_working_hours: Number(event.target.value) })}
        />
        <p className="mt-1 text-xs text-slate-500">Suggested demo range: 10 to 12 hours.</p>
      </div>

      {error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}
      <div className="flex gap-2 md:col-span-2">
        <button className="w-full rounded bg-sky-700 px-3 py-2 font-medium text-white hover:bg-sky-800 disabled:bg-slate-400" type="submit" disabled={!draft}>
          Update Truck
        </button>
        <button className="w-full rounded bg-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-300" type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </form>
  );
}
