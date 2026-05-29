import { FormEvent, useMemo, useState } from "react";
import { Truck } from "../../types/domain";

interface TruckDeleteFormProps {
  trucks: Truck[];
  onDelete: (truckIds: string[]) => Promise<void>;
  onClose: () => void;
}

export function TruckDeleteForm({ trucks, onDelete, onClose }: TruckDeleteFormProps) {
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const filteredTrucks = useMemo(
    () => trucks.filter((truck) => truck.id.toLowerCase().includes(query.trim().toLowerCase())),
    [trucks, query]
  );

  const selectedList = useMemo(() => trucks.filter((truck) => selectedIds.has(truck.id)).map((truck) => truck.id), [selectedIds, trucks]);

  const toggleSelection = (truckId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(truckId)) next.delete(truckId);
      else next.add(truckId);
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedIds.size) {
      setError("Select at least one truck to delete.");
      return;
    }
    setError("");
    setConfirmingDelete(true);
  };

  const handleConfirmDelete = async () => {
    await onDelete(Array.from(selectedIds));
    setConfirmingDelete(false);
  };

  return (
    <form className="relative space-y-3" onSubmit={handleSubmit}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{`Selected (${selectedIds.size}): ${selectedList.length ? selectedList.join(", ") : "None"}`}</p>
        <input
          className="w-56 rounded border p-2 text-sm"
          placeholder="Search truck ID..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="h-72 overflow-auto rounded border border-slate-200">
        {filteredTrucks.length === 0 ? (
          <p className="p-3 text-sm text-slate-500">No trucks match this search.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredTrucks.map((truck) => (
              <li key={truck.id} className="flex items-center justify-between gap-2 p-3">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={selectedIds.has(truck.id)} onChange={() => toggleSelection(truck.id)} />
                  <span className="font-medium">{truck.id}</span>
                </label>
                <span className="text-xs text-slate-500">{`${truck.supported_delivery_types.join(", ")} | cap ${truck.current_load.toFixed(1)}/${truck.capacity.toFixed(1)}`}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="w-full rounded bg-red-600 px-3 py-2 font-medium text-white hover:bg-red-700">
          Delete Selected Trucks
        </button>
        <button type="button" onClick={onClose} className="w-full rounded bg-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-300">
          Close
        </button>
      </div>

      {confirmingDelete && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-slate-900/55 p-4">
          <div className="w-full rounded-xl bg-white p-4 shadow-xl">
            <p className="text-base font-semibold">Confirm Truck Deletion</p>
            <p className="mt-2 text-sm text-slate-600">{`Delete ${selectedIds.size} truck(s)?`}</p>
            <p className="mt-1 text-xs text-slate-500">{selectedList.join(", ")}</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className="w-full rounded bg-red-600 px-3 py-2 font-medium text-white hover:bg-red-700" onClick={handleConfirmDelete}>
                Confirm Delete
              </button>
              <button type="button" className="w-full rounded bg-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-300" onClick={() => setConfirmingDelete(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
