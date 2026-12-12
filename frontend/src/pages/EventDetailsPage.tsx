import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { bookEvent } from '../api/bookings';
import { ApiError } from '../api/client';
import { getEventById } from '../api/events';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import type { BookingResponse } from '../types/booking';
import type { EventItem } from '../types/event';

const CATEGORY_ICONS: Record<string, string> = {
  design: 'design_services',
  music: 'music_note',
  workshop: 'handyman',
  technology: 'memory',
  culinary: 'restaurant',
  arts: 'palette',
};

function getCategoryIcon(category: string): string {
  return CATEGORY_ICONS[category.trim().toLowerCase()] ?? 'confirmation_number';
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

function formatTimeOnly(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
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

export function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const numericId = eventId ? Number(eventId) : NaN;
  const isValidId = Number.isInteger(numericId) && numericId > 0;

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(isValidId);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(!isValidId);

  const [quantity, setQuantity] = useState(1);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingResponse | null>(null);

  const loadEvent = useCallback(async () => {
    if (!isValidId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    setNotFound(false);

    try {
      const found = await getEventById(numericId);
      if (!found) {
        setNotFound(true);
        return;
      }
      setEvent(found);
      setQuantity(found.available_seats > 0 ? 1 : 0);
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError(err.message);
      } else {
        setLoadError('Unable to load event details. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [isValidId, numericId]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  function handleDecrement() {
    if (!event || event.available_seats <= 0) return;
    setQuantity((prev) => Math.max(1, prev - 1));
    if (bookingError) setBookingError(null);
  }

  function handleIncrement() {
    if (!event || event.available_seats <= 0) return;
    setQuantity((prev) => Math.min(event.available_seats, prev + 1));
    if (bookingError) setBookingError(null);
  }

  async function handleBookTickets() {
    if (!event || isBooking) return;

    if (!isAuthenticated) {
      navigate('/login', { state: { from: location }, replace: true });
      return;
    }

    if (event.available_seats <= 0 || quantity < 1 || quantity > event.available_seats) {
      setBookingError('Select a valid ticket quantity within available seats.');
      return;
    }

    setBookingError(null);
    setIsBooking(true);

    try {
      const booking = await bookEvent(event.id, { ticket_count: quantity });
      setConfirmedBooking(booking);
      setEvent((prev) => {
        if (!prev) return prev;
        const nextSeats = Math.max(0, prev.available_seats - booking.ticket_count);
        setQuantity(nextSeats > 0 ? 1 : 0);
        return { ...prev, available_seats: nextSeats };
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setBookingError(err.message);
      } else {
        setBookingError('Unable to complete your booking. Please try again.');
      }
    } finally {
      setIsBooking(false);
    }
  }

  const unitPrice = event ? Number(event.ticket_price) : 0;
  const totalAmount = Number.isNaN(unitPrice) ? 0 : unitPrice * quantity;
  const isSoldOut = event ? event.available_seats <= 0 : true;

  return (
    <AppShell>
      {/* Contextual Back Link */}
      <div>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span className="font-label text-label-lg">Back to Explore Events</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-6">
          <div className="h-64 sm:h-80 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-80 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
            <div className="lg:col-span-4 h-80 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
          </div>
        </div>
      ) : loadError ? (
        <section
          role="alert"
          className="bg-light-error-container text-light-on-error-container border border-light-error/20 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="font-title text-title-sm">Could not load event</p>
              <p className="font-body text-body-sm">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadEvent()}
            className="px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low cursor-pointer shrink-0"
          >
            Try again
          </button>
        </section>
      ) : notFound || !event ? (
        <section
          role="alert"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-12 text-center flex flex-col items-center gap-3 shadow-sm"
        >
          <span className="material-symbols-outlined text-[32px] text-light-error" aria-hidden="true">
            event_busy
          </span>
          <h1 className="font-title text-title-lg text-light-on-surface">Event not found</h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
            This event may have been removed or has already taken place.
          </p>
          <Link
            to="/events"
            className="mt-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors duration-state-change"
          >
            Browse Upcoming Events
          </Link>
        </section>
      ) : (
        <>
          {/* Large Event Banner (Neutral Fallback) */}
          <div className="rounded-lg overflow-hidden border border-light-outline-variant bg-gradient-to-br from-light-primary-tint via-light-surface-container-low to-light-secondary-container shadow-sm h-56 sm:h-72 lg:h-80 flex flex-col items-center justify-center p-6 select-none">
            <div className="w-16 h-16 rounded-xl bg-light-surface-container-lowest/90 border border-light-outline-variant shadow-sm flex items-center justify-center text-light-primary">
              <span className="material-symbols-outlined text-[34px]" aria-hidden="true">
                {getCategoryIcon(event.category)}
              </span>
            </div>
            <span className="mt-3 font-mono text-mono-sm text-light-on-surface-variant bg-light-surface-container-lowest/85 px-3 py-1 rounded-full border border-light-outline-variant">
              {event.event_code}
            </span>
          </div>

          {/* Two-Column Bento Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Event Information */}
            <article className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6">
              <header className="flex flex-col gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-tint text-light-on-primary-tint font-label text-label-md">
                    {event.category}
                  </span>
                  {isSoldOut ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md">
                      Sold out
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${
                        event.available_seats <= 10
                          ? 'bg-light-warning-container text-light-on-warning-container'
                          : 'bg-light-success-container text-light-on-success-container'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          event.available_seats <= 10 ? 'bg-light-warning' : 'bg-light-success'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-label text-label-md tabular-nums">
                        {event.available_seats} seats available
                      </span>
                    </span>
                  )}
                </div>

                <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">
                  {event.name}
                </h1>
              </header>

              {/* Key Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[20px] text-light-primary mt-0.5" aria-hidden="true">
                    calendar_today
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-light-on-surface-variant">Date</span>
                    <span className="font-title text-title-sm text-light-on-surface tabular-nums">
                      {formatDateOnly(event.event_date)}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[20px] text-light-primary mt-0.5" aria-hidden="true">
                    schedule
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-light-on-surface-variant">Time</span>
                    <span className="font-title text-title-sm text-light-on-surface tabular-nums">
                      {formatTimeOnly(event.event_date)}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[20px] text-light-primary mt-0.5" aria-hidden="true">
                    location_on
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-light-on-surface-variant">Venue</span>
                    <span className="font-title text-title-sm text-light-on-surface">
                      {event.venue}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <section className="flex flex-col gap-3">
                <h2 className="font-title text-title-lg text-light-on-surface">About this event</h2>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Event code <span className="font-mono text-light-on-surface">{event.event_code}</span> ·{' '}
                  Total venue capacity: <span className="tabular-nums">{event.total_seats}</span> seats ({event.available_seats} remaining).
                </p>
              </section>
            </article>

            {/* Right: Distinct Ticket Booking Card */}
            <aside className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-md flex flex-col gap-6 lg:sticky lg:top-8">
              <header className="flex items-baseline justify-between gap-2 pb-4 border-b border-light-outline-variant">
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Standard Admission
                  </span>
                  <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                    {formatCurrency(event.ticket_price)}
                  </span>
                </div>
                <span
                  className={`font-body text-body-sm tabular-nums ${
                    isSoldOut ? 'text-light-error' : 'text-light-success'
                  }`}
                >
                  {isSoldOut ? 'Sold out' : `${event.available_seats} seats left`}
                </span>
              </header>

              {confirmedBooking ? (
                <div className="flex flex-col gap-4">
                  <div
                    role="status"
                    className="p-4 rounded-md bg-light-success-container text-light-on-success-container border border-light-success/20 flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        check_circle
                      </span>
                      <span className="font-title text-title-sm">Booking Confirmed</span>
                    </div>
                    <p className="font-body text-body-sm">
                      Booking <span className="font-mono">#{confirmedBooking.id}</span> ·{' '}
                      {confirmedBooking.ticket_count}{' '}
                      {confirmedBooking.ticket_count === 1 ? 'ticket' : 'tickets'} at{' '}
                      {formatCurrency(confirmedBooking.price_at_booking)} each.
                    </p>
                    <p className="font-label text-label-md tabular-nums">
                      Total: {formatCurrency(Number(confirmedBooking.price_at_booking) * confirmedBooking.ticket_count)} · Status: {confirmedBooking.status}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <Link
                      to="/bookings"
                      className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change font-label text-label-lg"
                    >
                      View My Bookings
                    </Link>
                    {!isSoldOut && (
                      <button
                        type="button"
                        onClick={() => setConfirmedBooking(null)}
                        className="w-full inline-flex items-center justify-center px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change font-label text-label-md cursor-pointer"
                      >
                        Book more tickets
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {bookingError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 p-3.5 rounded bg-light-error-container text-light-on-error-container border border-light-error/20"
                    >
                      <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                        error
                      </span>
                      <p className="font-body text-body-sm">{bookingError}</p>
                    </div>
                  )}

                  {/* Quantity Selector */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col">
                      <span className="font-title text-title-sm text-light-on-surface">Tickets</span>
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {isSoldOut ? 'No seats remaining' : `Up to ${event.available_seats} available`}
                      </span>
                    </div>
                    <div className="inline-flex items-center border border-light-outline-variant rounded bg-light-surface-container-lowest">
                      <button
                        type="button"
                        onClick={handleDecrement}
                        disabled={isSoldOut || isBooking || quantity <= 1}
                        aria-label="Decrease ticket quantity"
                        className="w-9 h-9 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          remove
                        </span>
                      </button>
                      <span
                        aria-live="polite"
                        className="w-10 text-center font-title text-title-sm text-light-on-surface tabular-nums"
                      >
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={handleIncrement}
                        disabled={isSoldOut || isBooking || quantity >= event.available_seats}
                        aria-label="Increase ticket quantity"
                        className="w-9 h-9 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          add
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Booking Summary */}
                  <div className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {quantity} × {formatCurrency(event.ticket_price)}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface tabular-nums">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>
                    <div className="pt-2.5 border-t border-light-outline-variant flex items-center justify-between">
                      <span className="font-title text-title-sm text-light-on-surface">Total</span>
                      <span className="font-title text-title-lg text-light-on-surface tabular-nums">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Prominent Book Tickets CTA */}
                  <button
                    type="button"
                    onClick={() => void handleBookTickets()}
                    disabled={isSoldOut || isBooking}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span className="font-label text-label-lg">
                      {isSoldOut ? 'Sold Out' : isBooking ? 'Booking...' : 'Book Tickets'}
                    </span>
                  </button>
                </>
              )}
            </aside>
          </div>
        </>
      )}
    </AppShell>
  );
}
