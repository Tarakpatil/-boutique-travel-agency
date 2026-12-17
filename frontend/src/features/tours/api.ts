import { api } from '@/shared/api/http';
import type { PageResponse, TourDetail, TourSummary } from '@/shared/api/types';

export interface ListToursParams {
  page: number;
  size: number;
  sort: string;
}

export function listTours(params: ListToursParams): Promise<PageResponse<TourSummary>> {
  return api.get<PageResponse<TourSummary>>('/tours', { params }).then((response) => response.data);
}

export function getTour(code: string): Promise<TourDetail> {
  return api.get<TourDetail>(`/tours/${encodeURIComponent(code)}`).then((response) => response.data);
}
