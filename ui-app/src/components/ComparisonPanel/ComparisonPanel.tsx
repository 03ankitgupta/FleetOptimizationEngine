import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AllocationComparison, AllocationResult } from "../../types/domain";

interface ComparisonPanelProps {
  greedy: AllocationResult | null;
  hungarian: AllocationResult | null;
  comparison: AllocationComparison | null;
}

export function ComparisonPanel({ greedy, hungarian, comparison }: ComparisonPanelProps) {
  if (!greedy || !hungarian) return null;

  const autoSummary = {
    extra_fulfilled_orders_hungarian_vs_greedy: hungarian.assignments.length - greedy.assignments.length,
    reduced_deadhead_distance_km_hungarian_vs_greedy: Number(
      (greedy.metrics.total_travel_distance - hungarian.metrics.total_travel_distance).toFixed(3)
    ),
    utilization_delta_percentage_hungarian_vs_greedy: Number(
      (hungarian.metrics.utilization_percentage - greedy.metrics.utilization_percentage).toFixed(3)
    ),
    average_score_delta_hungarian_vs_greedy: Number(
      (greedy.metrics.average_assignment_score - hungarian.metrics.average_assignment_score).toFixed(3)
    )
  };
  const autoInsights = [
    autoSummary.extra_fulfilled_orders_hungarian_vs_greedy >= 0
      ? `Hungarian fulfilled ${autoSummary.extra_fulfilled_orders_hungarian_vs_greedy} extra orders vs greedy.`
      : `Greedy fulfilled ${Math.abs(autoSummary.extra_fulfilled_orders_hungarian_vs_greedy)} extra orders vs hungarian.`,
    `Deadhead distance improvement (greedy - hungarian): ${autoSummary.reduced_deadhead_distance_km_hungarian_vs_greedy} km.`,
    `Utilization delta (hungarian - greedy): ${autoSummary.utilization_delta_percentage_hungarian_vs_greedy}%.`,
    `Average score delta (greedy - hungarian): ${autoSummary.average_score_delta_hungarian_vs_greedy}.`
  ];
  const summary = comparison?.summary_deltas ?? autoSummary;
  const insights = comparison?.insights ?? autoInsights;
  const orderDiffRows =
    comparison?.per_order_differences ??
    Array.from(new Set([...greedy.assignments.map((item) => item.order_id), ...hungarian.assignments.map((item) => item.order_id)])).map(
      (orderId) => {
        const greedyAssignment = greedy.assignments.find((item) => item.order_id === orderId);
        const hungarianAssignment = hungarian.assignments.find((item) => item.order_id === orderId);
        return {
          order_id: orderId,
          greedy_status: greedyAssignment ? "FULFILLED" : "UNASSIGNED",
          hungarian_status: hungarianAssignment ? "FULFILLED" : "UNASSIGNED",
          greedy_truck_id: greedyAssignment?.truck_id ?? null,
          hungarian_truck_id: hungarianAssignment?.truck_id ?? null
        };
      }
    );

  const data = [
    {
      metric: "Distance (km)",
      greedy: greedy.metrics.total_travel_distance,
      hungarian: hungarian.metrics.total_travel_distance
    },
    {
      metric: "Fulfillment (%)",
      greedy: greedy.metrics.fulfillment_rate,
      hungarian: hungarian.metrics.fulfillment_rate
    },
    {
      metric: "Utilization (%)",
      greedy: greedy.metrics.utilization_percentage,
      hungarian: hungarian.metrics.utilization_percentage
    },
    {
      metric: "Unassigned",
      greedy: greedy.metrics.unassigned_orders,
      hungarian: hungarian.metrics.unassigned_orders
    }
  ];

  const winnerCards = data.map((item) => {
    const lowerIsBetter = item.metric === "Distance (km)" || item.metric === "Unassigned";
    const isTie = item.greedy === item.hungarian;
    const winner = isTie ? "Tie" : lowerIsBetter ? (item.greedy < item.hungarian ? "Greedy" : "Hungarian") : item.greedy > item.hungarian ? "Greedy" : "Hungarian";
    return { ...item, winner };
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {winnerCards.map((item) => (
          <div key={item.metric} className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.metric}</p>
            <p className="mt-2 text-sm font-mono text-amber-600">Greedy: {item.greedy.toFixed(2)}</p>
            <p className="text-sm font-mono text-emerald-600">Hungarian: {item.hungarian.toFixed(2)}</p>
            <p className={`mt-2 text-xs font-semibold ${item.winner === "Tie" ? "text-slate-400" : item.winner === "Greedy" ? "text-amber-600" : "text-emerald-600"}`}>
              {item.winner === "Tie" ? "— Tie" : `🏆 ${item.winner}`}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
        <h3 className="mb-3 text-base font-semibold text-slate-800">Algorithm Comparison</h3>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="metric" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="greedy" fill="#F59E0B" name="Greedy">
                <LabelList dataKey="greedy" position="top" formatter={(value: number) => value.toFixed(2)} />
              </Bar>
              <Bar dataKey="hungarian" fill="#10B981" name="Hungarian">
                <LabelList dataKey="hungarian" position="top" formatter={(value: number) => value.toFixed(2)} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <h4 className="text-sm font-semibold text-slate-700">Compare Insights</h4>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">Extra fulfilled: {summary.extra_fulfilled_orders_hungarian_vs_greedy}</p>
          <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">Deadhead reduction: {summary.reduced_deadhead_distance_km_hungarian_vs_greedy} km</p>
          <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">Utilization delta: {summary.utilization_delta_percentage_hungarian_vs_greedy}%</p>
          <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">Average score delta: {summary.average_score_delta_hungarian_vs_greedy}</p>
        </div>
        <div className="mt-3 space-y-2">
          {insights.map((insight) => {
            const positive = insight.toLowerCase().includes("improvement") || insight.toLowerCase().includes("extra");
            return (
              <p key={insight} className={`border-l-2 pl-3 text-sm ${positive ? "border-emerald-400 text-slate-700" : "border-slate-300 text-slate-500"}`}>
                {insight}
              </p>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h4 className="text-sm font-semibold text-slate-700">Assignment Comparison</h4>
          <span className="text-xs text-slate-400">{orderDiffRows.length} Orders</span>
        </div>
        <div className="max-h-72 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2 text-left">Order</th>
                <th className="px-3 py-2 text-left">Greedy</th>
                <th className="px-3 py-2 text-left">Hungarian</th>
                <th className="px-3 py-2 text-left">Greedy Truck</th>
                <th className="px-3 py-2 text-left">Hungarian Truck</th>
              </tr>
            </thead>
            <tbody>
              {orderDiffRows.map((diff) => (
                <tr key={diff.order_id} className="border-t border-slate-100 transition-colors hover:bg-slate-50">
                  <td className="px-3 py-2 font-mono text-slate-700">{diff.order_id}</td>
                  <td className="px-3 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${diff.greedy_status === "FULFILLED" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                      {diff.greedy_status}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${diff.hungarian_status === "FULFILLED" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                      {diff.hungarian_status}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-slate-700">{diff.greedy_truck_id ?? "-"}</td>
                  <td className="px-3 py-2 font-mono text-slate-700">{diff.hungarian_truck_id ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
