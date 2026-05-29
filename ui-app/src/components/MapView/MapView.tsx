import L from "leaflet";
import { useMemo, useState } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip } from "react-leaflet";
import { AllocationResult, Order, Truck } from "../../types/domain";
import { haversine_km } from "../../utils/distance";

interface MapViewProps {
  trucks: Truck[];
  orders: Order[];
  greedyResult: AllocationResult | null;
  hungarianResult: AllocationResult | null;
  showGreedyRoutes: boolean;
  showHungarianRoutes: boolean;
}

type Selection = { kind: "truck"; id: string } | { kind: "order"; id: string } | null;

export function MapView({
  trucks,
  orders,
  greedyResult,
  hungarianResult,
  showGreedyRoutes,
  showHungarianRoutes
}: MapViewProps) {
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
  const truckById = new Map(trucks.map((truck) => [truck.id, truck]));
  const orderById = new Map(orders.map((order) => [order.id, order]));
  const [selectedValue, setSelectedValue] = useState<Selection>(null);
  const [hoveredRouteTruckId, setHoveredRouteTruckId] = useState<string | null>(null);
  const effectiveHoveredTruckId = hoveredRouteTruckId;

  const algorithmContexts = [
    { key: "greedy", label: "Greedy", color: "text-amber-600", result: greedyResult, visible: showGreedyRoutes },
    { key: "hungarian", label: "Hungarian", color: "text-emerald-600", result: hungarianResult, visible: showHungarianRoutes }
  ].filter((item) => item.result && item.visible) as {
    key: "greedy" | "hungarian";
    label: string;
    color: string;
    result: AllocationResult;
    visible: boolean;
  }[];

  const visibleUnassigned = useMemo(() => {
    const orderIds = new Set<string>();
    if (showGreedyRoutes && greedyResult) greedyResult.unassigned_order_ids.forEach((item) => orderIds.add(item));
    if (showHungarianRoutes && hungarianResult) hungarianResult.unassigned_order_ids.forEach((item) => orderIds.add(item));
    return orderIds;
  }, [greedyResult, hungarianResult, showGreedyRoutes, showHungarianRoutes]);

  const truckIcon = L.divIcon({
    html: "<div style='font-size:20px;line-height:20px;'>&#x1F69A;</div>",
    className: "",
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
  const unassignedTruckIcon = L.divIcon({
    html: "<div style='font-size:20px;line-height:20px;filter: drop-shadow(0 0 4px #dc2626);'>&#x26A0;&#xFE0F;&#x1F69A;</div>",
    className: "",
    iconSize: [28, 24],
    iconAnchor: [14, 12]
  });
  const orderIcon = L.divIcon({
    html: "<div style='font-size:20px;line-height:20px;'>&#x1F4E6;</div>",
    className: "",
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
  const unassignedOrderIcon = L.divIcon({
    html: "<div style='font-size:20px;line-height:20px;filter: drop-shadow(0 0 4px #dc2626);'>&#x26A0;&#xFE0F;&#x1F4E6;</div>",
    className: "",
    iconSize: [28, 24],
    iconAnchor: [14, 12]
  });
  const assignmentLines = (
    result: AllocationResult | null,
    color: string,
    keyPrefix: string
  ) => {
    if (!result) return null;
    const baseOpacity = 0.9;
    return result.assignments
      .map((assignment) => {
        const truck = truckById.get(assignment.truck_id);
        const order = orderById.get(assignment.order_id);
        if (!truck || !order) return null;
        const isHoveredFocus = effectiveHoveredTruckId ? effectiveHoveredTruckId === assignment.truck_id : true;
        const hoverOpacity = isHoveredFocus ? 1 : 0.15;
        return (
          <Polyline
            key={`${keyPrefix}-${assignment.truck_id}-${assignment.order_id}`}
            positions={[
              [truck.current_location.lat, truck.current_location.lng],
              [order.pickup_location.lat, order.pickup_location.lng]
            ]}
            pathOptions={{ color, weight: 3, opacity: baseOpacity * hoverOpacity }}
            eventHandlers={{
              mouseover: () => setHoveredRouteTruckId(assignment.truck_id),
              mouseout: () => setHoveredRouteTruckId(null)
            }}
          />
        );
      });
  };

  const visibleUnassignedTrucks = useMemo(() => {
    const truckIds = new Set<string>();
    const markUnassigned = (result: AllocationResult | null) => {
      if (!result) return;
      result.truck_routes.forEach((route) => {
        if (route.assigned_order_ids_in_sequence.length === 0) {
          truckIds.add(route.truck_id);
        }
      });
    };
    if (showGreedyRoutes) markUnassigned(greedyResult);
    if (showHungarianRoutes) markUnassigned(hungarianResult);
    return truckIds;
  }, [greedyResult, hungarianResult, showGreedyRoutes, showHungarianRoutes]);

  const explanationCard = (() => {
    const buildProjectedLoads = (result: AllocationResult) => {
      const loads = new Map<string, number>(trucks.map((truck) => [truck.id, truck.current_load]));
      result.assignments.forEach((assignment) => {
        const assignedOrder = orderById.get(assignment.order_id);
        if (!assignedOrder) return;
        loads.set(assignment.truck_id, (loads.get(assignment.truck_id) ?? 0) + assignedOrder.load_size);
      });
      return loads;
    };

    if (!selectedValue) return null;
    if (selectedValue.kind === "truck") {
      const truck = truckById.get(selectedValue.id);
      if (!truck) return null;
      return {
        title: `Truck #${truck.id}`,
        sections: algorithmContexts.map((context) => {
          const projectedLoads = buildProjectedLoads(context.result);
          const projectedLoad = projectedLoads.get(truck.id) ?? truck.current_load;
          const truckAssignments = context.result.assignments.filter((item) => item.truck_id === truck.id);
          if (!truckAssignments.length) {
            return {
              algorithm: context.label,
              color: context.color,
              lines: [
                "Status: Unassigned",
                `Availability: ${truck.availability ? "Available" : "Unavailable"}`,
                `Capabilities: ${truck.supported_delivery_types.join(", ")}`,
                `Base capacity: ${truck.current_load.toFixed(1)} / ${truck.capacity.toFixed(1)}`,
                `Projected capacity: ${projectedLoad.toFixed(1)} / ${truck.capacity.toFixed(1)}`,
                "Reason: No compatible orders remaining within constraints."
              ]
            };
          }
          return {
            algorithm: context.label,
            color: context.color,
            lines: [
              "Status: Assigned",
              `Assigned orders: ${truckAssignments.map((item) => item.order_id).join(", ")}`,
              `Total assigned in view: ${truckAssignments.length}`,
              `Closest assignment distance: ${Math.min(...truckAssignments.map((item) => item.estimated_distance)).toFixed(2)} km`,
              `Availability: ${truck.availability ? "Available" : "Unavailable"}`,
              `Capabilities: ${truck.supported_delivery_types.join(", ")}`,
              `Current load: ${((truck.current_load / truck.capacity) * 100).toFixed(1)}% of capacity`,
              `Base capacity: ${truck.current_load.toFixed(1)} / ${truck.capacity.toFixed(1)}`,
              `Projected capacity: ${projectedLoad.toFixed(1)} / ${truck.capacity.toFixed(1)}`,
              `Reason: ${truckAssignments[0].explanation}`
            ]
          };
        })
      };
    }

    const order = orderById.get(selectedValue.id);
    if (!order) return null;
    return {
      title: `Order #${order.id}`,
      sections: algorithmContexts.map((context) => {
        const assignment = context.result.assignments.find((item) => item.order_id === order.id);
        const projectedLoads = buildProjectedLoads(context.result);
        if (!assignment) {
          let unavailableCount = 0;
          let typeMismatchCount = 0;
          let capacityFailCount = 0;
          let workingHoursBlockedCount = 0;
          let compatibleCount = 0;
          for (const truck of trucks) {
            if (!truck.availability) {
              unavailableCount += 1;
              continue;
            }
            if (!truck.supported_delivery_types.includes(order.required_delivery_type)) {
              typeMismatchCount += 1;
              continue;
            }
            const projectedLoad = projectedLoads.get(truck.id) ?? truck.current_load;
            const remaining = truck.capacity - projectedLoad;
            if (remaining < order.load_size) {
              capacityFailCount += 1;
              continue;
            }
            const distanceToPickup = haversine_km(truck.current_location, order.pickup_location);
            const tripDistance = haversine_km(order.pickup_location, order.delivery_location);
            const projectedHours = (distanceToPickup + tripDistance) / 30;
            if (projectedHours > truck.max_working_hours) {
              workingHoursBlockedCount += 1;
              continue;
            }
            compatibleCount += 1;
          }
          return {
            algorithm: context.label,
            color: context.color,
            lines: [
              "Status: Unassigned âš ï¸",
              `Required type: ${order.required_delivery_type}`,
              `Required load: ${order.load_size.toFixed(1)}`,
              `Priority: ${order.priority}`,
              `Availability blocked: ${unavailableCount}`,
              `Capability mismatch: ${typeMismatchCount}`,
              `Capacity shortfall: ${capacityFailCount}`,
              `Working-hours blocked: ${workingHoursBlockedCount}`,
              `Feasible trucks remaining: ${compatibleCount}`,
              "Reason: No available truck with matching capability/capacity under this run."
            ]
          };
        }
        return {
          algorithm: context.label,
          color: context.color,
          lines: [
            "Status: Fulfilled",
            `Assigned truck: Truck #${assignment.truck_id}`,
            `Distance: ${assignment.estimated_distance.toFixed(2)} km`,
            `Required type: ${order.required_delivery_type}`,
            `Required load: ${order.load_size.toFixed(1)}`,
            `Priority: ${order.priority}`,
            `Reason: ${assignment.explanation}`
          ]
        };
      })
    };
  })();

  return (
    <div className="relative h-full w-full">
      <MapContainer center={[12.9716, 77.5946]} zoom={11} className="h-full w-full rounded-xl" zoomControl whenCreated={setMapInstance}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {trucks.map((truck) => (
          <Marker
            key={truck.id}
            position={[truck.current_location.lat, truck.current_location.lng]}
            icon={visibleUnassignedTrucks.has(truck.id) ? unassignedTruckIcon : truckIcon}
            eventHandlers={{ click: () => setSelectedValue({ kind: "truck", id: truck.id }) }}
          >
            <Tooltip>{`Truck ${truck.id}`}</Tooltip>
          </Marker>
        ))}
        {orders.map((order) => (
          <Marker
            key={order.id}
            position={[order.pickup_location.lat, order.pickup_location.lng]}
            icon={visibleUnassigned.has(order.id) ? unassignedOrderIcon : orderIcon}
            eventHandlers={{ click: () => setSelectedValue({ kind: "order", id: order.id }) }}
          >
            <Tooltip>{`Order ${order.id}`}</Tooltip>
          </Marker>
        ))}

        {showGreedyRoutes && assignmentLines(greedyResult, "#F59E0B", "greedy")}
        {showHungarianRoutes && assignmentLines(hungarianResult, "#10B981", "hungarian")}
      </MapContainer>
      <div className="absolute right-3 top-3 z-[1300]">
        <button
          type="button"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition-all duration-200 ease-in-out hover:bg-slate-50"
          onClick={() => {
            if (!mapInstance) return;
            const points = [
              ...trucks.map((truck) => [truck.current_location.lat, truck.current_location.lng] as [number, number]),
              ...orders.map((order) => [order.pickup_location.lat, order.pickup_location.lng] as [number, number])
            ];
            if (!points.length) return;
            mapInstance.fitBounds(points, { padding: [30, 30] });
          }}
        >
          Fit All Markers
        </button>
      </div>

      {explanationCard && (
        <div className="absolute right-3 top-3 z-[1200] w-80 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-sm font-semibold">{explanationCard.title}</h4>
            <button className="rounded bg-slate-100 px-2 text-sm hover:bg-slate-200" onClick={() => setSelectedValue(null)} type="button">
              Ã—
            </button>
          </div>
          <div className="space-y-1 text-xs text-slate-700">
            {!explanationCard.sections.length && <p>No visible algorithm route data. Enable a route toggle first.</p>}
            {explanationCard.sections.map((section) => (
              <div key={section.algorithm} className="mb-2 rounded border border-slate-200 p-2">
                <p className={`mb-1 text-[11px] font-semibold uppercase ${section.color}`}>{section.algorithm}</p>
                {section.lines.map((line) => (
                  <p key={`${section.algorithm}-${line}`}>{line}</p>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


