/**
 * OKR Pulse — Axios API client + React Query hooks.
 *
 * All requests go through the /api prefix, proxied by Vite in dev.
 * Zod-style runtime validation is done via the schemas in schemas.js.
 */

import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const message =
      err.response?.data?.error ||
      err.response?.data?.detail?.[0]?.msg ||
      "An unexpected error occurred.";
    return Promise.reject(new Error(message));
  }
);

// ── Objectives ────────────────────────────────────────────────────────────────
export const objectivesApi = {
  list: () => api.get("/objectives").then((r) => r.data),
  get: (id) => api.get(`/objectives/${id}`).then((r) => r.data),
  create: (body) => api.post("/objectives", body).then((r) => r.data),
  update: (id, body) => api.patch(`/objectives/${id}`, body).then((r) => r.data),
  delete: (id) => api.delete(`/objectives/${id}`),
};

// ── Key Results ───────────────────────────────────────────────────────────────
export const krApi = {
  list: (objectiveId) =>
    api
      .get("/key-results", { params: { objective_id: objectiveId } })
      .then((r) => r.data),
  get: (id) => api.get(`/key-results/${id}`).then((r) => r.data),
  create: (body) => api.post("/key-results", body).then((r) => r.data),
  update: (id, body) => api.patch(`/key-results/${id}`, body).then((r) => r.data),
  delete: (id) => api.delete(`/key-results/${id}`),
};

// ── Check-ins ─────────────────────────────────────────────────────────────────
export const checkinsApi = {
  list: (krId) =>
    api
      .get("/checkins", { params: { key_result_id: krId } })
      .then((r) => r.data),
  create: (body) => api.post("/checkins", body).then((r) => r.data),
  delete: (id) => api.delete(`/checkins/${id}`),
};
