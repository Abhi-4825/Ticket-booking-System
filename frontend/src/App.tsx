import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AdminShell } from './components/AdminShell';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { AdminManageEventsPage } from './pages/AdminManageEventsPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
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

function EventDetailsPlaceholder() {
  const { eventId } = useParams<{ eventId: string }>();
  return (
    <PagePlaceholder
      title={`Event #${eventId ?? ''}`}
      description="The Event Details page will be implemented in the next task."
    />
  );
}

function AdminEditEventPlaceholder() {
  const { eventId } = useParams<{ eventId: string }>();
  return (
    <AdminShell>
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 shadow-sm flex flex-col gap-3 max-w-xl">
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Edit Event #{eventId ?? ''}
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          The Create/Edit Event form will be implemented in the next task.
        </p>
        <div>
          <Link
            to="/admin/events"
            className="font-label text-label-lg text-light-primary hover:underline"
          >
            Back to Manage Events
          </Link>
        </div>
      </section>
    </AdminShell>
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
                <EventDetailsPlaceholder />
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
            path="/admin/events/:eventId/edit"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminEditEventPlaceholder />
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
