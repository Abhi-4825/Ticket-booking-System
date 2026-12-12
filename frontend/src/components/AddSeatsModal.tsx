import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { addEventSeats } from '../api/events';
import type { EventItem } from '../types/event';

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onSuccess: (updatedEvent: EventItem) => void;
}

export function AddSeatsModal({ event, onClose, onSuccess }: AddSeatsModalProps) {
  const [seatsInput, setSeatsInput] = useState('25');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (event) {
      setSeatsInput('25');
      setValidationError(null);
      setApiError(null);
      setIsSubmitting(false);
    }
  }, [event]);

  useEffect(() => {
    if (!event) {
      return;
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [event, isSubmitting, onClose]);

  if (!event) {
    return null;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!event) {
      return;
    }

    setValidationError(null);
    setApiError(null);

    const parsed = Number(seatsInput.trim());
    if (!seatsInput.trim() || !Number.isInteger(parsed) || parsed <= 0) {
      setValidationError('Enter a positive whole number of seats.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await addEventSeats(event.id, { seats: parsed });
      onSuccess(updated);
    } catch (err) {
      if (err instanceof ApiError) {
        setApiError(err.message);
      } else {
        setApiError('Unable to add seats. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-light-inverse-surface/40"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
        className="relative z-10 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 max-w-md w-full shadow-lg"
      >
        <header className="mb-4">
          <h2 id="add-seats-title" className="font-title text-title-lg text-light-on-surface">
            Add Seats
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
            Add seats for <span className="font-label text-light-on-surface">{event.name}</span>{' '}
            (currently {event.available_seats} of {event.total_seats} available).
          </p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          {apiError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 p-3 rounded bg-light-error-container text-light-on-error-container border border-light-error/20"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <p className="font-body text-body-sm">{apiError}</p>
            </div>
          )}

          <div className="mb-6">
            <label htmlFor="additional-seats-input" className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">
                Additional seats
              </span>
              <input
                id="additional-seats-input"
                type="number"
                min={1}
                step={1}
                value={seatsInput}
                onChange={(e) => {
                  setSeatsInput(e.target.value);
                  if (validationError) setValidationError(null);
                  if (apiError) setApiError(null);
                }}
                disabled={isSubmitting}
                aria-invalid={Boolean(validationError)}
                className={`w-full px-3.5 py-2.5 rounded bg-light-surface-container-lowest border text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary-tint focus:outline-none ${
                  validationError ? 'border-light-error' : 'border-light-outline-variant'
                }`}
              />
              {validationError && (
                <span role="alert" className="font-body text-body-sm text-light-error">
                  {validationError}
                </span>
              )}
            </label>
          </div>

          <footer className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
            >
              <span className="font-label text-label-lg">Cancel</span>
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span className="font-label text-label-lg">
                {isSubmitting ? 'Adding...' : 'Add Seats'}
              </span>
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
