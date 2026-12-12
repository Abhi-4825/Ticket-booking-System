import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { getUpcomingEvents } from '../api/events';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AdminShell } from '../components/AdminShell';
import { DeleteEventModal } from '../components/DeleteEventModal';
import type { EventItem } from '../types/event';

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

function formatDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(parsed);
}

function formatPrice(price: string | number): string {
  const numeric = typeof price === 'number' ? price : Number(price);
  if (Number.isNaN(numeric)) {
    return `$${price}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(numeric);
}

function getSeatCountColor(seats: number): string {
  if (seats <= 0) return 'text-light-error';
  if (seats <= 10) return 'text-light-warning';
  return 'text-light-success';
}

export function AdminManageEventsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery, 350);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const trimmed = debouncedSearch.trim();
      if (!trimmed) {
        const allEvents = await getUpcomingEvents();
        setEvents(allEvents);
      } else {
        // Backend filters name and venue with AND when both params are sent;
        // query both in parallel and merge by id so a single search box matches name OR venue.
        const [byName, byVenue] = await Promise.all([
          getUpcomingEvents({ name: trimmed }),
          getUpcomingEvents({ venue: trimmed }),
        ]);

        const mergedMap = new Map<number, EventItem>();
        for (const item of byName) {
          mergedMap.set(item.id, item);
        }
        for (const item of byVenue) {
          mergedMap.set(item.id, item);
        }

        const merged = Array.from(mergedMap.values()).sort(
          (a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()
        );
        setEvents(merged);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to load events. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  function handleSeatsUpdated(updatedEvent: EventItem) {
    setEvents((prev) =>
      prev.map((item) => (item.id === updatedEvent.id ? updatedEvent : item))
    );
    setSeatsTarget(null);
  }

  function handleEventDeleted(deletedEventId: number) {
    setEvents((prev) => prev.filter((item) => item.id !== deletedEventId));
    setDeleteTarget(null);
  }

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Manage Events</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Edit event details, add seat inventory, or remove cancelled listings.
            </p>
          </div>
          <button
            type="button"
            disabled
            title="Create Event will be available in a future task"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary opacity-60 cursor-not-allowed self-start"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Create Event</span>
          </button>
        </header>

        {/* Search Toolbar */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative flex items-center w-full sm:max-w-sm">
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="admin-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter events by name or venue..."
              aria-label="Filter events by name or venue"
              className="w-full pl-10 pr-3.5 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary focus:outline-none"
            />
          </div>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {isLoading
              ? 'Loading events...'
              : `Showing ${events.length} ${events.length === 1 ? 'active event' : 'active events'}`}
          </span>
        </div>

        {/* Error State */}
        {error && (
          <section
            role="alert"
            className="bg-light-error-container text-light-on-error-container border border-light-error/20 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="font-title text-title-sm">Could not load events</p>
                <p className="font-body text-body-sm">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadEvents()}
              className="px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer shrink-0"
            >
              Try again
            </button>
          </section>
        )}

        {/* Loading / Empty / Table */}
        {isLoading ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3">
            <div className="h-10 rounded bg-light-surface-container-low animate-pulse" />
            <div className="h-12 rounded bg-light-surface-container-low animate-pulse" />
            <div className="h-12 rounded bg-light-surface-container-low animate-pulse" />
            <div className="h-12 rounded bg-light-surface-container-low animate-pulse" />
          </div>
        ) : !error && events.length === 0 ? (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-12 text-center flex flex-col items-center gap-3 shadow-sm">
            <span
              className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              event_busy
            </span>
            <h2 className="font-title text-title-lg text-light-on-surface">
              {searchQuery.trim() ? 'No matching events' : 'No upcoming events'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              {searchQuery.trim()
                ? 'No upcoming events match your name or venue search.'
                : 'Upcoming events created in the system will appear here for management.'}
            </p>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer"
              >
                <span className="font-label text-label-lg">Clear search</span>
              </button>
            )}
          </section>
        ) : !error ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th scope="col" className="px-5 py-3.5">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Event
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Category
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Date
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Price
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Seats Left
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-right">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Actions
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {events.map((event) => (
                    <tr
                      key={event.id}
                      className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                    >
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="font-title text-title-sm text-light-on-surface">
                            {event.name}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            {event.venue}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-light-primary-tint text-light-on-primary-tint font-label text-label-md">
                          {event.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="font-body text-body-md text-light-on-surface tabular-nums">
                          {formatDate(event.event_date)}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="font-title text-title-sm text-light-on-surface tabular-nums">
                          {formatPrice(event.ticket_price)}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`font-title text-title-sm tabular-nums ${getSeatCountColor(
                            event.available_seats
                          )}`}
                        >
                          {event.available_seats}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSeatsTarget(event)}
                            className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
                          >
                            <span className="font-label text-label-md">+ Add Seats</span>
                          </button>
                          <Link
                            to={`/admin/events/${event.id}/edit`}
                            className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low"
                          >
                            <span className="font-label text-label-md">Edit</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(event)}
                            className="px-2.5 py-1.5 rounded border border-light-outline-variant text-light-error hover:bg-light-error-container cursor-pointer"
                          >
                            <span className="font-label text-label-md">Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>

      <AddSeatsModal
        event={seatsTarget}
        onClose={() => setSeatsTarget(null)}
        onSuccess={handleSeatsUpdated}
      />

      <DeleteEventModal
        event={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onSuccess={handleEventDeleted}
      />
    </AdminShell>
  );
}
