import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { createEvent, getEventById, updateEvent } from '../api/events';
import { AdminShell } from '../components/AdminShell';
import { FormInput } from '../components/FormInput';
import type { EventCreatePayload } from '../types/event';

const DEFAULT_CATEGORIES = ['Design', 'Music', 'Workshop', 'Technology', 'Culinary', 'Arts'];

interface FormErrors {
  eventCode?: string;
  name?: string;
  category?: string;
  venue?: string;
  date?: string;
  time?: string;
  ticketPrice?: string;
  totalSeats?: string;
  availableSeats?: string;
}

function toLocalDateInput(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toLocalTimeInput(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function AdminEventFormPage() {
  const { eventId } = useParams<{ eventId?: string }>();
  const isEditMode = Boolean(eventId);
  const numericId = eventId ? Number(eventId) : NaN;
  const isValidId = !isEditMode || (Number.isInteger(numericId) && numericId > 0);

  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Design');
  const [venue, setVenue] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:00');
  const [ticketPrice, setTicketPrice] = useState('');
  const [totalSeats, setTotalSeats] = useState('');
  const [availableSeats, setAvailableSeats] = useState('');
  const [availableSeatsTouched, setAvailableSeatsTouched] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoadingEvent, setIsLoadingEvent] = useState(isEditMode);
  const [notFound, setNotFound] = useState(!isValidId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categoryOptions = useMemo(() => {
    if (category && !DEFAULT_CATEGORIES.includes(category)) {
      return [category, ...DEFAULT_CATEGORIES];
    }
    return DEFAULT_CATEGORIES;
  }, [category]);

  const loadExistingEvent = useCallback(async () => {
    if (!isEditMode || !isValidId) {
      setIsLoadingEvent(false);
      return;
    }

    setIsLoadingEvent(true);
    setFormError(null);
    setNotFound(false);

    try {
      const existing = await getEventById(numericId);
      if (!existing) {
        setNotFound(true);
        return;
      }

      setEventCode(existing.event_code);
      setName(existing.name);
      setCategory(existing.category);
      setVenue(existing.venue);
      setDate(toLocalDateInput(existing.event_date));
      setTime(toLocalTimeInput(existing.event_date));
      setTicketPrice(String(existing.ticket_price));
      setTotalSeats(String(existing.total_seats));
      setAvailableSeats(String(existing.available_seats));
      setAvailableSeatsTouched(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError('Unable to load event details. Please try again.');
      }
    } finally {
      setIsLoadingEvent(false);
    }
  }, [isEditMode, isValidId, numericId]);

  useEffect(() => {
    if (isEditMode) {
      void loadExistingEvent();
    } else {
      setEventCode('');
      setName('');
      setCategory('Design');
      setVenue('');
      setDate('');
      setTime('09:00');
      setTicketPrice('');
      setTotalSeats('');
      setAvailableSeats('');
      setAvailableSeatsTouched(false);
      setFieldErrors({});
      setFormError(null);
      setSuccessMessage(null);
      setNotFound(false);
      setIsLoadingEvent(false);
    }
  }, [isEditMode, loadExistingEvent]);

  function clearError(field: keyof FormErrors) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (formError) setFormError(null);
    if (successMessage) setSuccessMessage(null);
  }

  function validate(): { errors: FormErrors; payload: EventCreatePayload | null } {
    const errors: FormErrors = {};
    const trimmedCode = eventCode.trim();
    const trimmedName = name.trim();
    const trimmedCategory = category.trim();
    const trimmedVenue = venue.trim();

    if (!trimmedCode) {
      errors.eventCode = 'Event code is required.';
    } else if (trimmedCode.length > 50) {
      errors.eventCode = 'Event code must be 50 characters or fewer.';
    }

    if (!trimmedName) {
      errors.name = 'Event name is required.';
    } else if (trimmedName.length > 150) {
      errors.name = 'Event name must be 150 characters or fewer.';
    }

    if (!trimmedCategory) {
      errors.category = 'Category is required.';
    }

    if (!trimmedVenue) {
      errors.venue = 'Venue is required.';
    } else if (trimmedVenue.length > 200) {
      errors.venue = 'Venue must be 200 characters or fewer.';
    }

    if (!date) {
      errors.date = 'Event date is required.';
    }

    if (!time) {
      errors.time = 'Start time is required.';
    }

    let isoDateTime = '';
    if (date && time) {
      const combined = new Date(`${date}T${time}`);
      if (Number.isNaN(combined.getTime())) {
        errors.date = 'Enter a valid date and time.';
      } else {
        isoDateTime = combined.toISOString();
      }
    }

    const parsedPrice = Number(ticketPrice);
    if (ticketPrice.trim() === '' || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      errors.ticketPrice = 'Enter a valid non-negative ticket price.';
    }

    const parsedTotal = Number(totalSeats);
    if (totalSeats.trim() === '' || !Number.isInteger(parsedTotal) || parsedTotal < 1) {
      errors.totalSeats = 'Total seats must be a whole number of at least 1.';
    }

    const parsedAvailable = Number(availableSeats);
    if (
      availableSeats.trim() === '' ||
      !Number.isInteger(parsedAvailable) ||
      parsedAvailable < 0
    ) {
      errors.availableSeats = 'Available seats must be 0 or greater.';
    } else if (!errors.totalSeats && parsedAvailable > parsedTotal) {
      errors.availableSeats = 'Available seats cannot exceed total seats.';
    }

    if (Object.keys(errors).length > 0) {
      return { errors, payload: null };
    }

    return {
      errors: {},
      payload: {
        event_code: trimmedCode,
        name: trimmedName,
        venue: trimmedVenue,
        category: trimmedCategory,
        event_date: isoDateTime,
        ticket_price: Number(parsedPrice.toFixed(2)),
        total_seats: parsedTotal,
        available_seats: parsedAvailable,
      },
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const { errors, payload } = validate();
    if (!payload) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      if (isEditMode) {
        const updated = await updateEvent(numericId, payload);
        setSuccessMessage(`Saved changes to "${updated.name}".`);
      } else {
        const created = await createEvent(payload);
        setSuccessMessage(`Created "${created.name}" (${created.event_code}) and published it to the catalog.`);
        setEventCode('');
        setName('');
        setVenue('');
        setDate('');
        setTicketPrice('');
        setTotalSeats('');
        setAvailableSeats('');
        setAvailableSeatsTouched(false);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setFieldErrors((prev) => ({ ...prev, eventCode: err.message }));
        }
        setFormError(err.message);
      } else {
        setFormError('Unable to save event. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AdminShell>
      <div className="max-w-4xl w-full mx-auto flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              {isEditMode ? 'Edit Event' : 'Create Event'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {isEditMode
                ? 'Update event schedule, pricing, or seat capacity.'
                : 'Publish a new upcoming event to the Verve catalog.'}
            </p>
          </div>
          <Link
            to="/admin/events"
            className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:underline self-start sm:self-auto"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            Back to Manage Events
          </Link>
        </header>

        {isLoadingEvent ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-4">
            <div className="h-10 rounded bg-light-surface-container-low animate-pulse" />
            <div className="h-10 rounded bg-light-surface-container-low animate-pulse" />
            <div className="h-10 rounded bg-light-surface-container-low animate-pulse" />
          </div>
        ) : notFound ? (
          <section
            role="alert"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-10 text-center flex flex-col items-center gap-3 shadow-sm"
          >
            <span className="material-symbols-outlined text-[32px] text-light-error" aria-hidden="true">
              event_busy
            </span>
            <h2 className="font-title text-title-lg text-light-on-surface">Event not found</h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              The requested upcoming event could not be found. It may have been deleted or already passed.
            </p>
            <Link
              to="/admin/events"
              className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors duration-state-change"
            >
              Return to Manage Events
            </Link>
          </section>
        ) : (
          <>
            {successMessage && (
              <div
                role="status"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-light-success-container text-light-on-success-container border border-light-success/20"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="font-body text-body-md">{successMessage}</span>
                </div>
                <Link
                  to="/admin/events"
                  className="font-label text-label-md underline shrink-0"
                >
                  View in Manage Events
                </Link>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 rounded-lg bg-light-error-container text-light-on-error-container border border-light-error/20"
              >
                <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5" aria-hidden="true">
                  error
                </span>
                <span className="font-body text-body-md">{formError}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <FormInput
                    id="f-title"
                    label="Event name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      clearError('name');
                    }}
                    placeholder="e.g., Typography & Motion Intensive"
                    required
                    disabled={isSubmitting}
                    error={fieldErrors.name}
                  />
                </div>

                <FormInput
                  id="f-code"
                  label="Event code"
                  type="text"
                  value={eventCode}
                  onChange={(e) => {
                    setEventCode(e.target.value);
                    clearError('eventCode');
                  }}
                  placeholder="e.g., EVT-2027-001"
                  required
                  disabled={isSubmitting}
                  error={fieldErrors.eventCode}
                />

                <div className="flex flex-col gap-1.5 w-full">
                  <label htmlFor="f-category" className="font-label text-label-md text-light-on-surface">
                    Category
                  </label>
                  <select
                    id="f-category"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      clearError('category');
                    }}
                    disabled={isSubmitting}
                    className="w-full px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary-tint focus:outline-none"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.category && (
                    <span role="alert" className="font-body text-body-sm text-light-error">
                      {fieldErrors.category}
                    </span>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <FormInput
                    id="f-venue"
                    label="Venue & location"
                    type="text"
                    value={venue}
                    onChange={(e) => {
                      setVenue(e.target.value);
                      clearError('venue');
                    }}
                    placeholder="SF Jazz Center, San Francisco"
                    required
                    disabled={isSubmitting}
                    error={fieldErrors.venue}
                  />
                </div>

                <FormInput
                  id="f-date"
                  label="Event date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    clearError('date');
                  }}
                  required
                  disabled={isSubmitting}
                  error={fieldErrors.date}
                />

                <FormInput
                  id="f-time"
                  label="Start time"
                  type="time"
                  value={time}
                  onChange={(e) => {
                    setTime(e.target.value);
                    clearError('time');
                  }}
                  required
                  disabled={isSubmitting}
                  error={fieldErrors.time}
                />

                <FormInput
                  id="f-price"
                  label="Ticket price (USD)"
                  type="number"
                  min={0}
                  step="0.01"
                  value={ticketPrice}
                  onChange={(e) => {
                    setTicketPrice(e.target.value);
                    clearError('ticketPrice');
                  }}
                  placeholder="149.00"
                  required
                  disabled={isSubmitting}
                  className="tabular-nums"
                  error={fieldErrors.ticketPrice}
                />

                <FormInput
                  id="f-seats"
                  label="Total seats"
                  type="number"
                  min={1}
                  step={1}
                  value={totalSeats}
                  onChange={(e) => {
                    const nextTotal = e.target.value;
                    setTotalSeats(nextTotal);
                    if (!isEditMode && !availableSeatsTouched) {
                      setAvailableSeats(nextTotal);
                    }
                    clearError('totalSeats');
                  }}
                  placeholder="200"
                  required
                  disabled={isSubmitting}
                  className="tabular-nums"
                  error={fieldErrors.totalSeats}
                />

                <FormInput
                  id="f-available-seats"
                  label="Available seats"
                  type="number"
                  min={0}
                  step={1}
                  value={availableSeats}
                  onChange={(e) => {
                    setAvailableSeats(e.target.value);
                    setAvailableSeatsTouched(true);
                    clearError('availableSeats');
                  }}
                  placeholder="200"
                  required
                  disabled={isSubmitting}
                  className="tabular-nums"
                  helperText={
                    isEditMode
                      ? 'Must not exceed total seats.'
                      : 'Defaults to total seats unless customized.'
                  }
                  error={fieldErrors.availableSeats}
                />
              </div>

              <footer className="pt-4 border-t border-light-outline-variant flex items-center justify-end gap-3">
                <Link
                  to="/admin/events"
                  className="px-4 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  <span className="font-label text-label-lg">Cancel</span>
                </Link>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="font-label text-label-lg">
                    {isSubmitting
                      ? isEditMode
                        ? 'Saving...'
                        : 'Publishing...'
                      : isEditMode
                        ? 'Save Changes'
                        : 'Publish Event'}
                  </span>
                </button>
              </footer>
            </form>
          </>
        )}
      </div>
    </AdminShell>
  );
}
