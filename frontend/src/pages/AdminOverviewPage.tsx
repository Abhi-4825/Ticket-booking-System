import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { getUpcomingEvents } from '../api/events';
import { AdminShell } from '../components/AdminShell';
import type { EventItem } from '../types/event';

const LOW_SEAT_THRESHOLD = 10;

export function AdminOverviewPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const upcomingEvents = await getUpcomingEvents();
      setEvents(upcomingEvents);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to load admin overview data. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const metrics = useMemo(() => {
    const totalEvents = events.length;
    const availableSeats = events.reduce((sum, event) => sum + event.available_seats, 0);
    const lowCapacityEvents = events
      .filter((event) => event.available_seats <= LOW_SEAT_THRESHOLD)
      .sort((a, b) => a.available_seats - b.available_seats);

    return {
      totalEvents,
      availableSeats,
      lowCapacityEvents,
    };
  }, [events]);

  return (
    <AdminShell>
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-light-on-surface">Overview</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Upcoming event inventory, remaining seat capacity, and platform metrics.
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
              <p className="font-title text-title-sm">Could not load overview metrics</p>
              <p className="font-body text-body-sm">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadDashboardData()}
            className="px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer shrink-0"
          >
            Try again
          </button>
        </section>
      )}

      {/* Bento KPI Grid */}
      <section aria-label="Platform metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch">
        {/* Total Revenue (Unavailable in backend) */}
        <article className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Total Revenue</h2>
            <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant" aria-hidden="true">
              payments
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <span className="font-title text-title-lg text-light-on-surface-variant">Unavailable</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Platform-wide revenue endpoint is not exposed by the API.
            </span>
          </div>
        </article>

        {/* Total Bookings (Unavailable in backend) */}
        <article className="lg:col-span-3 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Total Bookings</h2>
            <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant" aria-hidden="true">
              confirmation_number
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <span className="font-title text-title-lg text-light-on-surface-variant">Unavailable</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              No admin bookings endpoint.
            </span>
          </div>
        </article>

        {/* Total Events (Real backend data) */}
        <article className="lg:col-span-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Total Events</h2>
            <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
              event
            </span>
          </header>
          {isLoading ? (
            <div className="h-8 w-14 rounded bg-light-surface-container-low animate-pulse" />
          ) : (
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                {metrics.totalEvents}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">Upcoming</span>
            </div>
          )}
        </article>

        {/* Available Seats (Real backend data) */}
        <article className="lg:col-span-3 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Available Seats</h2>
            <span className="material-symbols-outlined text-[18px] text-light-warning" aria-hidden="true">
              chair
            </span>
          </header>
          {isLoading ? (
            <div className="h-8 w-20 rounded bg-light-surface-container-low animate-pulse" />
          ) : (
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                {metrics.availableSeats.toLocaleString()}
              </span>
              {metrics.lowCapacityEvents.length > 0 && (
                <span className="font-label text-label-md text-light-warning tabular-nums">
                  {metrics.lowCapacityEvents.length} low
                </span>
              )}
            </div>
          )}
        </article>
      </section>

      {/* Bento Lower Section: Recent Bookings (8 cols) + Capacity Alerts (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Bookings Unavailable State */}
        <section className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden shadow-sm">
          <header className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-light-on-surface">Recent Bookings</h2>
          </header>
          <div className="p-10 text-center flex flex-col items-center gap-3">
            <span
              className="material-symbols-outlined text-[28px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              receipt_long
            </span>
            <h3 className="font-title text-title-sm text-light-on-surface">
              Platform-wide bookings unavailable
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant max-w-md">
              The backend API currently exposes only personal user bookings and does not provide an
              admin-wide bookings endpoint.
            </p>
          </div>
        </section>

        {/* Capacity Alerts Card */}
        <section className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-light-on-surface">Capacity Alerts</h2>
            {!isLoading && (
              <span
                className={`font-label text-label-md tabular-nums ${
                  metrics.lowCapacityEvents.length > 0
                    ? 'text-light-warning'
                    : 'text-light-success'
                }`}
              >
                {metrics.lowCapacityEvents.length > 0
                  ? `${metrics.lowCapacityEvents.length} low`
                  : 'All healthy'}
              </span>
            )}
          </header>

          {isLoading ? (
            <div className="flex flex-col gap-3">
              <div className="h-16 rounded-md bg-light-surface-container-low animate-pulse" />
              <div className="h-16 rounded-md bg-light-surface-container-low animate-pulse" />
            </div>
          ) : metrics.lowCapacityEvents.length === 0 ? (
            <div className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant text-center">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {events.length === 0
                  ? 'No upcoming events found.'
                  : `All ${events.length} upcoming events have more than ${LOW_SEAT_THRESHOLD} seats remaining.`}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {metrics.lowCapacityEvents.map((event) => (
                <div
                  key={event.id}
                  className="p-3.5 rounded-md bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-3"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-title-sm text-light-on-surface truncate">
                      {event.name}
                    </span>
                    <span className="font-body text-body-sm text-light-warning tabular-nums">
                      {event.available_seats} of {event.total_seats} seats left
                    </span>
                  </div>
                  <Link
                    to="/admin/events"
                    className="px-2.5 py-1 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change shrink-0"
                  >
                    <span className="font-label text-label-md">Add Seats</span>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
