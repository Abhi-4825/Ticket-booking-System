import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '../api/client';
import { getUpcomingEvents } from '../api/events';
import { AppShell } from '../components/AppShell';
import { EventCard } from '../components/EventCard';
import type { EventFilterParams, EventItem } from '../types/event';

const DEFAULT_CATEGORIES = ['Design', 'Music', 'Workshop', 'Technology', 'Culinary', 'Arts'];

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function ExploreEventsPage() {
  const [nameQuery, setNameQuery] = useState('');
  const [venueQuery, setVenueQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [eventDate, setEventDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const debouncedName = useDebouncedValue(nameQuery, 350);
  const debouncedVenue = useDebouncedValue(venueQuery, 350);
  const debouncedMinPrice = useDebouncedValue(minPrice, 350);
  const debouncedMaxPrice = useDebouncedValue(maxPrice, 350);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [knownCategories, setKnownCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const filterParams = useMemo<EventFilterParams>(() => {
    const params: EventFilterParams = {};
    if (debouncedName.trim()) {
      params.name = debouncedName.trim();
    }
    if (debouncedVenue.trim()) {
      params.venue = debouncedVenue.trim();
    }
    if (category !== 'all') {
      params.category = category;
    }
    if (eventDate) {
      params.event_date = eventDate;
    }
    if (debouncedMinPrice.trim() !== '') {
      const parsedMin = Number(debouncedMinPrice);
      if (!Number.isNaN(parsedMin) && parsedMin >= 0) {
        params.min_price = parsedMin;
      }
    }
    if (debouncedMaxPrice.trim() !== '') {
      const parsedMax = Number(debouncedMaxPrice);
      if (!Number.isNaN(parsedMax) && parsedMax >= 0) {
        params.max_price = parsedMax;
      }
    }
    return params;
  }, [debouncedName, debouncedVenue, category, eventDate, debouncedMinPrice, debouncedMaxPrice]);

  const hasActiveFilters = Boolean(
    nameQuery.trim() ||
      venueQuery.trim() ||
      category !== 'all' ||
      eventDate ||
      minPrice.trim() ||
      maxPrice.trim()
  );

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getUpcomingEvents(filterParams);
      setEvents(data);
      if (data.length > 0) {
        setKnownCategories((prev) => {
          const merged = new Set(prev);
          data.forEach((item) => {
            if (item.category?.trim()) {
              merged.add(item.category.trim());
            }
          });
          return Array.from(merged);
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to load upcoming events. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [filterParams]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  function handleResetFilters() {
    setNameQuery('');
    setVenueQuery('');
    setCategory('all');
    setEventDate('');
    setMinPrice('');
    setMaxPrice('');
  }

  return (
    <AppShell>
      {/* Page Header */}
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">
          Discover your next experience.
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
          Curated conferences, live performances, and hands-on studio workshops available for booking.
        </p>
      </header>

      {/* Search & Filter Bar */}
      <section
        aria-label="Search and filter events"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 shadow-sm flex flex-col gap-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* Search by Event Name */}
          <div className="lg:col-span-4 relative flex items-center">
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="event-search-name"
              type="search"
              value={nameQuery}
              onChange={(e) => setNameQuery(e.target.value)}
              placeholder="Search events by name..."
              aria-label="Search events by name"
              className="w-full pl-10 pr-3.5 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-2 focus:ring-light-primary-tint focus:outline-none transition-colors duration-state-change"
            />
          </div>

          {/* Filter by Venue */}
          <div className="lg:col-span-2 relative flex items-center">
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              location_on
            </span>
            <input
              id="filter-venue"
              type="text"
              value={venueQuery}
              onChange={(e) => setVenueQuery(e.target.value)}
              placeholder="Venue..."
              aria-label="Filter by venue"
              className="w-full pl-9 pr-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-2 focus:ring-light-primary-tint focus:outline-none transition-colors duration-state-change"
            />
          </div>

          {/* Category Filter */}
          <div className="lg:col-span-2">
            <select
              id="filter-category"
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary-tint focus:outline-none"
            >
              <option value="all">All categories</option>
              {knownCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Date Filter */}
          <div className="lg:col-span-2">
            <input
              id="filter-date"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              aria-label="Filter by date"
              className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary-tint focus:outline-none"
            />
          </div>

          {/* Min & Max Price */}
          <div className="lg:col-span-2 grid grid-cols-2 gap-2">
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="1"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min $"
              aria-label="Minimum price"
              className="w-full px-2.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary-tint focus:outline-none"
            />
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="1"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max $"
              aria-label="Maximum price"
              className="w-full px-2.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary-tint focus:outline-none"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Showing {events.length} {events.length === 1 ? 'event' : 'events'}
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                close
              </span>
              Clear filters
            </button>
          </div>
        )}
      </section>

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

      {/* Loading State */}
      {isLoading ? (
        <section
          aria-label="Loading upcoming events"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5"
        >
          <div className="lg:col-span-8 h-64 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
          <div className="lg:col-span-4 h-64 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
          <div className="lg:col-span-4 h-64 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
          <div className="lg:col-span-4 h-64 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
          <div className="lg:col-span-4 h-64 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
        </section>
      ) : !error && events.length === 0 ? (
        /* Empty State */
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-12 text-center flex flex-col items-center gap-3">
          <span
            className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
            aria-hidden="true"
          >
            event_busy
          </span>
          <h2 className="font-title text-title-lg text-light-on-surface">
            {hasActiveFilters ? 'No matching events' : 'No upcoming events'}
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
            {hasActiveFilters
              ? 'Try adjusting your search, venue, category, date, or price filters to see more upcoming experiences.'
              : 'Check back soon for newly scheduled conferences, workshops, and live performances.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer"
            >
              <span className="font-label text-label-lg">Reset filters</span>
            </button>
          )}
        </section>
      ) : !error ? (
        /* Bento Event Grid */
        <section
          aria-label="Upcoming events"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch"
        >
          {events.map((event, index) => {
            const variant =
              index === 0 ? 'featured' : index === 5 ? 'wide' : 'standard';
            return <EventCard key={event.id} event={event} variant={variant} />;
          })}
        </section>
      ) : null}
    </AppShell>
  );
}
