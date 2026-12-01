import { useEffect, useMemo, useState } from "react";
import {
AlertCircle,
CheckCircle2,
Eye,
EyeOff,
Loader2,
LockKeyhole,
Mail,
ShieldCheck,
} from "lucide-react";
import {
Link,
useNavigate,
useSearchParams,
} from "react-router-dom";

import api, { setAuthToken } from "@/services/api";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

function formatRole(role) {
if (!role) {
return "Team member";
}

return String(role)
.replace(/_/g, " ")
.replace(/\b\w/g, (character) =>
character.toUpperCase()
);
}

function formatExpiryDate(value) {
if (!value) {
return "";
}

const date = new Date(value);

if (Number.isNaN(date.getTime())) {
return "";
}

return new Intl.DateTimeFormat(undefined, {
dateStyle: "medium",
timeStyle: "short",
}).format(date);
}

function getApiErrorMessage(error, fallback) {
return (
error?.response?.data?.message ||
error?.message ||
fallback
);
}

export default function AcceptInvitation() {
const navigate = useNavigate();
const [searchParams] = useSearchParams();

const token = searchParams.get("token")?.trim() || "";

const [invitation, setInvitation] =
useState(null);

const [validationLoading, setValidationLoading] =
useState(true);

const [validationError, setValidationError] =
useState("");

const [password, setPassword] =
useState("");

const [confirmPassword, setConfirmPassword] =
useState("");

const [showPassword, setShowPassword] =
useState(false);

const [showConfirmPassword, setShowConfirmPassword] =
useState(false);

const [acceptLoading, setAcceptLoading] =
useState(false);

const [acceptError, setAcceptError] =
useState("");

const [accepted, setAccepted] =
useState(false);

useEffect(() => {
let cancelled = false;

async function validate() {
  if (!token) {
    setValidationError(
      "This invitation link is missing its invitation token."
    );
    setValidationLoading(false);
    return;
  }

  try {
    setValidationLoading(true);
    setValidationError("");

    /*
    |--------------------------------------------------------------------------
    | PUBLIC INVITATION VALIDATION
    |--------------------------------------------------------------------------
    |
    | The backend does not require authentication for this endpoint.
    |
    */

    const response = await api.post(
      "/invitations/validate",
      {
        token,
      }
    );

    const invitationData =
      response?.data?.data?.invitation;

    if (!invitationData) {
      throw new Error(
        "The invitation information could not be loaded."
      );
    }

    if (!cancelled) {
      setInvitation(invitationData);
    }
  } catch (error) {
    console.error(
      "Invitation validation failed:",
      error
    );

    if (!cancelled) {
      setValidationError(
        getApiErrorMessage(
          error,
          "This invitation is invalid or no longer available."
        )
      );
    }
  } finally {
    if (!cancelled) {
      setValidationLoading(false);
    }
  }
}

validate();

return () => {
  cancelled = true;
};

}, [token]);

const passwordRequirements = useMemo(
() => ({
minimumLength:
password.length >= MIN_PASSWORD_LENGTH,

  maximumLength:
    password.length <= MAX_PASSWORD_LENGTH,

  matches:
    Boolean(password) &&
    password === confirmPassword,
}),
[password, confirmPassword]

);

const passwordValid =
passwordRequirements.minimumLength &&
passwordRequirements.maximumLength;

async function handleSubmit(event) {
event.preventDefault();

setAcceptError("");

if (!password) {
  setAcceptError(
    "Please create a password."
  );
  return;
}

if (
  password.length < MIN_PASSWORD_LENGTH
) {
  setAcceptError(
    `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
  );
  return;
}

if (
  password.length > MAX_PASSWORD_LENGTH
) {
  setAcceptError(
    `Password must not exceed ${MAX_PASSWORD_LENGTH} characters.`
  );
  return;
}

if (password !== confirmPassword) {
  setAcceptError(
    "Passwords do not match."
  );
  return;
}

try {
  setAcceptLoading(true);

  const response = await api.post(
    "/invitations/accept",
    {
      token,
      password,
      confirmPassword,
    }
  );

  const data = response?.data?.data;

  if (!data?.token) {
    throw new Error(
      "Your account was activated, but SiteVoxa could not start your session. Please sign in manually."
    );
  }

  setAuthToken(data.token);
  setAccepted(true);

  window.setTimeout(() => {
    window.location.replace("/");
  }, 900);
} catch (error) {
  console.error(
    "Invitation acceptance failed:",
    error
  );

  setAcceptError(
    getApiErrorMessage(
      error,
      "Unable to accept this invitation. Please try again."
    )
  );
} finally {
  setAcceptLoading(false);
}

}

function handleGoToLogin() {
navigate("/login", {
replace: true,
});
}

/*
LOADING
--------------------------------------------------------------------------
*/

if (validationLoading) {
return (
<div className="flex min-h-screen items-center justify-center bg-background px-6">
<div className="flex items-center gap-2 text-sm text-muted-foreground">
<Loader2 className="h-4 w-4 animate-spin" />
Checking your invitation...
</div>
</div>
);
}

/*
INVALID INVITATION
--------------------------------------------------------------------------
*/

if (validationError || !invitation) {
return (
<div className="min-h-screen bg-background">
<div className="grid min-h-screen lg:grid-cols-2">
{/* Brand panel */}

      <div className="relative hidden overflow-hidden bg-primary lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-black/10" />

        <div className="relative z-10 p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-primary shadow-lg">
              <span className="text-lg font-bold">
                BS
              </span>
            </div>

            <div>
              <p className="text-xl font-bold text-white">
                SiteVoxa
              </p>

              <p className="text-sm text-white/70">
                Construction Management
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl p-10 pb-16">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-white/60">
            Invitation
          </p>

          <h1 className="text-4xl font-bold leading-tight text-white xl:text-5xl">
            Join your
            <br />
            SiteVoxa workspace.
          </h1>

          <p className="mt-6 max-w-lg text-base leading-7 text-white/75">
            Connect with your construction
            team, projects, tasks, documents
            and communication in one workspace.
          </p>
        </div>
      </div>

      {/* Error panel */}

      <div className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
              <span className="text-lg font-bold">
                BS
              </span>
            </div>

            <div>
              <p className="text-xl font-bold">
                SiteVoxa
              </p>

              <p className="text-sm text-muted-foreground">
                Construction Management
              </p>
            </div>
          </div>

          <div className="mb-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertCircle className="h-6 w-6" />
            </div>

            <h2 className="text-3xl font-bold tracking-tight">
              Invitation unavailable
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              We couldn't use this invitation
              link.
            </p>
          </div>

          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm leading-6 text-red-700">
            {validationError ||
              "This invitation is invalid or no longer available."}
          </div>

          <button
            type="button"
            onClick={handleGoToLogin}
            className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
          >
            Go to sign in
          </button>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            If you believe this is a mistake,
            contact the company administrator
            who invited you.
          </p>
        </div>
      </div>
    </div>
  </div>
);

}

/*
SUCCESS
--------------------------------------------------------------------------
*/

if (accepted) {
return (
<div className="min-h-screen bg-background">
<div className="grid min-h-screen lg:grid-cols-2">
{/* Brand panel */}

      <div className="relative hidden overflow-hidden bg-primary lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-black/10" />

        <div className="relative z-10 p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-primary shadow-lg">
              <span className="text-lg font-bold">
                BS
              </span>
            </div>

            <div>
              <p className="text-xl font-bold text-white">
                SiteVoxa
              </p>

              <p className="text-sm text-white/70">
                Construction Management
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl p-10 pb-16">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-white/60">
            Welcome to SiteVoxa
          </p>

          <h1 className="text-4xl font-bold leading-tight text-white xl:text-5xl">
            Your workspace
            <br />
            is ready.
          </h1>

          <p className="mt-6 max-w-lg text-base leading-7 text-white/75">
            Your account has been activated and
            you're ready to start working with
            your construction team.
          </p>
        </div>
      </div>

      {/* Success panel */}

      <div className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
              <span className="text-lg font-bold">
                BS
              </span>
            </div>

            <div>
              <p className="text-xl font-bold">
                SiteVoxa
              </p>

              <p className="text-sm text-muted-foreground">
                Construction Management
              </p>
            </div>
          </div>

          <div className="mb-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>

            <h2 className="text-3xl font-bold tracking-tight">
              You're all set
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Your SiteVoxa account has been
              successfully activated.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <p className="font-semibold">
                  {invitation.firstName}{" "}
                  {invitation.lastName}
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  {invitation.email}
                </p>

                <p className="mt-2 text-sm text-muted-foreground">
                  {invitation.company?.name}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoToLogin}
            className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
          >
            Continue to sign in
          </button>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            Sign in using the email address and
            password you just created.
          </p>
        </div>
      </div>
    </div>
  </div>
);

}

/*
INVITATION ACCEPTANCE
--------------------------------------------------------------------------
*/

const expiryText =
formatExpiryDate(invitation.expiresAt);

return (
<div className="min-h-screen bg-background">
<div className="grid min-h-screen lg:grid-cols-2">
{/* =================================================
BRAND PANEL
================================================= */}

    <div className="relative hidden overflow-hidden bg-primary lg:flex lg:flex-col lg:justify-between">
      <div className="absolute inset-0 bg-black/10" />

      <div className="relative z-10 p-10">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-primary shadow-lg">
            <span className="text-lg font-bold">
              BS
            </span>
          </div>

          <div>
            <p className="text-xl font-bold text-white">
              SiteVoxa
            </p>

            <p className="text-sm text-white/70">
              Construction Management
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 max-w-xl p-10 pb-16">
        <p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-white/60">
          You're invited
        </p>

        <h1 className="text-4xl font-bold leading-tight text-white xl:text-5xl">
          Join your team.
          <br />
          Build with confidence.
        </h1>

        <p className="mt-6 max-w-lg text-base leading-7 text-white/75">
          SiteVoxa keeps construction
          projects, teams, tasks, documents and
          communication connected in one
          powerful workspace.
        </p>
      </div>
    </div>

    {/* =================================================
        INVITATION PANEL
    ================================================= */}

    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        {/* Mobile logo */}

        <div className="mb-10 flex items-center gap-3 lg:hidden">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
            <span className="text-lg font-bold">
              BS
            </span>
          </div>

          <div>
            <p className="text-xl font-bold">
              SiteVoxa
            </p>

            <p className="text-sm text-muted-foreground">
              Construction Management
            </p>
          </div>
        </div>

        {/* Heading */}

        <div className="mb-8">
          <h2 className="text-3xl font-bold tracking-tight">
            Accept invitation
          </h2>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Create your password to activate
            your SiteVoxa account.
          </p>
        </div>

        {/* Invitation details */}

        <div className="mb-6 rounded-xl border border-border bg-muted/30 p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <p className="font-semibold">
                {invitation.firstName}{" "}
                {invitation.lastName}
              </p>

              <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {invitation.email}
                </span>
              </div>

              <p className="mt-3 text-sm">
                You've been invited to join{" "}
                <span className="font-semibold">
                  {invitation.company?.name}
                </span>{" "}
                as a{" "}
                <span className="font-semibold">
                  {formatRole(
                    invitation.role?.name
                  )}
                </span>
                .
              </p>

              {expiryText && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Invitation expires{" "}
                  {expiryText}.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Acceptance error */}

        {acceptError && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{acceptError}</span>
          </div>
        )}

        {/* Form */}

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          {/* Password */}

          <div>
            <label
              htmlFor="invitation-password"
              className="mb-2 block text-sm font-medium"
            >
              Create password
            </label>

            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <input
                id="invitation-password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                autoComplete="new-password"
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value
                  )
                }
                placeholder="Create your password"
                disabled={acceptLoading}
                maxLength={MAX_PASSWORD_LENGTH}
                className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-11 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    (current) =>
                      !current
                  )
                }
                disabled={acceptLoading}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground disabled:opacity-50"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <p
              className={`mt-2 text-xs ${
                password.length > 0 &&
                !passwordRequirements.minimumLength
                  ? "text-red-600"
                  : "text-muted-foreground"
              }`}
            >
              Use at least 8 characters.
            </p>
          </div>

          {/* Confirm password */}

          <div>
            <label
              htmlFor="invitation-confirm-password"
              className="mb-2 block text-sm font-medium"
            >
              Confirm password
            </label>

            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <input
                id="invitation-confirm-password"
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(
                    event.target.value
                  )
                }
                placeholder="Confirm your password"
                disabled={acceptLoading}
                maxLength={MAX_PASSWORD_LENGTH}
                className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-11 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(
                    (current) =>
                      !current
                  )
                }
                disabled={acceptLoading}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground disabled:opacity-50"
                aria-label={
                  showConfirmPassword
                    ? "Hide password confirmation"
                    : "Show password confirmation"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {confirmPassword &&
              password !==
                confirmPassword && (
                <p className="mt-2 text-xs text-red-600">
                  Passwords do not match.
                </p>
              )}

            {passwordRequirements.matches && (
              <p className="mt-2 flex items-center gap-1 text-xs text-green-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Passwords match.
              </p>
            )}
          </div>

          {/* Submit */}

          <button
            type="submit"
            disabled={
              acceptLoading ||
              !passwordValid ||
              password !== confirmPassword
            }
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {acceptLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Activating account...
              </>
            ) : (
              "Accept invitation"
            )}
          </button>
        </form>

        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>
            Secure invitation and account setup.
          </span>
        </div>

        <p className="mt-3 text-center text-xs text-muted-foreground">
          Already have a SiteVoxa account?{" "}
          <Link
            to="/login"
            className="font-medium text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  </div>
</div>

);
}