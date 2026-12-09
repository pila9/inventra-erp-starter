import { useState } from "react";
import { banksApi } from "../../api/index.js";
import { FormError } from "../../components/Feedback.jsx";
import { CardHeader } from "../../components/Page.jsx";
import { useMountEffect } from "../../hooks/useMountEffect.js";
import { useResource } from "../../hooks/useResource.js";
import { useSubmit } from "../../hooks/useSubmit.js";

const banks = ["ABA", "Wing", "ACLEDA"];

/** The accounts online shop customers can send a bank transfer to. */
export function BankAccountsCard() {
  const saved = useResource(banksApi.get);
  const { load, setData } = saved;
  const [edits, setEdits] = useState({});
  const [done, setDone] = useState(false);
  const { saving, error, run } = useSubmit();
  useMountEffect(() => {
    load();
  });

  const canChange = Boolean(saved.data?.canChange);
  const value = (bank, field) =>
    edits[bank]?.[field] ?? saved.data?.accounts.find((account) => account.bank === bank)?.[field] ?? "";

  const bind = (bank, field) => ({
    value: value(bank, field),
    disabled: !canChange,
    onChange: (event) => {
      setDone(false);
      setEdits((current) => ({ ...current, [bank]: { ...current[bank], [field]: event.target.value } }));
    },
  });

  const submit = (event) =>
    run(event, async () => {
      const accounts = banks.map((bank) => ({
        bank,
        accountName: value(bank, "accountName"),
        accountNumber: value(bank, "accountNumber"),
      }));
      setData(await banksApi.save(accounts));
      setEdits({});
      setDone(true);
    });

  return (
    <form className="production-card settings-card" onSubmit={submit}>
      <CardHeader
        title="Bank accounts"
        description="Customers can choose these at checkout. Leave both boxes empty to hide a bank."
      />
      <div className="settings-form">
        {banks.map((bank) => (
          <div className="form-grid" key={bank}>
            <label>
              {bank} account name
              <input maxLength="80" {...bind(bank, "accountName")} />
            </label>
            <label>
              {bank} account number
              <input maxLength="30" inputMode="numeric" {...bind(bank, "accountNumber")} />
            </label>
          </div>
        ))}
        {saved.data && !canChange && <p className="form-hint">Only an admin can change these accounts.</p>}
        {saved.data?.demo && (
          <p className="form-hint">
            Demo logins are on, so any visitor can replace these numbers. The shop tells customers not to send real
            money.
          </p>
        )}
        {done && (
          <p className="form-hint" role="status">
            Bank accounts saved.
          </p>
        )}
      </div>
      <FormError message={error || saved.error} className="settings-error" />
      <div className="settings-actions">
        <button className="primary-button" type="submit" disabled={saving || !canChange}>
          {saving ? "Saving…" : "Save bank accounts"}
        </button>
      </div>
    </form>
  );
}
