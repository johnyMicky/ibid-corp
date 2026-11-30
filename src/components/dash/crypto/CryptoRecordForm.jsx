import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { saveCryptoAddress, saveCryptoRecord } from "@/lib/crypto-fns";
import {
  RECORD_TYPES,
  decimalsFor,
  fiat,
  networksForAsset,
  quantityFromUsd,
  sanitizeAmount,
  tokenAmount,
  usdFromQuantity,
  validateAddress,
} from "@/lib/crypto-assets";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea, btn, formatDateTime } from "../primitives";
import { AssetIcon } from "./AssetIcon";

const EMPTY = {
  caseId: "",
  asset: "BTC",
  mode: "qty",
  quantity: "",
  usdValue: "",
  recordType: "research",
  description: "",
  internalComment: "",
  transactionDate: "",
  txHash: "",
  evidenceSource: "",
  verificationStatus: "client_reported",
  notes: "",
};

// Research addresses only: recorded as documentation, never a payment target.
const EMPTY_ADDR = {
  enabled: false,
  network: "bitcoin",
  address: "",
  label: "",
  verificationStatus: "documented",
  source: "",
};

/**
 * One entry form for both input methods. The counterpart value is derived on
 * every keystroke from the live market price, never from a stored constant.
 */
export function CryptoRecordForm({ open, onOpenChange, cases = [], rates, caseId, initial, onSaved, onRefreshRates }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(saveCryptoRecord);
  const saveAddress = useServerFn(saveCryptoAddress);
  const [form, setForm] = useState(EMPTY);
  const [addr, setAddr] = useState(EMPTY_ADDR);
  const [error, setError] = useState("");

  const correcting = !!initial;

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm({
      ...EMPTY,
      caseId: initial?.case_id || caseId || cases[0]?.id || "",
      asset: initial?.asset || "BTC",
      quantity: initial ? String(initial.quantity ?? "") : "",
      recordType: initial ? "correction" : "research",
    });
    const startAsset = initial?.asset || "BTC";
    setAddr({ ...EMPTY_ADDR, network: networksForAsset(startAsset)[0]?.code || "bitcoin" });
  }, [open, initial, caseId, cases]);

  const quote = useMemo(
    () => (rates?.assets || []).find((item) => item.code === form.asset) || null,
    [rates, form.asset],
  );
  const price = Number(quote?.usd) || 0;
  const priceReady = price > 0;
  const decimals = decimalsFor(form.asset);

  const derivedUsd = usdFromQuantity(form.quantity, price);
  const derivedQuantity = quantityFromUsd(form.usdValue, price, form.asset);

  const quantity = form.mode === "qty" ? Number(form.quantity) || 0 : derivedQuantity ?? 0;
  const usdValue = form.mode === "qty" ? derivedUsd ?? 0 : Number(form.usdValue) || 0;

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const saved = await save({ data: payload });
      // The documented address is stored beside the record, on the same case.
      if (addr.enabled && addr.address.trim()) {
        await saveAddress({
          data: {
            caseId: payload.caseId,
            asset: payload.asset,
            network: addr.network,
            address: addr.address.trim(),
            label: addr.label,
            verificationStatus: addr.verificationStatus,
            source: addr.source,
          },
        });
      }
      return saved;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crypto-records"] });
      queryClient.invalidateQueries({ queryKey: ["crypto-history"] });
      queryClient.invalidateQueries({ queryKey: ["crypto-addresses"] });
      queryClient.invalidateQueries({ queryKey: ["client"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      toast.success(correcting ? t("cr.correctedOk") : t("cr.savedOk"));
      onOpenChange(false);
      onSaved?.();
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  const switchMode = (mode) => {
    if (mode === form.mode) return;
    if (mode === "usd") {
      setForm((current) => ({
        ...current,
        mode: "usd",
        usdValue: derivedUsd !== null ? String(derivedUsd) : "",
      }));
    } else {
      setForm((current) => ({
        ...current,
        mode: "qty",
        quantity: derivedQuantity !== null ? String(derivedQuantity) : "",
      }));
    }
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");
    if (!form.caseId) {
      setError(t("cr.required"));
      return;
    }
    if (!priceReady) {
      setError(t("cr.priceUnavailable"));
      return;
    }
    if (!(quantity > 0)) {
      setError(t("cr.invalidQuantity"));
      return;
    }
    if (["verified", "confirmed_recovery"].includes(form.verificationStatus) && !form.evidenceSource.trim()) {
      setError(t("val.evidenceRequired"));
      return;
    }
    if (addr.enabled) {
      const check = validateAddress(addr.network, addr.address);
      if (!check.ok) {
        setError(t("cr.addrInvalid"));
        return;
      }
    }
    mutation.mutate({
      caseId: form.caseId,
      asset: form.asset,
      quantity,
      recordType: form.recordType,
      description: form.description,
      internalComment: form.internalComment,
      transactionDate: form.transactionDate,
      txHash: form.txHash,
      evidenceSource: form.evidenceSource,
      verificationStatus: form.verificationStatus,
      notes: form.notes,
      supersedes: correcting ? initial.id : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AssetIcon asset={form.asset} size={22} />
            {correcting ? t("cr.correct") : t("cr.newRecord")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          {correcting && (
            <p className="rounded-[3px] border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10.5px] leading-relaxed text-amber-800">
              {t("cr.correctionHint")} ({initial.public_id || initial.id.slice(-6)})
            </p>
          )}

          <Field label={t("cr.case")} required>
            <Select value={form.caseId} onChange={(event) => setForm({ ...form, caseId: event.target.value })}>
              <option value="">—</option>
              {cases.map((record) => (
                <option key={record.id} value={record.id}>
                  {record.reference} · {record.client_name || record.client_email || record.title || ""}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("cr.asset")}>
              <Select
                value={form.asset}
                onChange={(event) => {
                  const asset = event.target.value;
                  setForm((current) => ({ ...current, asset }));
                  // Networks follow the asset; an address from another chain is cleared.
                  setAddr((current) => ({
                    ...current,
                    network: networksForAsset(asset)[0]?.code || "bitcoin",
                    address: "",
                  }));
                }}
              >
                <option value="BTC">Bitcoin (BTC)</option>
                <option value="ETH">Ethereum (ETH)</option>
                <option value="USDT">Tether (USDT)</option>
              </Select>
            </Field>
            <Field label={t("cr.recordType")}>
              <Select value={form.recordType} onChange={(event) => setForm({ ...form, recordType: event.target.value })}>
                {RECORD_TYPES.filter((type) => type !== "correction").map((type) => (
                  <option key={type} value={type}>
                    {t(`cr.t.${type}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="rounded-[3px] border border-dash-line bg-dash-bg/60 px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <p className="text-[10px] text-navy/50">
                {t("cr.marketPrice")}:{" "}
                <span className="font-semibold text-navy">
                  {priceReady ? `${fiat(price, "USD")} / ${form.asset}` : t("cr.priceUnavailable")}
                </span>
              </p>
              {onRefreshRates && (
                <button
                  type="button"
                  onClick={onRefreshRates}
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-dash-red hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  {t("val.refresh")}
                </button>
              )}
            </div>
            <p className="mt-0.5 text-[9.5px] text-navy/40">
              {quote?.lastUpdated ? `${t("cr.lastUpdate")}: ${formatDateTime(quote.lastUpdated)}` : t("cr.lastUpdate")}
              {rates?.source ? ` · ${rates.source}` : ""}
            </p>
            {rates?.stale && priceReady && (
              <p className="mt-1 flex items-center gap-1.5 text-[9.5px] text-amber-700">
                <AlertTriangle className="h-3 w-3" />
                {t("cr.stale")}
              </p>
            )}
          </div>

          <div className="flex gap-1.5">
            {[
              { code: "qty", label: t("cr.modeQty") },
              { code: "usd", label: t("cr.modeUsd") },
            ].map((option) => (
              <button
                key={option.code}
                type="button"
                onClick={() => switchMode(option.code)}
                className={cn(
                  "rounded-[3px] border px-2.5 py-1.5 text-[11px] transition",
                  form.mode === option.code
                    ? "border-dash-red bg-dash-red/5 text-dash-red"
                    : "border-dash-line text-navy/55 hover:border-navy/25",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {form.mode === "qty" ? (
              <Field label={t("cr.quantity")} required hint={`${t("cr.decimalsHint")}: ${decimals}`}>
                <Input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={form.quantity}
                  onChange={(event) => setForm({ ...form, quantity: sanitizeAmount(event.target.value) })}
                  placeholder="0.10000000"
                />
              </Field>
            ) : (
              <Field label={t("cr.usdValue")} required>
                <Input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={form.usdValue}
                  onChange={(event) => setForm({ ...form, usdValue: sanitizeAmount(event.target.value) })}
                  placeholder="1000.00"
                />
              </Field>
            )}

            <div className="rounded-[3px] border border-dash-red/30 bg-dash-red/[0.03] px-3 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                {form.mode === "qty" ? t("cr.usdValue") : t("cr.quantity")}
              </p>
              <p className="mt-1 break-all font-mono text-[13px] text-navy">
                {!priceReady
                  ? "—"
                  : form.mode === "qty"
                    ? fiat(usdValue, "USD")
                    : `${tokenAmount(derivedQuantity, decimals)} ${form.asset}`}
              </p>
              <p className="mt-0.5 text-[9px] leading-relaxed text-navy/35">
                {priceReady ? t("cr.calcHint") : t("cr.priceUnavailableHint")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("cr.transactionDate")}>
              <Input
                type="date"
                value={form.transactionDate}
                onChange={(event) => setForm({ ...form, transactionDate: event.target.value })}
              />
            </Field>
            <Field label={t("val.verification")}>
              <Select
                value={form.verificationStatus}
                onChange={(event) => setForm({ ...form, verificationStatus: event.target.value })}
              >
                <option value="client_reported">{t("val.clientReported")}</option>
                <option value="documented">{t("val.documented")}</option>
                <option value="verified">{t("val.verified")}</option>
                <option value="confirmed_recovery">{t("val.confirmed")}</option>
              </Select>
            </Field>
          </div>

          <Field label={t("cr.description")}>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder={t("cr.descriptionPh")}
            />
          </Field>

          <Field label={t("cr.internal")}>
            <Textarea
              rows={2}
              value={form.internalComment}
              onChange={(event) => setForm({ ...form, internalComment: event.target.value })}
              placeholder={t("cr.internalPh")}
            />
          </Field>

          <Field label={t("cr.hash")}>
            <Input
              value={form.txHash}
              onChange={(event) => setForm({ ...form, txHash: event.target.value })}
              placeholder={t("cr.hashPh")}
              className="font-mono"
            />
          </Field>

          <Field label={t("cr.evidence")}>
            <Input
              value={form.evidenceSource}
              onChange={(event) => setForm({ ...form, evidenceSource: event.target.value })}
              placeholder={t("cr.evidencePh")}
            />
          </Field>

          <Field label={t("val.notes")}>
            <Textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          </Field>

          <div className="rounded-[3px] border border-dash-line">
            <label className="flex cursor-pointer items-start gap-2 px-3 py-2.5">
              <input
                type="checkbox"
                checked={addr.enabled}
                onChange={(event) => setAddr({ ...addr, enabled: event.target.checked })}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[hsl(var(--dash-red))]"
              />
              <span>
                <span className="block text-[11px] font-semibold text-navy">{t("cr.addrSection")}</span>
                <span className="mt-0.5 block text-[10px] leading-relaxed text-navy/45">{t("cr.notPayable")}</span>
              </span>
            </label>

            {addr.enabled && (
              <div className="space-y-3 border-t border-dash-line p-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label={t("cr.network")}>
                    <Select
                      value={addr.network}
                      onChange={(event) => setAddr({ ...addr, network: event.target.value, address: "" })}
                    >
                      {networksForAsset(form.asset).map((network) => (
                        <option key={network.code} value={network.code}>
                          {network.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t("cr.label")}>
                    <Input value={addr.label} onChange={(event) => setAddr({ ...addr, label: event.target.value })} />
                  </Field>
                </div>

                <Field label={t("cr.address")} hint={t("cr.noKeys")}>
                  <Input
                    value={addr.address}
                    onChange={(event) => setAddr({ ...addr, address: event.target.value })}
                    placeholder={t("cr.addressPh")}
                    className="font-mono"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </Field>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label={t("val.verification")}>
                    <Select
                      value={addr.verificationStatus}
                      onChange={(event) => setAddr({ ...addr, verificationStatus: event.target.value })}
                    >
                      <option value="client_reported">{t("val.clientReported")}</option>
                      <option value="documented">{t("val.documented")}</option>
                      <option value="verified">{t("val.verified")}</option>
                    </Select>
                  </Field>
                  <Field label={t("cr.addressSource")}>
                    <Input
                      value={addr.source}
                      onChange={(event) => setAddr({ ...addr, source: event.target.value })}
                      placeholder={t("cr.evidencePh")}
                    />
                  </Field>
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-[11px] leading-relaxed text-dash-red">{error}</p>}

          <DialogFooter className="sticky bottom-0 -mx-4 flex-row items-center justify-end gap-2 border-t border-dash-line bg-white px-4 py-3 sm:-mx-6 sm:px-6">
            <button type="button" onClick={() => onOpenChange(false)} className={btn.ghost}>
              {t("dash.cancel")}
            </button>
            <button type="submit" disabled={mutation.isPending || !priceReady} className={btn.primary}>
              {mutation.isPending ? t("dash.saving") : t("val.save")}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}