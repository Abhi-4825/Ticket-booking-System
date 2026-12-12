import { apiRequest } from './client';
import type { BookingCreatePayload, BookingResponse } from '../types/booking';

export async function bookEvent(
  eventId: number,
  payload: BookingCreatePayload
): Promise<BookingResponse> {
  return apiRequest<BookingResponse>(`/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
