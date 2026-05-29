const { post, get } = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn() }));

vi.mock("axios", () => ({
  default: {
    create: vi.fn(() => ({
      post,
      get
    }))
  }
}));

import { fleetApi } from "./api";

test("calls greedy allocation endpoint", async () => {
  post.mockResolvedValueOnce({ data: { algorithm: "greedy", assignments: [], unassigned_order_ids: [], metrics: {}, truck_routes: [] } });
  const result = await fleetApi.runGreedy();
  expect(post).toHaveBeenCalledWith("/api/allocate/greedy");
  expect(result.algorithm).toBe("greedy");
});
