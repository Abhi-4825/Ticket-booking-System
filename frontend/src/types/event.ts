export interface EventItem {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: string | number;
  total_seats: number;
  available_seats: number;
}

export interface EventFilterParams {
  name?: string;
  venue?: string;
  category?: string;
  event_date?: string;
  min_price?: number;
  max_price?: number;
}

export interface AddSeatsPayload {
  seats: number;
}

export interface EventCreatePayload {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: number;
  total_seats: number;
  available_seats: number;
}
