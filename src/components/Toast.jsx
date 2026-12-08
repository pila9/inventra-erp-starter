import { AlertTriangle, Check, X } from "lucide-react";
import { classNames } from "./classNames.js";

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const isError = toast.type === "error";
  const Icon = isError ? AlertTriangle : Check;
  return (
    <div className={classNames("toast", isError && "toast-error")} role={isError ? "alert" : "status"}>
      <Icon size={16} />
      <span>{toast.message}</span>
      <button type="button" aria-label="Dismiss message" onClick={onDismiss}>
        <X size={14} />
      </button>
    </div>
  );
}
