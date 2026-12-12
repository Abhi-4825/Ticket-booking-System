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

export async function getMyBookings(): Promise<BookingResponse[]> {
  return apiRequest<BookingResponse[]>('/bookings/me', {
    method: 'GET',
  });
}

export async function getMyBookingById(bookingId: number): Promise<BookingResponse | null> {
  const bookings = await getMyBookings();
  return bookings.find((b) => b.id === bookingId) ?? null;
}

export async function cancelBooking(bookingId: number): Promise<BookingResponse> {
  return apiRequest<BookingResponse>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
}
