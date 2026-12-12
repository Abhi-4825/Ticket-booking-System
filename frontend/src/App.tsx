import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { AdminEventFormPage } from './pages/AdminEventFormPage';
import { AdminManageEventsPage } from './pages/AdminManageEventsPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { BookingConfirmationPage } from './pages/BookingConfirmationPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { ExploreEventsPage } from './pages/ExploreEventsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

function PagePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <AppShell>
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 shadow-sm flex flex-col gap-3 max-w-xl">
        <h1 className="font-headline text-headline-md text-light-on-surface">{title}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{description}</p>
        <div>
          <Link to="/events" className="font-label text-label-lg text-light-primary hover:underline">
            Back to Explore Events
          </Link>
        </div>
      </section>
    </AppShell>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/events"
            element={
              <ProtectedRoute>
                <ExploreEventsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:eventId"
            element={
              <ProtectedRoute>
                <EventDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/booking-confirmation/:bookingId"
            element={
              <ProtectedRoute>
                <BookingConfirmationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <PagePlaceholder
                  title="My Bookings"
                  description="The My Bookings page will be implemented in a later task."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/events"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminManageEventsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/events/new"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminEventFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/events/:eventId/edit"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminEventFormPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
