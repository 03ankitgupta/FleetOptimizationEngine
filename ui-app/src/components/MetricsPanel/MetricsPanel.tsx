import { Metrics } from "../../types/domain";

interface MetricsPanelProps {
  title: string;
  metrics?: Metrics;
  unassignedTrucks?: number;
  tone: "greedy" | "hungarian";
}

export function MetricsPanel({ title, metrics, unassignedTrucks, tone }: MetricsPanelProps) {
  const toneStyles =
    tone === "greedy"
      ? { dot: "bg-amber-500", fill: "bg-amber-500", accent: "text-amber-600" }
      : { dot: "bg-emerald-500", fill: "bg-emerald-500", accent: "text-emerald-600" };

  if (!metrics) {
    return (
      <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-800">{title}</h3>
          <span className={`h-2.5 w-2.5 rounded-full ${toneStyles.dot}`} />
        </div>
        <p className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm text-slate-500">Run an algorithm to see metrics.</p>
      </div>
    );
  }

  const formatPercent = (value: number) => `${value.toFixed(2)}%`;

  return (
    <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-800">{title}</h3>
        <span className={`h-2.5 w-2.5 rounded-full ${toneStyles.dot}`} />
      </div>
      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">Total Distance</span>
          <span className="font-mono text-slate-900">{metrics.total_travel_distance.toFixed(2)} km</span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">Fulfillment</span>
            <span className="font-mono text-slate-900">{formatPercent(metrics.fulfillment_rate)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100">
            <div className={`h-1.5 rounded-full ${toneStyles.fill}`} style={{ width: `${Math.max(0, Math.min(100, metrics.fulfillment_rate))}%` }} />
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">Utilization</span>
            <span className="font-mono text-slate-900">{formatPercent(metrics.utilization_percentage)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100">
            <div className={`h-1.5 rounded-full ${toneStyles.fill}`} style={{ width: `${Math.max(0, Math.min(100, metrics.utilization_percentage))}%` }} />
          </div>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Execution</span>
          <span className="font-mono text-slate-900">{metrics.execution_time_ms.toFixed(3)} ms</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Unassigned Orders</span>
          {metrics.unassigned_orders > 0 ? (
            <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">{metrics.unassigned_orders}</span>
          ) : (
            <span className="text-xs font-semibold text-emerald-600">✓ 0</span>
          )}
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Unassigned Trucks</span>
          <span className={`font-mono ${toneStyles.accent}`}>{unassignedTrucks ?? 0}</span>
        </div>
      </div>
    </div>
  );
}
