import { render, screen, waitFor } from "@testing-library/react";
import { Dashboard } from "./Dashboard";
import { fleetApi } from "../services/api";

vi.mock("../components/MapView/MapView", () => ({
  MapView: () => <div>Map Stub</div>
}));

vi.mock("../services/api", () => ({
  fleetApi: {
    listTrucks: vi.fn(),
    listOrders: vi.fn(),
    addTruck: vi.fn(),
    addOrder: vi.fn(),
    updateTruck: vi.fn(),
    updateOrder: vi.fn(),
    deleteTruck: vi.fn(),
    deleteOrder: vi.fn(),
    runGreedy: vi.fn(),
    runHungarian: vi.fn(),
    runCompare: vi.fn(),
    getMetrics: vi.fn(),
    getSettings: vi.fn(),
    saveSettings: vi.fn(),
    regenerateMockData: vi.fn()
  }
}));

test("renders dashboard shell", async () => {
  vi.mocked(fleetApi.listTrucks).mockResolvedValue([]);
  vi.mocked(fleetApi.listOrders).mockResolvedValue([]);
  vi.mocked(fleetApi.getSettings).mockResolvedValue({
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
  });
  render(<Dashboard />);
  await waitFor(() => {
    expect(screen.getByText(/Fleet Allocation Optimizer/i)).toBeInTheDocument();
  });
});
