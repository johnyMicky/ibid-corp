import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, Input, Select, Spinner, btn } from "../primitives";

const CURRENCIES = ["GBP", "EUR", "USD", "CHF", "CAD", "AUD", "AED", "SGD"];

/** Asks for the balance the client declared when the account was linked. */
export function LinkDialog({ item, currency, busy, onClose, onSubmit }) {
  const { t } = useI18n();
  const [balance, setBalance] = useState("");
  const [code, setCode] = useState(currency || "GBP");

  useEffect(() => {
    setBalance("");
    setCode(currency || "GBP");
  }, [item, currency]);

  const open = Boolean(item);
  const amount = Number(balance);
  const valid = balance === "" || (Number.isFinite(amount) && amount >= 0);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-[19px] font-normal text-navy">
            {t("lk.linkTitle", { name: item?.name || "" })}
          </DialogTitle>
        </DialogHeader>

        <p className="text-[11.5px] leading-relaxed text-navy/50">{t("lk.linkHint")}</p>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("lk.balanceLabel")}>
            <Input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={balance}
              onChange={(event) => setBalance(event.target.value)}
              placeholder="0.00"
            />
          </Field>
          <Field label={t("lk.currencyLabel")}>
            <Select value={code} onChange={(event) => setCode(event.target.value)}>
              {CURRENCIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <DialogFooter className="gap-2">
          <button type="button" onClick={onClose} className={btn.ghost}>
            {t("lk.cancel")}
          </button>
          <button
            type="button"
            disabled={busy || !valid}
            onClick={() => onSubmit({ balance: balance === "" ? undefined : amount, currency: code })}
            className={btn.primary}
          >
            {busy && <Spinner />}
            {busy ? t("lk.saving") : t("lk.save")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}