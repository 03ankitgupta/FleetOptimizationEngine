import axios from "axios";
import { AllocationComparison, AllocationResult, Metrics, OptimizationSettings, Order, Truck } from "../types/domain";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000"
});

export const fleetApi = {
  listTrucks: async (): Promise<Truck[]> => (await api.get("/api/trucks")).data,
  addTruck: async (truck: Truck): Promise<Truck> => (await api.post("/api/trucks", truck)).data,
  updateTruck: async (truckId: string, truck: Truck): Promise<Truck> => (await api.put(`/api/trucks/${truckId}`, truck)).data,
  deleteTruck: async (truckId: string): Promise<{ status: string }> => (await api.delete(`/api/trucks/${truckId}`)).data,
  listOrders: async (): Promise<Order[]> => (await api.get("/api/orders")).data,
  addOrder: async (order: Order): Promise<Order> => (await api.post("/api/orders", order)).data,
  updateOrder: async (orderId: string, order: Order): Promise<Order> => (await api.put(`/api/orders/${orderId}`, order)).data,
  deleteOrder: async (orderId: string): Promise<{ status: string }> => (await api.delete(`/api/orders/${orderId}`)).data,
  runGreedy: async (): Promise<AllocationResult> => (await api.post("/api/allocate/greedy")).data,
  runHungarian: async (): Promise<AllocationResult> => (await api.post("/api/allocate/hungarian")).data,
  runCompare: async (): Promise<AllocationComparison> => (await api.post("/api/allocate/compare")).data,
  getMetrics: async (): Promise<Record<string, Metrics>> => (await api.get("/api/metrics")).data,
  getSettings: async (): Promise<OptimizationSettings> => (await api.get("/api/settings")).data,
  saveSettings: async (payload: OptimizationSettings): Promise<OptimizationSettings> => (await api.put("/api/settings", payload)).data,
  regenerateMockData: async (payload: { truck_count: number; order_count: number }): Promise<{ trucks: number; orders: number }> =>
    (await api.post("/api/mock-data/regenerate", payload)).data
};
