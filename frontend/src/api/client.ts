import type { ImageRecord, Annotation, DefectClass, StatsOverview } from '../types';

const BASE = '/api';

async function json<T>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

// Images
export async function listImages(page = 1, status?: string) {
  const params = new URLSearchParams({ page: String(page), page_size: '50' });
  if (status) params.set('status', status);
  return json<{ items: ImageRecord[]; total: number; page: number }>(`${BASE}/images?${params}`);
}

export async function getImage(id: string) {
  return json<ImageRecord>(`${BASE}/images/${id}`);
}

export function imageFileUrl(id: string) {
  return `${BASE}/images/${id}/file`;
}

export async function updateImageStatus(id: string, status: string) {
  return json<{ ok: boolean }>(`${BASE}/images/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
}

// Annotations
export async function listAnnotations(imageId: string) {
  return json<Annotation[]>(`${BASE}/annotations?image_id=${imageId}`);
}

export async function createAnnotation(data: {
  image_id: string;
  defect_class: string;
  annotation_type: string;
  coordinates: object;
}) {
  return json<{ annotation_id: string }>(`${BASE}/annotations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export async function updateAnnotation(id: string, data: object) {
  return json<{ ok: boolean }>(`${BASE}/annotations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export async function deleteAnnotation(id: string) {
  return json<{ ok: boolean }>(`${BASE}/annotations/${id}`, { method: 'DELETE' });
}

export async function exportCoco() {
  return json<object>(`${BASE}/annotations/export`, { method: 'POST' });
}

// Defect Classes
export async function listDefectClasses() {
  return json<DefectClass[]>(`${BASE}/defect-classes`);
}

// Stats
export async function getStats() {
  return json<StatsOverview>(`${BASE}/stats/overview`);
}
