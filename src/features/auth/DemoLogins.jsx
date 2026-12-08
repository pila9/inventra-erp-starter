import { demoLogins } from "../../config/demoLogins.js";

export function DemoLogins({ onFill }) {
  if (!demoLogins.length) return null;
  return (
    <aside className="demo-login" aria-label="Demo account credentials">
      <div className="demo-login-heading">
        <b>Try a demo account</b>
        <span>Shared demo</span>
      </div>
      <p className="demo-admin-warning" role="alert">
        Administrator access can change all shared demo data, users, permissions, and workspace settings.
      </p>
      {demoLogins.map((account) => (
        <div className="demo-account" key={account.email}>
          <b>{account.label}</b>
          <dl>
            <div>
              <dt>Email</dt>
              <dd>
                <code>{account.email}</code>
              </dd>
            </div>
            <div>
              <dt>Password</dt>
              <dd>
                <code>{account.password}</code>
              </dd>
            </div>
          </dl>
          <button className="secondary-button demo-login-button" type="button" onClick={() => onFill(account)}>
            Fill {account.label.toLowerCase()} login
          </button>
        </div>
      ))}
      <p>Shared public accounts. Changes may be visible to other visitors.</p>
    </aside>
  );
}
