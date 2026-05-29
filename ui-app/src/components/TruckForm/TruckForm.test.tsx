import { fireEvent, render, screen } from "@testing-library/react";
import { TruckForm } from "./TruckForm";

test("validates required truck fields", async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(<TruckForm onSubmit={onSubmit} onClose={vi.fn()} />);
  fireEvent.change(screen.getByPlaceholderText("e.g. T-21"), { target: { value: "" } });
  fireEvent.change(screen.getByPlaceholderText("e.g. 40"), { target: { value: -1 } });
  fireEvent.click(screen.getByText("Save Truck"));
  expect(await screen.findByText(/required/i)).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});
