import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';
import { FormInput } from '../components/FormInput';
import { useAuth } from '../context/AuthContext';

interface FieldErrors {
  email?: string;
  password?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginForm(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  return errors;
}

export function LoginPage() {
  const { isAuthenticated, isInitializing, user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isInitializing && isAuthenticated) {
    const defaultDestination = user?.role === 'admin' ? '/admin' : '/events';
    const fromState = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
    return <Navigate to={fromState ?? defaultDestination} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validateLoginForm(email, password);
    if (errors.email || errors.password) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const profile = await signIn({
        email: email.trim(),
        password,
      });

      const fromState = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      const destination = fromState ?? (profile.role === 'admin' ? '/admin' : '/events');
      navigate(destination, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          setFormError('Invalid email or password. Please check your credentials and try again.');
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
    if (formError) {
      setFormError(null);
    }
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (formError) {
      setFormError(null);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-light-surface">
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandLogo to="/login" />
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Welcome back</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Sign in to manage your tickets and upcoming events.
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            {/* Inline Form Error Banner */}
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded bg-light-error-container text-light-on-error-container border border-light-error/20"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                  error
                </span>
                <p className="font-body text-body-sm">{formError}</p>
              </div>
            )}

            {/* Email Field */}
            <FormInput
              id="login-email"
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              required
              disabled={isSubmitting}
              error={fieldErrors.email}
            />

            {/* Password Field */}
            <FormInput
              id="login-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              disabled={isSubmitting}
              error={fieldErrors.password}
              labelRight={
                <Link
                  to="/login"
                  onClick={(e) => e.preventDefault()}
                  className="font-label text-label-md text-light-primary hover:underline"
                >
                  Forgot password?
                </Link>
              }
              endAdornment={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 p-1 rounded text-light-on-surface-variant hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              }
            />

            {/* Primary CTA */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span className="font-label text-label-lg">
                {isSubmitting ? 'Signing in...' : 'Sign in'}
              </span>
            </button>
          </form>
        </section>

        {/* Footer Navigation */}
        <p className="text-center font-body text-body-md text-light-on-surface-variant">
          <span>New to Verve?</span>
          <Link
            to="/register"
            className="font-label text-label-lg text-light-primary hover:underline ml-1"
          >
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
