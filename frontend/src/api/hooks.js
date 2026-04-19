/**
 * OKR Pulse — React Query hooks.
 *
 * Centralises all cache keys and mutation logic so components stay thin.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { checkinsApi, krApi, objectivesApi } from "./client.js";

// ── Keys ──────────────────────────────────────────────────────────────────────
export const KEYS = {
  objectives: ["objectives"],
  objective: (id) => ["objectives", id],
  keyResults: (objId) => ["key-results", objId],
  keyResult: (id) => ["key-result", id],
  checkins: (krId) => ["checkins", krId],
};

// ── Objectives ────────────────────────────────────────────────────────────────
export function useObjectives() {
  return useQuery({ queryKey: KEYS.objectives, queryFn: objectivesApi.list });
}

export function useObjective(id) {
  return useQuery({
    queryKey: KEYS.objective(id),
    queryFn: () => objectivesApi.get(id),
    enabled: !!id,
  });
}

export function useCreateObjective() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: objectivesApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.objectives }),
  });
}

export function useUpdateObjective() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }) => objectivesApi.update(id, body),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: KEYS.objectives });
      qc.invalidateQueries({ queryKey: KEYS.objective(id) });
    },
  });
}

export function useDeleteObjective() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: objectivesApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.objectives }),
  });
}

// ── Key Results ───────────────────────────────────────────────────────────────
export function useKeyResults(objectiveId) {
  return useQuery({
    queryKey: KEYS.keyResults(objectiveId),
    queryFn: () => krApi.list(objectiveId),
    enabled: !!objectiveId,
  });
}

export function useKeyResult(id) {
  return useQuery({
    queryKey: KEYS.keyResult(id),
    queryFn: () => krApi.get(id),
    enabled: !!id,
  });
}

export function useCreateKeyResult() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: krApi.create,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: KEYS.objectives });
      qc.invalidateQueries({ queryKey: KEYS.keyResults(data.objective_id) });
    },
  });
}

export function useDeleteKeyResult() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, objectiveId }) => krApi.delete(id),
    onSuccess: (_data, { objectiveId }) => {
      qc.invalidateQueries({ queryKey: KEYS.objectives });
      qc.invalidateQueries({ queryKey: KEYS.keyResults(objectiveId) });
    },
  });
}

// ── Check-ins ─────────────────────────────────────────────────────────────────
export function useCheckins(krId) {
  return useQuery({
    queryKey: KEYS.checkins(krId),
    queryFn: () => checkinsApi.list(krId),
    enabled: !!krId,
  });
}

export function useCreateCheckin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: checkinsApi.create,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: KEYS.objectives });
      qc.invalidateQueries({ queryKey: KEYS.checkins(data.key_result_id) });
      qc.invalidateQueries({ queryKey: KEYS.keyResult(data.key_result_id) });
    },
  });
}
