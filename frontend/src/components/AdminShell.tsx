import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function getUserInitials(fullName?: string, email?: string): string {
  if (fullName?.trim()) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email?.trim()) {
    return email.trim().slice(0, 2).toUpperCase();
  }
  return 'A';
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initials = getUserInitials(user?.full_name, user?.email);

  function handleSignOut() {
    signOut();
    setMobileMenuOpen(false);
    navigate('/login', { replace: true });
  }

  function renderAdminNav(onNavigate?: () => void) {
    return (
      <>
        <nav aria-label="Admin Navigation" className="flex flex-col gap-1">
          <NavLink
            to="/admin"
            end
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded transition-colors duration-state-change ${
                isActive
                  ? 'bg-light-primary-tint text-light-on-primary-tint'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
              }`
            }
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              dashboard
            </span>
            <span className="font-label text-label-lg">Overview</span>
          </NavLink>

          <NavLink
            to="/admin/events"
            end
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded transition-colors duration-state-change ${
                isActive
                  ? 'bg-light-primary-tint text-light-on-primary-tint'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
              }`
            }
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              event_note
            </span>
            <span className="font-label text-label-lg">Manage Events</span>
          </NavLink>

          <span
            aria-disabled="true"
            title="Create Event will be available in a future task"
            className="flex items-center justify-between gap-3 px-3 py-2.5 rounded text-light-on-surface-variant/60 cursor-not-allowed select-none"
          >
            <span className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                add_box
              </span>
              <span className="font-label text-label-lg">Create Event</span>
            </span>
            <span className="font-label text-label-sm px-1.5 py-0.5 rounded bg-light-surface-container text-light-on-surface-variant">
              Soon
            </span>
          </span>
        </nav>

        <div className="pt-4 border-t border-light-outline-variant flex flex-col gap-1">
          <span className="px-3 pb-1 font-label text-label-md text-light-on-surface-variant">
            Switch View
          </span>
          <Link
            to="/events"
            onClick={onNavigate}
            className="flex items-center gap-3 px-3 py-2 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              storefront
            </span>
            <span className="font-label text-label-lg">Attendee Storefront</span>
          </Link>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      {/* Mobile Top Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
        <Link to="/admin" className="inline-flex items-center gap-2 text-light-on-surface">
          <span className="w-8 h-8 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              confirmation_number
            </span>
          </span>
          <span className="font-title text-title-lg text-light-on-surface">Verve Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open admin menu"
          className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            menu
          </span>
        </button>
      </header>

      {/* Admin Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 min-h-screen bg-light-surface-container-lowest border-r border-light-outline-variant p-5 justify-between sticky top-0 self-start">
        <div className="flex flex-col gap-8">
          <div className="flex items-center justify-between px-2">
            <Link to="/admin" className="inline-flex items-center gap-2.5 text-light-on-surface">
              <span className="w-8 h-8 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  confirmation_number
                </span>
              </span>
              <span className="font-title text-title-lg text-light-on-surface">Verve</span>
            </Link>
            <span className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-md text-light-on-surface-variant">
              Admin
            </span>
          </div>

          {renderAdminNav()}
        </div>

        <div className="pt-4 border-t border-light-outline-variant">
          <div className="flex items-center justify-between gap-2 p-2 rounded hover:bg-light-surface-container-low transition-colors duration-state-change">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                aria-hidden="true"
                className="w-9 h-9 rounded-full bg-light-primary-tint text-light-on-primary-tint border border-light-outline-variant flex items-center justify-center font-label text-label-md shrink-0"
              >
                {initials}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-sm text-light-on-surface truncate">
                  {user?.full_name ?? 'Admin'}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {user?.email ?? 'Organizer'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="p-1.5 rounded text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Admin Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-light-inverse-surface/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation menu"
            className="relative z-50 w-72 max-w-[85vw] h-full bg-light-surface-container-lowest border-r border-light-outline-variant shadow-lg flex flex-col justify-between p-5"
          >
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-lg text-light-on-surface">Verve Admin</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close admin menu"
                  className="w-8 h-8 rounded border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              {renderAdminNav(() => setMobileMenuOpen(false))}
            </div>

            <div className="pt-4 border-t border-light-outline-variant flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full bg-light-primary-tint text-light-on-primary-tint border border-light-outline-variant flex items-center justify-center font-label text-label-md shrink-0"
                >
                  {initials}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-title-sm text-light-on-surface truncate">
                    {user?.full_name ?? 'Admin'}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                    {user?.email ?? 'Organizer'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="font-label text-label-md text-light-primary hover:underline shrink-0 cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-8 lg:py-10">
        <div className="max-w-6xl mx-auto flex flex-col gap-8">{children}</div>
      </main>
    </div>
  );
}
