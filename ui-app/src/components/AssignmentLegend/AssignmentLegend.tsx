interface AssignmentLegendProps {
  showGreedy: boolean;
  showHungarian: boolean;
  canToggleGreedy: boolean;
  canToggleHungarian: boolean;
  onToggleGreedy: (value: boolean) => void;
  onToggleHungarian: (value: boolean) => void;
}

export function AssignmentLegend({
  showGreedy,
  showHungarian,
  canToggleGreedy,
  canToggleHungarian,
  onToggleGreedy,
  onToggleHungarian
}: AssignmentLegendProps) {
  const items = [
    { label: "Trucks", icon: "\u{1F69A}" },
    { label: "Unassigned Trucks", icon: "\u26A0\uFE0F\u{1F69A}" },
    { label: "Assigned Orders", icon: "\u{1F4E6}" },
    { label: "Unassigned Orders", icon: "\u26A0\uFE0F\u{1F4E6}" }
  ];

  const Toggle = ({
    checked,
    disabled,
    onChange,
    accent
  }: {
    checked: boolean;
    disabled: boolean;
    onChange: (value: boolean) => void;
    accent: string;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-10 overflow-hidden rounded-full transition-all duration-200 ease-in-out ${
        checked ? accent : "bg-slate-600"
      } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all duration-200 ease-in-out ${
          checked ? "left-5" : "left-0.5"
        }`}
      />
    </button>
  );

  return (
    <div className="border-t border-slate-700 pt-3">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-300">Legend</h3>
      <div className="space-y-2 text-xs text-slate-400">
        {items.map((item) => (
          <div className="flex items-center gap-2" key={item.label}>
            <span className="inline-block text-sm leading-none">{item.icon}</span>
            {item.label}
          </div>
        ))}
        <div className="mt-2 rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-xs">
          <p className="font-semibold text-slate-300">Route Guide</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="inline-block w-8 border-t-2 border-amber-400" />
            <span className="text-slate-400">Greedy routes</span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="inline-block w-8 border-t-2 border-emerald-400" />
            <span className="text-slate-400">Hungarian routes</span>
          </div>
        </div>
        <label className="mt-2 flex items-center justify-between text-sm">
          <span className="font-medium text-amber-400">Greedy Routes</span>
          <Toggle checked={showGreedy} disabled={!canToggleGreedy} onChange={onToggleGreedy} accent="bg-amber-500" />
        </label>
        <label className="flex items-center justify-between text-sm">
          <span className="font-medium text-emerald-400">Hungarian Routes</span>
          <Toggle checked={showHungarian} disabled={!canToggleHungarian} onChange={onToggleHungarian} accent="bg-emerald-600" />
        </label>
        {(!canToggleGreedy || !canToggleHungarian) && (
          <p className="text-[11px] text-slate-500">Run engines first to enable toggles.</p>
        )}
      </div>
    </div>
  );
}
