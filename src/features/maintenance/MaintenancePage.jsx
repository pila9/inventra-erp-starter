import { useEffect } from "react";
import { Check } from "lucide-react";
import { ErrorBanner, FormError, LoadingState } from "../../components/Feedback.jsx";
import { CardHeader, PageHeading } from "../../components/Page.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { defaultAppSettings } from "../settings/useSettings.js";

/** Closes and reopens the online shop. The two values are saved with the other app settings. */
export function MaintenancePage({ settings }) {
  const { data, loading, error, save } = settings;
  const { form, setForm, setField, bind } = useForm(data || defaultAppSettings);
  const { saving, error: formError, run } = useSubmit();

  useEffect(() => {
    if (data) setForm(data);
  }, [data, setForm]);

  const submit = (event) =>
    run(event, () =>
      save({ ...data, maintenanceMode: form.maintenanceMode, maintenanceMessage: form.maintenanceMessage }),
    );

  return (
    <section className="content">
      <PageHeading
        className="settings-heading"
        title="Maintenance"
        badge={data ? (data.maintenanceMode ? "Shop closed" : "Shop open") : "Online shop"}
        description="Close the online shop while you make changes. This admin keeps working."
      />
      {loading && !data ? (
        <LoadingState label="Loading…" />
      ) : error && !data ? (
        <ErrorBanner>{error}</ErrorBanner>
      ) : (
        <form className="production-card settings-card" onSubmit={submit}>
          <CardHeader
            title="Maintenance mode"
            description="Customers see a “back soon” page and cannot place orders. Press Save to apply it."
          />
          <div className="settings-form">
            <label className="maintenance-switch">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(event) => setField("maintenanceMode", event.target.checked)}
              />
              Turn on maintenance mode
            </label>
            <label>
              Message for customers
              <input
                maxLength="300"
                {...bind("maintenanceMessage")}
                placeholder="We are doing some updates. Please come back soon."
              />
            </label>
          </div>
          <FormError message={formError} className="settings-error" />
          <div className="settings-actions">
            <button className="primary-button" type="submit" disabled={saving || loading}>
              {saving ? (
                "Saving…"
              ) : (
                <>
                  <Check size={16} /> Save
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
