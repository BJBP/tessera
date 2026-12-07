/** Example data for the chart block, read from GET /api/samples/{series} (no session needed). */
import { apiFetch } from "../../api.ts";

export interface SamplePoint {
  label: string;
  value: number;
}

export const SAMPLE_SERIES = ["sales", "visits"] as const;

export function loadSamples(series: string): Promise<SamplePoint[]> {
  return apiFetch<SamplePoint[]>(`/api/samples/${encodeURIComponent(series)}`);
}
