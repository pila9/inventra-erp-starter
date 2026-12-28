import { ShieldCheck } from "lucide-react";
import { Footnote } from "../../components/Feedback.jsx";
import { PageHeading } from "../../components/Page.jsx";

/** A Settings sub-page for one way of getting paid. The card loads and saves its own data. */
export function PaymentSettingsPage({ title, card }) {
  return (
    <section className="content">
      <PageHeading
        className="settings-heading"
        title={title}
        badge="Settings"
        description="How customers of the online shop pay you."
      />
      {card}
      <Footnote icon={ShieldCheck}>Workspace settings are saved to your database.</Footnote>
    </section>
  );
}
