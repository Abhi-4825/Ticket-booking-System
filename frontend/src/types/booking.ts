export interface BookingCreatePayload {
  ticket_count: number;
}

export interface BookingResponse {
  id: number;
  user_id: number;
  event_id: number;
  ticket_count: number;
  price_at_booking: string | number;
  booking_time: string;
  status: string;
}
