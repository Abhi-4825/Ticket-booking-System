import { useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { deleteEvent } from '../api/events';
import type { EventItem } from '../types/event';

interface DeleteEventModalProps {
  event: EventItem | null;
  onClose: () => void;
  onSuccess: (deletedEventId: number) => void;
}

export function DeleteEventModal({ event, onClose, onSuccess }: DeleteEventModalProps) {
  const [apiError, setApiError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (event) {
      setApiError(null);
      setIsDeleting(false);
    }
  }, [event]);

  useEffect(() => {
    if (!event) {
      return;
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isDeleting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [event, isDeleting, onClose]);

  if (!event) {
    return null;
  }

  async function handleConfirmDelete() {
    if (!event) {
      return;
    }
    setApiError(null);
    setIsDeleting(true);

    try {
      await deleteEvent(event.id);
      onSuccess(event.id);
    } catch (err) {
      if (err instanceof ApiError) {
        setApiError(err.message);
      } else {
        setApiError('Unable to delete event. Please try again.');
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-light-inverse-surface/40"
        onClick={() => !isDeleting && onClose()}
        aria-hidden="true"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-event-title"
        className="relative z-10 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 max-w-md w-full shadow-lg"
      >
        <header className="mb-3">
          <h2 id="delete-event-title" className="font-title text-title-lg text-light-on-surface">
            Delete this event?
          </h2>
        </header>

        <p className="font-body text-body-md text-light-on-surface-variant mb-5">
          Deleting <strong className="text-light-on-surface">{event.name}</strong> will permanently
          remove its listing. Events with existing bookings cannot be deleted.
        </p>

        {apiError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2 p-3 rounded bg-light-error-container text-light-on-error-container border border-light-error/20"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <p className="font-body text-body-sm">{apiError}</p>
          </div>
        )}

        <footer className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
          >
            <span className="font-label text-label-lg">Keep Event</span>
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmDelete()}
            disabled={isDeleting}
            className="px-4 py-2 rounded bg-light-error text-light-on-error hover:opacity-90 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <span className="font-label text-label-lg">
              {isDeleting ? 'Deleting...' : 'Delete Event'}
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
}
