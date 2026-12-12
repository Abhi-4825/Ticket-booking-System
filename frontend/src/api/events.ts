import { apiRequest } from './client';
import type {
  AddSeatsPayload,
  EventCreatePayload,
  EventFilterParams,
  EventItem,
} from '../types/event';

export async function getUpcomingEvents(params: EventFilterParams = {}): Promise<EventItem[]> {
  const searchParams = new URLSearchParams();

  if (params.name?.trim()) {
    searchParams.set('name', params.name.trim());
  }
  if (params.venue?.trim()) {
    searchParams.set('venue', params.venue.trim());
  }
  if (params.category?.trim()) {
    searchParams.set('category', params.category.trim());
  }
  if (params.event_date?.trim()) {
    // Send ISO datetime at start of day in UTC so FastAPI datetime parser accepts it cleanly.
    searchParams.set('event_date', `${params.event_date.trim()}T00:00:00Z`);
  }
  if (params.min_price !== undefined && !Number.isNaN(params.min_price)) {
    searchParams.set('min_price', String(params.min_price));
  }
  if (params.max_price !== undefined && !Number.isNaN(params.max_price)) {
    searchParams.set('max_price', String(params.max_price));
  }

  const queryString = searchParams.toString();
  const path = queryString ? `/events?${queryString}` : '/events';

  return apiRequest<EventItem[]>(path, {
    method: 'GET',
  });
}

export async function addEventSeats(eventId: number, payload: AddSeatsPayload): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${eventId}/seats`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteEvent(eventId: number): Promise<void> {
  await apiRequest<void>(`/events/${eventId}`, {
    method: 'DELETE',
  });
}

export async function createEvent(payload: EventCreatePayload): Promise<EventItem> {
  return apiRequest<EventItem>('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateEvent(
  eventId: number,
  payload: EventCreatePayload
): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${eventId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function getEventById(eventId: number): Promise<EventItem | null> {
  const events = await getUpcomingEvents();
  return events.find((item) => item.id === eventId) ?? null;
}
