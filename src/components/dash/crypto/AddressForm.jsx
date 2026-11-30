import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveCryptoAddress } from "@/lib/crypto-fns";
import { ASSET_CODES, assetMeta, networksForAsset, validateAddress } from "@/lib/crypto-assets";
import { useI18n } from "@/lib/i18n";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea, btn } from "../primitives";

const EMPTY = {
  caseId: "",
  asset: "BTC",
  network: "bitcoin",
  address: "",
  label: "",
  purpose: "",
  verificationStatus: "client_reported",
  source: "",
};

export function AddressForm({ open, onOpenChange, cases = [], caseId, initial }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(saveCryptoAddress);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm({
      ...EMPTY,
      caseId: caseId || cases[0]?.id || "",
      ...(initial
        ? {
            caseId: initial.case_id || caseId || "",
            asset: initial.asset || "BTC",
            network: initial.network || "bitcoin",
            address: initial.address || "",
            label: initial.label || "",
            purpose: initial.purpose || "",
            verificationStatus: initial.verification_status || "client_reported",
            source: initial.source || "",
          }
        : {}),
    });
  }, [open, initial, caseId, cases]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client"] });
      queryClient.invalidateQueries({ queryKey: ["crypto-addresses"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      toast.success(t("cr.addressSaved"));
      onOpenChange(false);
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  const setAsset = (asset) => {
    const networks = networksForAsset(asset);
    setForm((current) => ({ ...current, asset, network: networks[0]?.code || "bitcoin" }));
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");
    if (!form.caseId) {
      setError(t("cr.required"));
      return;
    }
    const check = validateAddress(form.network, form.address);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    mutation.mutate({
      id: initial?.id,
      caseId: form.caseId,
      asset: form.asset,
      network: form.network,
      address: check.address,
      label: form.label,
      purpose: form.purpose,
      verificationStatus: form.verificationStatus,
      source: form.source,
    });
  };

  const networks = networksForAsset(form.asset);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? t("cr.editAddress") : t("cr.addAddress")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          {!caseId && (
            <Field label={t("cr.case")} required>
              <Select value={form.caseId} onChange={(event) => setForm({ ...form, caseId: event.target.value })}>
                <option value="">—</option>
                {cases.map((record) => (
                  <option key={record.id} value={record.id}>
                    {record.reference} · {record.title || record.platform || ""}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("cr.asset")}>
              <Select value={form.asset} onChange={(event) => setAsset(event.target.value)}>
                {ASSET_CODES.map((code) => (
                  <option key={code} value={code}>
                    {assetMeta(code).name} ({code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("cr.network")}>
              <Select value={form.network} onChange={(event) => setForm({ ...form, network: event.target.value })}>
                {networks.map((network) => (
                  <option key={network.code} value={network.code}>
                    {network.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label={t("cr.address")} required hint={t("cr.noKeys")}>
            <Input
              value={form.address}
              onChange={(event) => setForm({ ...form, address: event.target.value })}
              placeholder={t("cr.addressPh")}
              className="font-mono"
              autoComplete="off"
              spellCheck={false}
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("cr.label")}>
              <Input value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} />
            </Field>
            <Field label={t("val.verification")}>
              <Select
                value={form.verificationStatus}
                onChange={(event) => setForm({ ...form, verificationStatus: event.target.value })}
              >
                <option value="client_reported">{t("val.clientReported")}</option>
                <option value="documented">{t("val.documented")}</option>
                <option value="verified">{t("val.verified")}</option>
              </Select>
            </Field>
          </div>

          <Field label={t("cr.purpose")}>
            <Textarea
              rows={2}
              value={form.purpose}
              onChange={(event) => setForm({ ...form, purpose: event.target.value })}
            />
          </Field>

          <Field label={t("cr.addressSource")}>
            <Input value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value })} />
          </Field>

          <p className="text-[10px] leading-relaxed text-navy/45">{t("cr.notPayable")}</p>
          {error && <p className="text-[11px] leading-relaxed text-dash-red">{error}</p>}

          <DialogFooter>
            <button type="button" onClick={() => onOpenChange(false)} className={btn.ghost}>
              {t("dash.cancel")}
            </button>
            <button type="submit" disabled={mutation.isPending} className={btn.primary}>
              {mutation.isPending ? t("dash.saving") : t("dash.save")}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}