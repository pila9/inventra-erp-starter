import { Boxes, LockKeyhole } from "lucide-react";
import { ErrorBanner, FormError, LoadingState } from "../../components/Feedback.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { DemoLogins } from "./DemoLogins.jsx";

function heading(mode) {
  if (mode === "checking") return ["Checking your session", "Please wait while we verify your session."];
  if (mode === "setup") return ["Set up your workspace", "Create the first administrator account to secure your ERP."];
  return ["Welcome back", "Sign in to continue to your workspace."];
}

export function AuthPage({ mode, notice, setupAvailable, startupError, onSubmit, onRetry }) {
  const { form, setForm, bind } = useForm({
    fullName: "",
    email: "",
    password: "",
    passwordConfirm: "",
    setupSecret: "",
  });
  const { saving, error, setError, run } = useSubmit();
  const isSetup = mode === "setup";
  const isChecking = mode === "checking";
  const [title, intro] = heading(mode);

  function submit(event) {
    event.preventDefault();
    const { fullName, setupSecret, email, password, passwordConfirm } = form;
    if (isSetup && password !== passwordConfirm) {
      setError("The passwords do not match.");
      return;
    }
    run(event, () =>
      onSubmit(isSetup ? "setup" : "login", { ...(isSetup ? { fullName, setupSecret } : {}), email, password }),
    );
  }

  function renderBody() {
    if (isChecking) return <LoadingState className="auth-loading" />;
    if (startupError)
      return (
        <ErrorBanner className="auth-error" onRetry={onRetry}>
          {startupError}
        </ErrorBanner>
      );
    return (
      <>
        {!isSetup && (
          <DemoLogins onFill={({ email, password }) => setForm((current) => ({ ...current, email, password }))} />
        )}
        <form className="auth-form" onSubmit={submit}>
          {isSetup && !setupAvailable && (
            <div className="auth-setup-help" role="note">
              <b>Setup secret required</b>
              <span>
                Set <code>AUTH_SETUP_SECRET</code> in the API environment to a random value with at least 32 characters,
                then restart the API.
              </span>
            </div>
          )}
          {isSetup && (
            <>
              <label>
                Your name
                <input required maxLength="120" autoComplete="name" {...bind("fullName")} />
              </label>
              <label>
                One-time setup secret
                <input required type="password" autoComplete="off" {...bind("setupSecret")} />
              </label>
            </>
          )}
          <label>
            Email address
            <input required type="email" maxLength="254" autoComplete="username" {...bind("email")} />
          </label>
          <label>
            Password
            <input
              required
              type="password"
              minLength={isSetup ? 12 : undefined}
              maxLength="128"
              autoComplete={isSetup ? "new-password" : "current-password"}
              {...bind("password")}
            />
          </label>
          {isSetup && (
            <label>
              Confirm password
              <input
                required
                type="password"
                minLength="12"
                maxLength="128"
                autoComplete="new-password"
                {...bind("passwordConfirm")}
              />
            </label>
          )}
          <FormError message={error} />
          <button
            className="primary-button auth-submit"
            type="submit"
            disabled={saving || (isSetup && !setupAvailable)}
          >
            {saving ? "Please wait…" : isSetup ? "Create administrator" : "Sign in"}
          </button>
        </form>
      </>
    );
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark">
            <Boxes size={21} />
          </span>
          <span className="brand-name">Inventra</span>
        </div>
        <span className="auth-icon">
          <LockKeyhole size={21} />
        </span>
        <h1>{title}</h1>
        <p className="auth-intro">{intro}</p>
        {notice && (
          <p className="form-error" role="status">
            {notice}
          </p>
        )}
        {renderBody()}
        {!isSetup && !isChecking && !startupError && (
          <p className="auth-footnote">Contact your workspace administrator if you need help accessing your account.</p>
        )}
      </section>
    </main>
  );
}
