import { render, screen } from "@testing-library/react";
import { MetricsPanel } from "./MetricsPanel";

test("renders metrics values", () => {
  render(
    <MetricsPanel
      title="Sample"
      tone="greedy"
      metrics={{
        total_travel_distance: 42,
        average_assignment_score: 10,
        utilization_percentage: 66,
        unassigned_orders: 2,
        execution_time_ms: 5,
        fulfillment_rate: 95
      }}
    />
  );
  expect(screen.getByText(/Total Distance/i)).toBeInTheDocument();
  expect(screen.getByText(/42.00 km/i)).toBeInTheDocument();
  expect(screen.getByText(/95.00%/i)).toBeInTheDocument();
});
