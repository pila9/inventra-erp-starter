import { useEffect } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { ErrorBanner, Footnote, FormError, LoadingState } from "../../components/Feedback.jsx";
import { CardHeader, PageHeading } from "../../components/Page.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { BankAccountsCard } from "./BankAccountsCard.jsx";
import { KhqrCard } from "./KhqrCard.jsx";
import { defaultAppSettings } from "./useSettings.js";

export function SettingsPage({ settings }) {
  const { data, loading, error, save } = settings;
  const { form, setForm, bind } = useForm(data || defaultAppSettings);
  const { saving, error: formError, run } = useSubmit();

  useEffect(() => {
    if (data) setForm(data);
  }, [data, setForm]);

  const submit = (event) =>
    run(event, () => save({ ...form, defaultLowStockThreshold: Number(form.defaultLowStockThreshold) }));

  return (
    <section className="content">
      <PageHeading
        className="settings-heading"
        title="Settings"
        badge="Workspace preferences"
        description="Configure your business profile and default inventory alerts."
      />
      {loading && !data ? (
        <LoadingState label="Loading workspace settings…" />
      ) : error && !data ? (
        <ErrorBanner>{error}</ErrorBanner>
      ) : (
        <>
          {error && <ErrorBanner>Settings could not be refreshed: {error}</ErrorBanner>}
          <form className="production-card settings-card" onSubmit={submit}>
            <CardHeader
              title="Business profile"
              description="These details identify your workspace in the application."
            />
            <div className="settings-form">
              <label>
                Business name
                <input required maxLength="120" {...bind("businessName")} />
              </label>
              <div className="form-grid">
                <label>
                  Contact email
                  <input type="email" maxLength="254" {...bind("contactEmail")} placeholder="name@business.com" />
                </label>
                <label>
                  Phone number
                  <input type="tel" maxLength="40" {...bind("phone")} placeholder="Optional" />
                </label>
              </div>
              <label>
                Business address
                <textarea maxLength="500" rows="3" {...bind("address")} placeholder="Optional" />
              </label>
              <p className="form-hint">Chat links for the online shop. Leave a box empty to hide that button.</p>
              <label>
                Telegram
                <input maxLength="200" {...bind("telegram")} placeholder="@yourshop or +855 12 345 678" />
              </label>
              <label>
                WhatsApp number
                <input type="tel" maxLength="200" {...bind("whatsapp")} placeholder="+855 12 345 678" />
              </label>
              <label>
                Facebook page
                <input maxLength="200" {...bind("facebook")} placeholder="https://facebook.com/yourshop" />
              </label>
            </div>
            <div className="settings-section">
              <div>
                <h2>Inventory preferences</h2>
                <p>The default alert level is used for new products. Updating it does not change existing products.</p>
              </div>
              <label className="threshold-setting">
                Default low-stock threshold
                <input required type="number" min="0" max="2147483647" step="1" {...bind("defaultLowStockThreshold")} />
                <small>
                  Show low-stock alerts when a product reaches this quantity. Individual products can have their own
                  threshold.
                </small>
              </label>
            </div>
            <FormError message={formError} className="settings-error" />
            <div className="settings-actions">
              <button className="primary-button" type="submit" disabled={saving || loading}>
                {saving ? (
                  "Saving…"
                ) : (
                  <>
                    <Check size={16} /> Save settings
                  </>
                )}
              </button>
            </div>
          </form>
          <KhqrCard />
          <BankAccountsCard />
          <Footnote icon={ShieldCheck}>Workspace settings are saved to your database.</Footnote>
        </>
      )}
    </section>
  );
}
