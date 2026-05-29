import { useEffect, useMemo, useState } from "react";
import { AssignmentLegend } from "../components/AssignmentLegend/AssignmentLegend";
import { ComparisonPanel } from "../components/ComparisonPanel/ComparisonPanel";
import { MapView } from "../components/MapView/MapView";
import { MetricsPanel } from "../components/MetricsPanel/MetricsPanel";
import { Modal } from "../components/common/Modal";
import { OrderDeleteForm } from "../components/OrderForm/OrderDeleteForm";
import { OrderForm } from "../components/OrderForm/OrderForm";
import { OrderUpdateForm } from "../components/OrderForm/OrderUpdateForm";
import { TruckDeleteForm } from "../components/TruckForm/TruckDeleteForm";
import { TruckForm } from "../components/TruckForm/TruckForm";
import { TruckUpdateForm } from "../components/TruckForm/TruckUpdateForm";
import { fleetApi } from "../services/api";
import { AllocationComparison, AllocationResult, OptimizationSettings, Order, Truck } from "../types/domain";

const defaultSettings: OptimizationSettings = {
  average_speed_kmph: 30,
  service_duration_hours: 0.25,
  score_weights: {
    distance_weight: 1,
    priority_weight: 1,
    capacity_penalty_weight: 10,
    underutilization_penalty_weight: 8,
    imbalance_penalty_weight: 4
  },
  hard_constraints: {
    enforce_availability: true,
    enforce_capacity: true,
    enforce_delivery_type: true,
    enforce_working_hours: true,
    enforce_time_window: true
  }
};

type GroupKey = "trucks" | "orders" | "engines" | "mock";
type EngineKey = "greedy" | "hungarian" | "compare" | null;

