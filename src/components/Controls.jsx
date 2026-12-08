import { ChevronDown, Search } from "lucide-react";
import { classNames } from "./classNames.js";

export function SearchField({ label, placeholder, value, onChange, iconSize = 17, children }) {
  return (
    <label className="search-field">
      <Search size={iconSize} />
      <input
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {children}
    </label>
  );
}

/** `<option>` elements from a `{ value: label }` object. */
export function Options({ labels }) {
  return Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}

export function SelectFilter({ label, value, onChange, className, children }) {
  return (
    <label className={classNames("select-control", className)}>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}

export function StatusBadge({ status, labels }) {
  return <span className={`order-status ${status.toLowerCase()}`}>{labels[status] || status}</span>;
}
