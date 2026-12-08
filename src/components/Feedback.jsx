import { AlertTriangle } from "lucide-react";
import { classNames } from "./classNames.js";

export function EmptyState({ icon: Icon, iconSize = 27, title, message, className, children }) {
  return (
    <div className={classNames("empty-state", className)}>
      {Icon && <Icon size={iconSize} />}
      <b>{title}</b>
      {message && <p>{message}</p>}
      {children}
    </div>
  );
}

export function LoadingState({ label, className }) {
  return (
    <div className={classNames("empty-state", className)}>
      <span className="spinner" />
      {label && <b>{label}</b>}
    </div>
  );
}

export function ErrorState({ title, message, retryLabel = "Retry", onRetry }) {
  return (
    <EmptyState icon={AlertTriangle} iconSize={25} className="error-state" title={title} message={message}>
      {onRetry && (
        <button className="secondary-button" type="button" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </EmptyState>
  );
}

export function ErrorBanner({ className, onRetry, children }) {
  return (
    <div className={classNames("report-error", className)} role="alert">
      <AlertTriangle size={17} />
      <span>{children}</span>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function FormError({ message, className }) {
  if (!message) return null;
  return (
    <p className={classNames("form-error", className)} role="alert">
      {message}
    </p>
  );
}

/**
 * The loading → error → empty → content sequence used by every list screen.
 * `empty` is `{ icon, title, message }` and is shown when `isEmpty` is true.
 */
export function DataState({ loading, loadingLabel, error, errorTitle, onRetry, isEmpty, empty, children }) {
  if (loading) return <LoadingState label={loadingLabel} />;
  if (error) return <ErrorState title={errorTitle} message={error} onRetry={onRetry} />;
  if (isEmpty) return <EmptyState {...empty} />;
  return children;
}

export function Footnote({ icon: Icon = AlertTriangle, children }) {
  return (
    <p className="inventory-footnote">
      <Icon size={14} /> {children}
    </p>
  );
}
