import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyBookings } from '../api/bookings';
import { ApiError } from '../api/client';
import { getUpcomingEvents } from '../api/events';
import { AppShell } from '../components/AppShell';
import { CancelBookingModal } from '../components/CancelBookingModal';
import type { BookingResponse } from '../types/booking';
import type { EventItem } from '../types/event';

type FilterTab = 'all' | 'confirmed' | 'cancelled';

const CATEGORY_ICONS: Record<string, string> = {
  design: 'design_services',
  music: 'music_note',
  workshop: 'handyman',
  technology: 'memory',
  culinary: 'restaurant',
  arts: 'palette',
};

function getCategoryIcon(category?: string): string {
  if (!category) return 'confirmation_number';
  return CATEGORY_ICONS[category.trim().toLowerCase()] ?? 'confirmation_number';
}

function formatDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(parsed);
}

function formatCurrency(value: string | number): string {
  const num = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(num)) return `$${value}`;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(num);
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [eventsMap, setEventsMap] = useState<Map<number, EventItem>>(new Map());
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingResponse | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [myBookings, upcomingEvents] = await Promise.all([
        getMyBookings(),
        getUpcomingEvents().catch(() => [] as EventItem[]),
      ]);

      const map = new Map<number, EventItem>();
      for (const ev of upcomingEvents) {
        map.set(ev.id, ev);
      }

      setBookings(myBookings);
      setEventsMap(map);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to load your bookings. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const counts = useMemo(() => {
    let confirmed = 0;
    let cancelled = 0;
    for (const b of bookings) {
      if (b.status.toUpperCase() === 'CONFIRMED') {
        confirmed++;
      } else if (b.status.toUpperCase() === 'CANCELLED') {
        cancelled++;
      }
    }
    return {
      all: bookings.length,
      confirmed,
      cancelled,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (activeTab === 'all') return bookings;
    return bookings.filter((b) => b.status.toLowerCase() === activeTab);
  }, [bookings, activeTab]);

  async function handleCancelSuccess() {
    setCancelTarget(null);
    await loadBookings();
  }

  const cancelTargetName = cancelTarget
    ? eventsMap.get(cancelTarget.event_id)?.name ?? `Event #${cancelTarget.event_id}`
    : '';

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">My Bookings</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              View your upcoming tickets, booking references, and cancellation options.
            </p>
          </div>

          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter bookings by status"
            className="inline-flex p-1 rounded bg-light-surface-container-low border border-light-outline-variant self-start"
          >
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'confirmed', label: `Confirmed (${counts.confirmed})` },
                { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
              ] as const
            ).map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded cursor-pointer transition-colors duration-state-change ${
                    isSelected
                      ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span className="font-label text-label-md">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </header>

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
                <p className="font-title text-title-sm">Could not load bookings</p>
                <p className="font-body text-body-sm">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadBookings()}
              className="px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low cursor-pointer shrink-0"
            >
              Try again
            </button>
          </section>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3">
            <div className="h-10 rounded bg-light-surface-container-low animate-pulse" />
            <div className="h-14 rounded bg-light-surface-container-low animate-pulse" />
            <div className="h-14 rounded bg-light-surface-container-low animate-pulse" />
            <div className="h-14 rounded bg-light-surface-container-low animate-pulse" />
          </div>
        ) : !error && filteredBookings.length === 0 ? (
          /* Empty State */
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-12 text-center flex flex-col items-center gap-3 shadow-sm">
            <span
              className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              receipt_long
            </span>
            <h2 className="font-title text-title-lg text-light-on-surface">
              {bookings.length === 0 ? 'No bookings yet' : 'No bookings in this view'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              {bookings.length === 0
                ? 'Explore upcoming events to reserve your first ticket.'
                : 'Try switching tabs or explore upcoming events to reserve seats.'}
            </p>
            <Link
              to="/events"
              className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg">Explore Events</span>
            </Link>
          </section>
        ) : !error ? (
          /* Bookings Table Card */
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
                        Event Date
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Booked On
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Tickets
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Total
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Status
                      </span>
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-right">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Action
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filteredBookings.map((booking) => {
                    const event = eventsMap.get(booking.event_id);
                    const isConfirmed = booking.status.toUpperCase() === 'CONFIRMED';
                    const total = Number(booking.price_at_booking) * booking.ticket_count;

                    return (
                      <tr
                        key={booking.id}
                        className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-10 rounded bg-gradient-to-br from-light-primary-tint via-light-surface-container to-light-secondary-container border border-light-outline-variant flex items-center justify-center text-light-primary shrink-0">
                              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                {getCategoryIcon(event?.category)}
                              </span>
                            </div>
                            <div className="flex flex-col min-w-0">
                              <Link
                                to={`/booking-confirmation/${booking.id}`}
                                className="font-title text-title-sm text-light-on-surface hover:text-light-primary hover:underline truncate"
                              >
                                {event ? event.name : `Event #${booking.event_id}`}
                              </Link>
                              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                                #{booking.id}
                                {event ? ` · ${event.event_code}` : ''}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="font-body text-body-md text-light-on-surface tabular-nums">
                            {event ? formatDate(event.event_date) : '—'}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                            {formatDate(booking.booking_time)}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="font-body text-body-md text-light-on-surface tabular-nums">
                            {booking.ticket_count}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="font-title text-title-sm text-light-on-surface tabular-nums">
                            {formatCurrency(total)}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          {isConfirmed ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container">
                              <span className="w-1.5 h-1.5 rounded-full bg-light-success" aria-hidden="true" />
                              <span className="font-label text-label-md">Confirmed</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container">
                              <span className="w-1.5 h-1.5 rounded-full bg-light-error" aria-hidden="true" />
                              <span className="font-label text-label-md">Cancelled</span>
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          {isConfirmed ? (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(booking)}
                              className="px-3 py-1.5 rounded border border-light-outline-variant text-light-error hover:bg-light-error-container transition-colors duration-state-change cursor-pointer"
                            >
                              <span className="font-label text-label-md">Cancel Booking</span>
                            </button>
                          ) : (
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                              Cancelled
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>

      <CancelBookingModal
        booking={cancelTarget}
        eventName={cancelTargetName}
        onClose={() => setCancelTarget(null)}
        onSuccess={() => void handleCancelSuccess()}
      />
    </AppShell>
  );
}
