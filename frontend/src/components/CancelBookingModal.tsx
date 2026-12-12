import { useEffect, useState } from 'react';
import { cancelBooking } from '../api/bookings';
import { ApiError } from '../api/client';
import type { BookingResponse } from '../types/booking';

interface CancelBookingModalProps {
  booking: BookingResponse | null;
  eventName: string;
  onClose: () => void;
  onSuccess: (updatedBooking: BookingResponse) => void;
}

export function CancelBookingModal({
  booking,
  eventName,
  onClose,
  onSuccess,
}: CancelBookingModalProps) {
  const [apiError, setApiError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    if (booking) {
      setApiError(null);
      setIsCancelling(false);
    }
  }, [booking]);

  useEffect(() => {
    if (!booking) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isCancelling) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [booking, isCancelling, onClose]);

  if (!booking) {
    return null;
  }

  async function handleConfirmCancel() {
    if (!booking) return;
    setApiError(null);
    setIsCancelling(true);

    try {
      const updated = await cancelBooking(booking.id);
      onSuccess(updated);
    } catch (err) {
      if (err instanceof ApiError) {
        setApiError(err.message);
      } else {
        setApiError('Unable to cancel booking. Please try again.');
      }
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-light-inverse-surface/40"
        onClick={() => !isCancelling && onClose()}
        aria-hidden="true"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cancel-dialog-title"
        aria-describedby="cancel-dialog-body"
        className="relative z-10 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 max-w-md w-full shadow-lg"
      >
        <header className="flex items-start justify-between gap-4 mb-3">
          <h2 id="cancel-dialog-title" className="font-title text-title-lg text-light-on-surface">
            Cancel this booking?
          </h2>
        </header>

        <div id="cancel-dialog-body" className="mb-5">
          <p className="font-body text-body-md text-light-on-surface-variant">
            Cancelling your booking for{' '}
            <strong className="text-light-on-surface">{eventName}</strong> will release your{' '}
            {booking.ticket_count} {booking.ticket_count === 1 ? 'seat' : 'seats'}. Cancellations
            are allowed only before the event starts and cannot be undone.
          </p>
        </div>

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
            disabled={isCancelling}
            className="px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
          >
            <span className="font-label text-label-lg">Keep Booking</span>
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmCancel()}
            disabled={isCancelling}
            className="px-4 py-2 rounded bg-light-error text-light-on-error hover:opacity-90 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <span className="font-label text-label-lg">
              {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
}
