import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getMyBookingById } from '../api/bookings';
import { ApiError } from '../api/client';
import { getEventById } from '../api/events';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import type { BookingResponse } from '../types/booking';
import type { EventItem } from '../types/event';

interface ConfirmationLocationState {
  booking?: BookingResponse;
  event?: EventItem;
}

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

function formatDateTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed);
}

function formatDateOnly(isoDate: string): string {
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

export function BookingConfirmationPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const location = useLocation();
  const { user } = useAuth();

  const numericId = bookingId ? Number(bookingId) : NaN;
  const isValidId = Number.isInteger(numericId) && numericId > 0;
  const navState = (location.state as ConfirmationLocationState | null) ?? null;

  const initialBooking =
    navState?.booking && navState.booking.id === numericId ? navState.booking : null;
  const initialEvent =
    initialBooking && navState?.event && navState.event.id === initialBooking.event_id
      ? navState.event
      : null;

  const [booking, setBooking] = useState<BookingResponse | null>(initialBooking);
  const [event, setEvent] = useState<EventItem | null>(initialEvent);
  const [isLoading, setIsLoading] = useState(isValidId && !initialBooking);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(!isValidId);

  const loadConfirmation = useCallback(async () => {
    if (!isValidId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setNotFound(false);

    try {
      const fetchedBooking = await getMyBookingById(numericId);
      if (!fetchedBooking) {
        setBooking(null);
        setNotFound(true);
        return;
      }
      setBooking(fetchedBooking);

      const fetchedEvent = await getEventById(fetchedBooking.event_id).catch(() => null);
      setEvent(fetchedEvent);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to load booking confirmation. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [isValidId, numericId]);

  useEffect(() => {
    if (!initialBooking) {
      void loadConfirmation();
    } else if (!initialEvent) {
      void getEventById(initialBooking.event_id)
        .then((ev) => setEvent(ev))
        .catch(() => setEvent(null));
    }
  }, [initialBooking, initialEvent, loadConfirmation]);

  const isCancelled = booking?.status?.toUpperCase() === 'CANCELLED';
  const totalPaid = booking
    ? Number(booking.price_at_booking) * booking.ticket_count
    : 0;

  return (
    <AppShell>
      <div className="py-4 lg:py-8 flex items-center justify-center">
        <div className="w-full max-w-2xl flex flex-col gap-6">
          {isLoading ? (
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6">
              <div className="h-24 rounded bg-light-surface-container-low animate-pulse" />
              <div className="h-24 rounded bg-light-surface-container-low animate-pulse" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="h-20 rounded bg-light-surface-container-low animate-pulse" />
                <div className="h-20 rounded bg-light-surface-container-low animate-pulse" />
                <div className="h-20 rounded bg-light-surface-container-low animate-pulse" />
                <div className="h-20 rounded bg-light-surface-container-low animate-pulse" />
              </div>
            </section>
          ) : error ? (
            <section
              role="alert"
              className="bg-light-error-container text-light-on-error-container border border-light-error/20 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5" aria-hidden="true">
                  error
                </span>
                <div className="flex flex-col gap-0.5">
                  <p className="font-title text-title-sm">Could not load booking</p>
                  <p className="font-body text-body-sm">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void loadConfirmation()}
                className="px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low cursor-pointer shrink-0"
              >
                Try again
              </button>
            </section>
          ) : notFound || !booking ? (
            <section
              role="alert"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-10 text-center flex flex-col items-center gap-3 shadow-sm"
            >
              <span className="material-symbols-outlined text-[32px] text-light-error" aria-hidden="true">
                receipt_long
              </span>
              <h1 className="font-title text-title-lg text-light-on-surface">
                Booking not found
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                This booking does not exist or belongs to another account.
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/events"
                  className="px-4 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg transition-colors duration-state-change"
                >
                  Explore Events
                </Link>
                <Link
                  to="/my-bookings"
                  className="px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors duration-state-change"
                >
                  View My Bookings
                </Link>
              </div>
            </section>
          ) : (
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6">
              {/* Status Header */}
              <div className="flex flex-col items-center text-center gap-3 pb-6 border-b border-light-outline-variant">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    isCancelled
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'bg-light-success-container text-light-on-success-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                    {isCancelled ? 'cancel' : 'check_circle'}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span
                    className={`font-label text-label-md ${
                      isCancelled ? 'text-light-error' : 'text-light-success'
                    }`}
                  >
                    {isCancelled ? 'Booking Cancelled' : 'Booking Confirmed'}
                  </span>
                  <h1 className="font-headline text-headline-lg text-light-on-surface">
                    {isCancelled ? 'This booking was cancelled' : 'Your tickets are ready'}
                  </h1>
                  {user?.email && (
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Confirmed for {user.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Event Summary Row */}
              <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant items-start sm:items-center">
                <div className="w-full sm:w-28 h-24 sm:h-20 rounded bg-gradient-to-br from-light-primary-tint via-light-surface-container to-light-secondary-container border border-light-outline-variant flex items-center justify-center text-light-primary shrink-0">
                  <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                    {getCategoryIcon(event?.category)}
                  </span>
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  {event?.category && (
                    <span className="font-label text-label-md text-light-primary">
                      {event.category}
                    </span>
                  )}
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    {event ? event.name : `Event #${booking.event_id}`}
                  </h2>
                  {event ? (
                    <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {formatDateTime(event.event_date)} · {event.venue}
                    </p>
                  ) : (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Unit price at booking: {formatCurrency(booking.price_at_booking)}
                    </p>
                  )}
                </div>
              </div>

              {/* Receipt Details Bento Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Reference
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface">
                    #{booking.id}
                  </span>
                </div>
                <div className="p-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Tickets
                  </span>
                  <span className="font-title text-title-sm text-light-on-surface tabular-nums">
                    {booking.ticket_count} {booking.ticket_count === 1 ? 'Seat' : 'Seats'}
                  </span>
                </div>
                <div className="p-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Total Paid
                  </span>
                  <span className="font-title text-title-sm text-light-on-surface tabular-nums">
                    {formatCurrency(totalPaid)}
                  </span>
                </div>
                <div className="p-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Booking Date
                  </span>
                  <span className="font-title text-title-sm text-light-on-surface tabular-nums">
                    {formatDateOnly(booking.booking_time)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <footer className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
                <Link
                  to="/events"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  <span className="font-label text-label-lg">Explore More Events</span>
                </Link>
                <Link
                  to="/my-bookings"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
                >
                  <span className="font-label text-label-lg">View My Bookings</span>
                </Link>
              </footer>
            </section>
          )}
        </div>
      </div>
    </AppShell>
  );
}
