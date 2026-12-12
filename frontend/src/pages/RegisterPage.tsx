import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { registerUser } from '../api/auth';
import { ApiError } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';
import { FormInput } from '../components/FormInput';
import { useAuth } from '../context/AuthContext';
import type { UserProfile } from '../types/auth';

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegistrationForm(
  fullName: string,
  email: string,
  password: string,
  confirmPassword: string
): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim();

  if (!trimmedName) {
    errors.fullName = 'Enter your full name.';
  } else if (trimmedName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (trimmedName.length > 100) {
    errors.fullName = 'Full name must be 100 characters or fewer.';
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function RegisterPage() {
  const { isAuthenticated, isInitializing, user } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdUser, setCreatedUser] = useState<UserProfile | null>(null);

  if (!isInitializing && isAuthenticated) {
    const destination = user?.role === 'admin' ? '/admin' : '/events';
    return <Navigate to={destination} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validateRegistrationForm(fullName, email, password, confirmPassword);
    if (errors.fullName || errors.email || errors.password || errors.confirmPassword) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const registered = await registerUser({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      setCreatedUser(registered);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          setFieldErrors((prev) => ({
            ...prev,
            email: error.message,
          }));
          setFormError(error.message);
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

  function clearFieldError(field: keyof FieldErrors) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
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
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Create your account
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Book curated conferences, workshops, and live performances.
            </p>
          </div>
        </div>

        {/* Registration Card */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 shadow-sm">
          {createdUser ? (
            <div className="flex flex-col gap-5">
              <div
                role="status"
                className="flex items-start gap-2.5 p-3.5 rounded bg-light-success-container text-light-on-success-container border border-light-success/20"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                  check_circle
                </span>
                <div className="flex flex-col gap-1">
                  <p className="font-label text-label-md">Account created</p>
                  <p className="font-body text-body-sm">
                    Welcome, {createdUser.full_name}. Your account ({createdUser.email}) is ready. Sign in to continue.
                  </p>
                </div>
              </div>

              <Link
                to="/login"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
              >
                <span className="font-label text-label-lg">Sign in to your account</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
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

              <FormInput
                id="reg-name"
                label="Full name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearFieldError('fullName');
                }}
                placeholder="Elena Rostova"
                autoComplete="name"
                required
                disabled={isSubmitting}
                error={fieldErrors.fullName}
              />

              <FormInput
                id="reg-email"
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="elena@company.com"
                autoComplete="email"
                required
                disabled={isSubmitting}
                error={fieldErrors.email}
              />

              <FormInput
                id="reg-password"
                label="Password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                required
                disabled={isSubmitting}
                helperText="Use at least 8 characters with one number."
                error={fieldErrors.password}
              />

              <FormInput
                id="reg-confirm"
                label="Confirm password"
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearFieldError('confirmPassword');
                }}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
                disabled={isSubmitting}
                error={fieldErrors.confirmPassword}
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span className="font-label text-label-lg">
                  {isSubmitting ? 'Creating account...' : 'Create account'}
                </span>
              </button>
            </form>
          )}
        </section>

        {/* Footer Navigation */}
        <p className="text-center font-body text-body-md text-light-on-surface-variant">
          <span>Already have an account?</span>
          <Link
            to="/login"
            className="font-label text-label-lg text-light-primary hover:underline ml-1"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