export function Dashboard() {
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [greedyResult, setGreedyResult] = useState<AllocationResult | null>(null);
  const [hungarianResult, setHungarianResult] = useState<AllocationResult | null>(null);
  const [comparisonResult, setComparisonResult] = useState<AllocationComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [runningEngine, setRunningEngine] = useState<EngineKey>(null);

  const [showTruckForm, setShowTruckForm] = useState(false);
  const [showTruckUpdateForm, setShowTruckUpdateForm] = useState(false);
  const [showTruckDeleteForm, setShowTruckDeleteForm] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showOrderUpdateForm, setShowOrderUpdateForm] = useState(false);
  const [showOrderDeleteForm, setShowOrderDeleteForm] = useState(false);
  const [showSettingsForm, setShowSettingsForm] = useState(false);
  const [showRegenerateForm, setShowRegenerateForm] = useState(false);

  const [showGreedyRoutes, setShowGreedyRoutes] = useState(true);
  const [showHungarianRoutes, setShowHungarianRoutes] = useState(true);
  const [regenerateCounts, setRegenerateCounts] = useState({ truck_count: "10", order_count: "20" });
  const [regenerateError, setRegenerateError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [runToast, setRunToast] = useState("");
  const [settings, setSettings] = useState<OptimizationSettings>(defaultSettings);
  const [settingsError, setSettingsError] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<GroupKey, boolean>>({
    trucks: false,
    orders: false,
    engines: true,
    mock: false
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [statsDrawerOpen, setStatsDrawerOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState<GroupKey>("engines");

  useEffect(() => {
    if (!actionMessage) return;
    const timeoutId = window.setTimeout(() => setActionMessage(""), 4500);
    return () => window.clearTimeout(timeoutId);
  }, [actionMessage]);

  useEffect(() => {
    if (!runToast) return;
    const timeoutId = window.setTimeout(() => setRunToast(""), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [runToast]);

  const loadData = async () => {
    const [truckList, orderList, currentSettings] = await Promise.all([fleetApi.listTrucks(), fleetApi.listOrders(), fleetApi.getSettings()]);
    setTrucks(truckList);
    setOrders(orderList);
    setSettings(currentSettings);
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetComputedResults = () => {
    setGreedyResult(null);
    setHungarianResult(null);
    setComparisonResult(null);
    setShowGreedyRoutes(false);
    setShowHungarianRoutes(false);
  };

  const runGreedy = async () => {
    setLoading(true);
    setRunningEngine("greedy");
    try {
      const result = await fleetApi.runGreedy();
      setGreedyResult(result);
      setShowGreedyRoutes(true);
      setRunToast(`✓ Greedy algorithm completed in ${result.metrics.execution_time_ms.toFixed(3)}ms`);
    } finally {
      setLoading(false);
      setRunningEngine(null);
    }
  };

  const runHungarian = async () => {
    setLoading(true);
    setRunningEngine("hungarian");
    try {
      const result = await fleetApi.runHungarian();
      setHungarianResult(result);
      setShowHungarianRoutes(true);
      setRunToast(`✓ Hungarian algorithm completed in ${result.metrics.execution_time_ms.toFixed(3)}ms`);
    } finally {
      setLoading(false);
      setRunningEngine(null);
    }
  };

  const runCompare = async () => {
    setLoading(true);
    setRunningEngine("compare");
    try {
      const result = await fleetApi.runCompare();
      setComparisonResult(result);
      setGreedyResult(result.greedy);
      setHungarianResult(result.hungarian);
      setShowGreedyRoutes(true);
      setShowHungarianRoutes(true);
      setRunToast(
        `✓ Compare completed (Greedy ${result.greedy.metrics.execution_time_ms.toFixed(3)}ms, Hungarian ${result.hungarian.metrics.execution_time_ms.toFixed(3)}ms)`
      );
    } finally {
      setLoading(false);
      setRunningEngine(null);
    }
  };

  const regenerate = async () => {
    const truckCount = Number(regenerateCounts.truck_count);
    const orderCount = Number(regenerateCounts.order_count);
    if (!regenerateCounts.truck_count || !regenerateCounts.order_count) {
      setRegenerateError("Both fields are required.");
      return;
    }
    if (!Number.isFinite(truckCount) || !Number.isFinite(orderCount) || truckCount <= 0 || orderCount <= 0) {
      setRegenerateError("Please enter valid positive values.");
      return;
    }
    setRegenerateError("");
    setLoading(true);
    try {
      await fleetApi.regenerateMockData({ truck_count: truckCount, order_count: orderCount });
      await loadData();
      resetComputedResults();
      setShowRegenerateForm(false);
      setActionMessage("Mock data regenerated. Please run an engine.");
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    if (settings.average_speed_kmph <= 0 || settings.service_duration_hours < 0) {
      setSettingsError("Average speed must be > 0 and service duration must be >= 0.");
      return;
    }
    setSettingsError("");
    setLoading(true);
    try {
      const saved = await fleetApi.saveSettings(settings);
      setSettings(saved);
      resetComputedResults();
      setShowSettingsForm(false);
      setActionMessage("Planning assumptions saved. Please re-run engines.");
    } finally {
      setLoading(false);
    }
  };

  const hasAnyResult = Boolean(greedyResult || hungarianResult);
  const fleetChip = useMemo(() => ({ trucks: trucks.length, orders: orders.length }), [trucks.length, orders.length]);

  const engineStatus = {
    greedy: greedyResult ? "done" : "idle",
    hungarian: hungarianResult ? "done" : "idle",
    compare: comparisonResult ? "done" : "idle"
  };

  const statusDot = (key: EngineKey) => {
    if (runningEngine === key) return <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-slate-300 border-t-white" />;
    if (key && engineStatus[key] === "done") return <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />;
    return <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />;
  };

  const toggleGroup = (group: GroupKey) => {
    setExpandedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
    setActiveGroup(group);
  };

  const engineButtonsDisabled = loading;

  const Sidebar = (
    <aside className="flex h-full min-h-0 w-64 flex-col overflow-y-auto bg-slate-900 p-4 text-slate-200">
      <div className="space-y-3">
        {[
          { key: "trucks" as GroupKey, title: "🚚 Trucks" },
          { key: "orders" as GroupKey, title: "📦 Orders" },
          { key: "engines" as GroupKey, title: "⚙️ Engines" },
          { key: "mock" as GroupKey, title: "🗂 Mock Data" }
        ].map((group) => (
          <div key={group.key} className={`rounded-lg border border-slate-800 transition-all duration-200 ${activeGroup === group.key ? "border-l-2 border-l-blue-500" : ""}`}>
            <button
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold uppercase tracking-widest text-slate-200 transition-all duration-200 hover:bg-slate-800"
              onClick={() => toggleGroup(group.key)}
              type="button"
            >
              <span>{group.title}</span>
              <span>{expandedGroups[group.key] ? "v" : "›"}</span>
            </button>
            {expandedGroups[group.key] && (
              <div className="space-y-2 px-3 pb-3">
                {group.key === "trucks" && (
                  <>
                    <button className="w-full rounded-lg bg-blue-600 px-3 py-2 text-sm text-white transition-all duration-200 hover:bg-blue-700" onClick={() => setShowTruckForm(true)}>Add Truck</button>
                    <button className="w-full rounded-lg border border-slate-500 px-3 py-2 text-sm text-slate-200 transition-all duration-200 hover:bg-slate-800" onClick={() => setShowTruckUpdateForm(true)}>Update Truck</button>
                    <button className="w-full rounded-lg border border-red-500 px-3 py-2 text-sm text-red-400 transition-all duration-200 hover:bg-red-500/10" onClick={() => setShowTruckDeleteForm(true)}>Delete Truck</button>
                  </>
                )}
                {group.key === "orders" && (
                  <>
                    <button className="w-full rounded-lg bg-blue-600 px-3 py-2 text-sm text-white transition-all duration-200 hover:bg-blue-700" onClick={() => setShowOrderForm(true)}>Add Order</button>
                    <button className="w-full rounded-lg border border-slate-500 px-3 py-2 text-sm text-slate-200 transition-all duration-200 hover:bg-slate-800" onClick={() => setShowOrderUpdateForm(true)}>Update Order</button>
                    <button className="w-full rounded-lg border border-red-500 px-3 py-2 text-sm text-red-400 transition-all duration-200 hover:bg-red-500/10" onClick={() => setShowOrderDeleteForm(true)}>Delete Order</button>
                  </>
                )}
                {group.key === "engines" && (
                  <>
                    <button disabled={engineButtonsDisabled} className="flex w-full items-center justify-between rounded-lg bg-amber-500 px-3 py-2 text-sm text-white transition-all duration-200 hover:bg-amber-600 disabled:opacity-60" onClick={runGreedy}>
                      <span>{runningEngine === "greedy" ? "Running..." : "Run Greedy"}</span>
                      {statusDot("greedy")}
                    </button>
                    <button disabled={engineButtonsDisabled} className="flex w-full items-center justify-between rounded-lg bg-emerald-500 px-3 py-2 text-sm text-white transition-all duration-200 hover:bg-emerald-600 disabled:opacity-60" onClick={runHungarian}>
                      <span>{runningEngine === "hungarian" ? "Running..." : "Run Hungarian"}</span>
                      {statusDot("hungarian")}
                    </button>
                    <button disabled={engineButtonsDisabled} className="flex w-full items-center justify-between rounded-lg bg-blue-600 px-3 py-2 text-sm text-white transition-all duration-200 hover:bg-blue-700 disabled:opacity-60" onClick={runCompare}>
                      <span>{runningEngine === "compare" ? "Running..." : "Compare Algorithms"}</span>
                      {statusDot("compare")}
                    </button>
                    <button className="w-full rounded-lg px-3 py-2 text-sm text-slate-300 transition-all duration-200 hover:bg-slate-700" onClick={() => setShowSettingsForm(true)}>Planning Assumptions</button>
                  </>
                )}
                {group.key === "mock" && (
                  <button className="w-full rounded-lg bg-slate-600 px-3 py-2 text-sm text-white transition-all duration-200 hover:bg-slate-500" onClick={() => setShowRegenerateForm(true)}>Regenerate Mock Data</button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4">
        <AssignmentLegend
          showGreedy={showGreedyRoutes}
          showHungarian={showHungarianRoutes}
          canToggleGreedy={Boolean(greedyResult?.metrics)}
          canToggleHungarian={Boolean(hungarianResult?.metrics)}
          onToggleGreedy={setShowGreedyRoutes}
          onToggleHungarian={setShowHungarianRoutes}
        />
      </div>
    </aside>
  );

  const RightStatsPanel = (
    <aside className="h-full min-h-0 w-80 space-y-4 overflow-y-auto">
      <MetricsPanel
        title="⚡ Greedy Metrics"
        tone="greedy"
        metrics={greedyResult?.metrics}
        unassignedTrucks={greedyResult ? greedyResult.truck_routes.filter((item) => item.assigned_order_ids_in_sequence.length === 0).length : 0}
      />
      <MetricsPanel
        title="⚡ Hungarian Metrics"
        tone="hungarian"
        metrics={hungarianResult?.metrics}
        unassignedTrucks={hungarianResult ? hungarianResult.truck_routes.filter((item) => item.assigned_order_ids_in_sequence.length === 0).length : 0}
      />
      {!hasAnyResult && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 shadow-sm">Run an algorithm to see metrics.</div>
      )}
    </aside>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="h-14 border-b border-slate-800 bg-slate-900 px-4 text-white">
        <div className="mx-auto flex h-full max-w-[1800px] items-center justify-between">
          <div className="flex items-center gap-3">
            <button className="rounded-md bg-slate-800 px-2 py-1 text-sm md:hidden" onClick={() => setMobileSidebarOpen(true)}>☰</button>
            <h1 className="text-lg font-semibold">🚛 Fleet Allocation Optimizer</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-medium">🚚 {fleetChip.trucks} Trucks</span>
            <span className="rounded-full bg-slate-700 px-3 py-1 text-xs font-medium">📦 {fleetChip.orders} Orders</span>
            <button className="rounded-md bg-slate-800 px-2 py-1 transition-all duration-200 hover:bg-slate-700" onClick={() => setShowSettingsForm(true)}>⚙</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1800px] p-4">
        <div className="grid items-start gap-4 md:grid-cols-[256px_1fr] xl:grid-cols-[256px_1fr_320px]">
          <div className="hidden h-[calc(100vh-120px)] overflow-hidden rounded-xl shadow-sm md:block">{Sidebar}</div>

          <main className="relative h-[500px] overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-md lg:h-[calc(100vh-140px)]">
            <MapView
              trucks={trucks}
              orders={orders}
              greedyResult={greedyResult}
              hungarianResult={hungarianResult}
              showGreedyRoutes={showGreedyRoutes}
              showHungarianRoutes={showHungarianRoutes}
            />
            <button className="absolute right-3 top-3 z-[1300] rounded-lg bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm xl:hidden" onClick={() => setStatsDrawerOpen(true)}>
              Stats
            </button>
          </main>

          <div className="hidden h-[calc(100vh-120px)] xl:block">{RightStatsPanel}</div>
        </div>

        {hasAnyResult && (
          <section className="mt-4">
            <ComparisonPanel greedy={greedyResult} hungarian={hungarianResult} comparison={comparisonResult} />
          </section>
        )}
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-[2100] bg-black/40 md:hidden" onClick={() => setMobileSidebarOpen(false)}>
          <div className="h-full w-72" onClick={(event) => event.stopPropagation()}>{Sidebar}</div>
        </div>
      )}

      {statsDrawerOpen && (
        <div className="fixed inset-0 z-[2100] bg-black/40 xl:hidden" onClick={() => setStatsDrawerOpen(false)}>
          <div className="ml-auto h-full w-80 overflow-auto bg-slate-50 p-4" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700">Stats Panel</h3>
              <button className="rounded bg-slate-200 px-2 py-1 text-xs" onClick={() => setStatsDrawerOpen(false)}>Close</button>
            </div>
            {RightStatsPanel}
          </div>
        </div>
      )}

      {actionMessage && (
        <div className="pointer-events-none fixed inset-x-0 top-6 z-[2200] flex justify-center px-4">
          <div className="max-w-2xl rounded-xl border border-emerald-200 bg-emerald-50 px-6 py-4 text-center text-base font-semibold text-emerald-800 shadow-2xl">
            {actionMessage}
          </div>
        </div>
      )}

      {runToast && (
        <div className="pointer-events-none fixed bottom-4 right-4 z-[2200] rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg">
          {runToast}
        </div>
      )}

      {showTruckForm && (
        <Modal title="Add Truck" onClose={() => setShowTruckForm(false)} showHeaderClose={false}>
          <TruckForm
            onClose={() => setShowTruckForm(false)}
            onSubmit={async (truck) => {
              await fleetApi.addTruck(truck);
              await loadData();
              resetComputedResults();
              setShowTruckForm(false);
              setActionMessage("Truck added successfully. Please re-run Greedy or Hungarian to refresh planning.");
            }}
          />
        </Modal>
      )}
      {showTruckUpdateForm && (
        <Modal title="Update Truck" onClose={() => setShowTruckUpdateForm(false)} showHeaderClose={false}>
          <TruckUpdateForm
            trucks={trucks}
            onClose={() => setShowTruckUpdateForm(false)}
            onSubmit={async (truckId, truck) => {
              await fleetApi.updateTruck(truckId, truck);
              await loadData();
              resetComputedResults();
              setShowTruckUpdateForm(false);
              setActionMessage("Truck updated successfully. Please re-run Greedy or Hungarian to refresh planning.");
            }}
          />
        </Modal>
      )}
      {showTruckDeleteForm && (
        <Modal title="Delete Trucks" onClose={() => setShowTruckDeleteForm(false)} showHeaderClose={false}>
          <TruckDeleteForm
            trucks={trucks}
            onClose={() => setShowTruckDeleteForm(false)}
            onDelete={async (truckIds) => {
              await Promise.all(truckIds.map((truckId) => fleetApi.deleteTruck(truckId)));
              await loadData();
              resetComputedResults();
              setShowTruckDeleteForm(false);
              setActionMessage("Selected trucks deleted successfully. Please re-run Greedy or Hungarian to refresh planning.");
            }}
          />
        </Modal>
      )}
      {showOrderForm && (
        <Modal title="Add Order" onClose={() => setShowOrderForm(false)} showHeaderClose={false}>
          <OrderForm
            onClose={() => setShowOrderForm(false)}
            onSubmit={async (order) => {
              await fleetApi.addOrder(order);
              await loadData();
              resetComputedResults();
              setShowOrderForm(false);
              setActionMessage("Order added successfully. Please re-run Greedy or Hungarian to refresh planning.");
            }}
          />
        </Modal>
      )}
      {showOrderUpdateForm && (
        <Modal title="Update Order" onClose={() => setShowOrderUpdateForm(false)} showHeaderClose={false}>
          <OrderUpdateForm
            orders={orders}
            onClose={() => setShowOrderUpdateForm(false)}
            onSubmit={async (orderId, order) => {
              await fleetApi.updateOrder(orderId, order);
              await loadData();
              resetComputedResults();
              setShowOrderUpdateForm(false);
              setActionMessage("Order updated successfully. Please re-run Greedy or Hungarian to refresh planning.");
            }}
          />
        </Modal>
      )}
      {showOrderDeleteForm && (
        <Modal title="Delete Orders" onClose={() => setShowOrderDeleteForm(false)} showHeaderClose={false}>
          <OrderDeleteForm
            orders={orders}
            onClose={() => setShowOrderDeleteForm(false)}
            onDelete={async (orderIds) => {
              await Promise.all(orderIds.map((orderId) => fleetApi.deleteOrder(orderId)));
              await loadData();
              resetComputedResults();
              setShowOrderDeleteForm(false);
              setActionMessage("Selected orders deleted successfully. Please re-run Greedy or Hungarian to refresh planning.");
            }}
          />
        </Modal>
      )}
      {showSettingsForm && (
        <Modal title="Settings" onClose={() => setShowSettingsForm(false)}>
          <form
            className="grid grid-cols-1 gap-3 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              saveSettings();
            }}
          >
            <div>
              <label className="mb-1 block text-sm font-medium">Average Speed (km/h)</label>
              <input className="w-full rounded-lg border p-2" type="number" min={1} step="0.1" value={settings.average_speed_kmph} onChange={(event) => setSettings((prev) => ({ ...prev, average_speed_kmph: Number(event.target.value) }))} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Service Duration (hours)</label>
              <input className="w-full rounded-lg border p-2" type="number" min={0} step="0.05" value={settings.service_duration_hours} onChange={(event) => setSettings((prev) => ({ ...prev, service_duration_hours: Number(event.target.value) }))} />
            </div>
            <div className="md:col-span-2">
              <p className="text-sm font-semibold">Hard Constraints</p>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.hard_constraints.enforce_availability} onChange={(event) => setSettings((prev) => ({ ...prev, hard_constraints: { ...prev.hard_constraints, enforce_availability: event.target.checked } }))} /> Enforce truck availability</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.hard_constraints.enforce_capacity} onChange={(event) => setSettings((prev) => ({ ...prev, hard_constraints: { ...prev.hard_constraints, enforce_capacity: event.target.checked } }))} /> Enforce capacity</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.hard_constraints.enforce_delivery_type} onChange={(event) => setSettings((prev) => ({ ...prev, hard_constraints: { ...prev.hard_constraints, enforce_delivery_type: event.target.checked } }))} /> Enforce delivery type</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.hard_constraints.enforce_working_hours} onChange={(event) => setSettings((prev) => ({ ...prev, hard_constraints: { ...prev.hard_constraints, enforce_working_hours: event.target.checked } }))} /> Enforce working hours</label>
            <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={settings.hard_constraints.enforce_time_window} onChange={(event) => setSettings((prev) => ({ ...prev, hard_constraints: { ...prev.hard_constraints, enforce_time_window: event.target.checked } }))} /> Enforce delivery time windows</label>
            {settingsError && <p className="text-sm text-red-600 md:col-span-2">{settingsError}</p>}
            <button type="submit" className="w-full rounded-lg bg-blue-600 px-3 py-2 font-medium text-white hover:bg-blue-700 md:col-span-2">
              Done
            </button>
          </form>
        </Modal>
      )}
      {showRegenerateForm && (
        <Modal title="Regenerate Mock Data" onClose={() => setShowRegenerateForm(false)}>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              regenerate();
            }}
          >
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="truck-count">
                Number of Trucks
              </label>
              <input id="truck-count" required className="w-full rounded-lg border p-2" type="number" min={1} value={regenerateCounts.truck_count} onChange={(event) => setRegenerateCounts((prev) => ({ ...prev, truck_count: event.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="order-count">
                Number of Orders
              </label>
              <input id="order-count" required className="w-full rounded-lg border p-2" type="number" min={1} value={regenerateCounts.order_count} onChange={(event) => setRegenerateCounts((prev) => ({ ...prev, order_count: event.target.value }))} />
            </div>
            {regenerateError && <p className="text-sm text-red-600">{regenerateError}</p>}
            <button type="submit" className="w-full rounded-lg bg-slate-700 px-3 py-2 font-medium text-white hover:bg-slate-800">
              Generate Data
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
