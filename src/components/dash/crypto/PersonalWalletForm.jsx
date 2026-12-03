import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { savePersonalWallet } from "@/lib/wallet-fns";
import { ASSET_CODES, assetMeta, networksForAsset, validateAddress } from "@/lib/crypto-assets";
import { useI18n } from "@/lib/i18n";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea, btn } from "../primitives";

const EMPTY = {
  asset: "BTC",
  network: "bitcoin",
  address: "",
  label: "",
  ownershipStatus: "unverified",
  evidence: "",
};

/** Add or correct a client's personal wallet. Ownership is confirmed here, never assumed. */
export function PersonalWalletForm({ open, onOpenChange, clientEmail, initial }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(savePersonalWallet);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm({
      ...EMPTY,
      ...(initial
        ? {
            asset: initial.asset || "BTC",
            network: initial.network || "bitcoin",
            address: initial.address || "",
            label: initial.label || "",
            ownershipStatus: initial.ownership_status || "unverified",
            evidence: initial.evidence || "",
          }
        : {}),
    });
  }, [open, initial]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: (_saved, payload) => {
      queryClient.invalidateQueries({ queryKey: ["personal-wallets"] });
      queryClient.invalidateQueries({ queryKey: ["client"] });
      queryClient.invalidateQueries({ queryKey: ["client-preview"] });
      toast.success(t(payload.ownershipStatus === "pending" ? "pw.savedPending" : "pw.saved"));
      onOpenChange(false);
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  const setAsset = (asset) => {
    const networks = networksForAsset(asset);
    setForm((current) => ({ ...current, asset, network: networks[0]?.code || "bitcoin", address: "" }));
  };

  const check = form.address.trim() ? validateAddress(form.network, form.address) : null;
  const networks = networksForAsset(form.asset);

  const missingEvidence = form.ownershipStatus === "verified" && !form.evidence.trim();
  const submit = (ownershipStatus) => {
    setError("");
    if (!form.address.trim()) {
      setError(t("pw.required"));
      return;
    }
    const validation = validateAddress(form.network, form.address);
    if (!validation.ok) {
      setError(t("pw.invalid"));
      return;
    }
    if (ownershipStatus === "verified" && missingEvidence) {
      setError(t("pw.evidenceHint"));
      return;
    }
    mutation.mutate({
      id: initial?.id,
      clientEmail,
      asset: form.asset,
      network: form.network,
      address: validation.address,
      label: form.label,
      evidence: form.evidence,
      ownershipStatus,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? t("pw.edit") : t("pw.add")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={(event) => {
          event.preventDefault();
          submit(form.ownershipStatus);
        }} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("pw.asset")} required>
              <Select value={form.asset} onChange={(event) => setAsset(event.target.value)}>
                {ASSET_CODES.map((code) => (
                  <option key={code} value={code}>
                    {assetMeta(code).name} ({code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("pw.network")} required>
              <Select
                value={form.network}
                onChange={(event) => setForm({ ...form, network: event.target.value, address: "" })}
              >
                {networks.map((network) => (
                  <option key={network.code} value={network.code}>
                    {network.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label={t("pw.address")} required>
            <Input
              value={form.address}
              onChange={(event) => setForm({ ...form, address: event.target.value })}
              spellCheck={false}
              autoComplete="off"
              className="font-mono text-[11.5px]"
              placeholder="bc1… / 0x… / T…"
            />
            {check && (
              <span
                className={`mt-1 block text-[10.5px] leading-relaxed ${check.ok ? "text-emerald-700" : "text-dash-red"}`}
              >
                {check.ok ? check.address : t("pw.invalid")}
              </span>
            )}
          </Field>

          <Field label={t("pw.label")}>
            <Input
              value={form.label}
              onChange={(event) => setForm({ ...form, label: event.target.value })}
              maxLength={120}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("pw.ownership")} required>
              <Select
                value={form.ownershipStatus}
                onChange={(event) => setForm({ ...form, ownershipStatus: event.target.value })}
              >
                <option value="unverified">{t("pw.status.unverified")}</option>
                <option value="pending">{t("pw.status.pending")}</option>
                <option value="verified">{t("pw.status.verified")}</option>
              </Select>
            </Field>
            <Field label={t("pw.dateAdded")}>
              <Input value={initial?.added_date || ""} disabled placeholder="—" />
            </Field>
          </div>

          <Field label={t("pw.evidence")} hint={t("pw.evidenceHint")}>
            <Textarea
              value={form.evidence}
              onChange={(event) => setForm({ ...form, evidence: event.target.value })}
              maxLength={1000}
            />
          </Field>

          <p className="rounded-[3px] border border-dash-line bg-dash-bg/60 px-3 py-2 text-[10px] leading-relaxed text-navy/45">
            {t("pw.notPayable")}
          </p>

          {error && (
            <p className="rounded-[3px] border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">{error}</p>
          )}

          <DialogFooter className="gap-2 pt-1">
            <button type="button" onClick={() => onOpenChange(false)} className={btn.ghost}>
              {t("dash.cancel")}
            </button>
            {missingEvidence && (
              <button type="button" disabled={mutation.isPending} className={btn.ghost} onClick={() => submit("pending")}>
                {t("pw.savePending")}
              </button>
            )}
            <button type="submit" disabled={mutation.isPending} className={btn.primary}>
              {mutation.isPending ? t("dash.saving") : t("pw.save")}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}