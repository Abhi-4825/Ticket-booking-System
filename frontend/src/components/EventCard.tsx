import { Link } from 'react-router-dom';
import type { EventItem } from '../types/event';

interface EventCardProps {
  event: EventItem;
  variant?: 'featured' | 'standard' | 'wide';
}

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

function formatEventDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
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

function SeatsBadge({ availableSeats }: { availableSeats: number }) {
  if (availableSeats <= 0) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md">
        Sold out
      </span>
    );
  }

  if (availableSeats <= 10) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container">
        <span className="w-1.5 h-1.5 rounded-full bg-light-warning" aria-hidden="true" />
        <span className="font-label text-label-md tabular-nums">{availableSeats} seats left</span>
      </span>
    );
  }

  return (
    <span className="font-label text-label-md text-light-success tabular-nums">
      {availableSeats} seats left
    </span>
  );
}

function EventVisualFallback({
  category,
  eventCode,
  className = '',
}: {
  category: string;
  eventCode: string;
  className?: string;
}) {
  const icon = getCategoryIcon(category);

  return (
    <div
      className={`relative bg-gradient-to-br from-light-primary-tint via-light-surface-container-low to-light-secondary-container flex flex-col items-center justify-center p-6 select-none ${className}`}
    >
      <div className="w-14 h-14 rounded-lg bg-light-surface-container-lowest/90 border border-light-outline-variant shadow-sm flex items-center justify-center text-light-primary">
        <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
          {icon}
        </span>
      </div>
      <span className="mt-3 font-mono text-mono-sm text-light-on-surface-variant bg-light-surface-container-lowest/80 px-2.5 py-0.5 rounded-full border border-light-outline-variant">
        {eventCode}
      </span>
    </div>
  );
}

export function EventCard({ event, variant = 'standard' }: EventCardProps) {
  const formattedDate = formatEventDate(event.event_date);
  const formattedPrice = formatPrice(event.ticket_price);
  const detailsPath = `/events/${event.id}`;

  if (variant === 'featured') {
    return (
      <article className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-state-change flex flex-col justify-between">
        <div className="grid grid-cols-1 sm:grid-cols-12 h-full">
          <div className="sm:col-span-7 relative min-h-[240px]">
            <EventVisualFallback
              category={event.category}
              eventCode={event.event_code}
              className="w-full h-full min-h-[240px]"
            />
          </div>
          <div className="sm:col-span-5 p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-tint text-light-on-primary-tint font-label text-label-md">
                  Featured · {event.category}
                </span>
                <SeatsBadge availableSeats={event.available_seats} />
              </div>
              <h2 className="font-headline text-headline-md text-light-on-surface text-balance">
                {event.name}
              </h2>
              <div className="flex flex-col gap-1.5 pt-1 text-light-on-surface-variant">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    calendar_today
                  </span>
                  <span className="font-body text-body-sm tabular-nums">{formattedDate}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    location_on
                  </span>
                  <span className="font-body text-body-sm">{event.venue}</span>
                </div>
              </div>
            </div>
            <footer className="pt-4 border-t border-light-outline-variant flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Ticket from
                </span>
                <span className="font-title text-title-lg text-light-on-surface tabular-nums">
                  {formattedPrice}
                </span>
              </div>
              <Link
                to={detailsPath}
                className="inline-flex items-center justify-center px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
              >
                <span className="font-label text-label-lg">View Details</span>
              </Link>
            </footer>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'wide') {
    return (
      <article className="lg:col-span-12 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-state-change">
        <div className="grid grid-cols-1 md:grid-cols-12 items-center">
          <div className="md:col-span-4 h-48 md:h-full">
            <EventVisualFallback
              category={event.category}
              eventCode={event.event_code}
              className="w-full h-full min-h-[180px]"
            />
          </div>
          <div className="md:col-span-8 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-xl">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-tint text-light-on-primary-tint font-label text-label-md">
                  {event.category}
                </span>
                <SeatsBadge availableSeats={event.available_seats} />
              </div>
              <h2 className="font-title text-title-lg text-light-on-surface">{event.name}</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                {formattedDate} · {event.venue}
              </p>
            </div>
            <div className="flex items-center sm:flex-col sm:items-end justify-between gap-3 shrink-0">
              <span className="font-title text-title-lg text-light-on-surface tabular-nums">
                {formattedPrice}
              </span>
              <Link
                to={detailsPath}
                className="inline-flex items-center justify-center px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <span className="font-label text-label-lg">View Details</span>
              </Link>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-state-change flex flex-col h-full">
      <EventVisualFallback
        category={event.category}
        eventCode={event.event_code}
        className="w-full h-44"
      />
      <div className="p-5 flex flex-col justify-between gap-4 flex-1">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-tint text-light-on-primary-tint font-label text-label-md">
              {event.category}
            </span>
            <SeatsBadge availableSeats={event.available_seats} />
          </div>
          <h2 className="font-title text-title-lg text-light-on-surface">{event.name}</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {formattedDate} · {event.venue}
          </p>
        </div>
        <footer className="pt-4 border-t border-light-outline-variant flex items-center justify-between gap-3">
          <span className="font-title text-title-md text-light-on-surface tabular-nums">
            {formattedPrice}
          </span>
          <Link
            to={detailsPath}
            className="inline-flex items-center justify-center px-3.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="font-label text-label-lg">View Details</span>
          </Link>
        </footer>
      </div>
    </article>
  );
}
