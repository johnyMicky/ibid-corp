import { applicationClient } from "@/api/applicationClient";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, RefreshCw, Sparkles } from "lucide-react";
import { nextCaseReference, previewTradingPlan, saveCryptoAddress, saveCryptoRecord } from "@/lib/crypto-fns";
import { generateRecordDescription } from "@/lib/record-ai-fns";
import { CRYPTO_CATALOG } from "@/lib/crypto-catalog";
import { EXCHANGES, WALLET_PROVIDERS, banksFor, exchangesFor } from "@/lib/institutions";
import {
  FORM_RECORD_TYPES,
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
import { CheckboxPicker } from "@/components/forms/CheckboxPicker";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { AssetIcon } from "./AssetIcon";
import { ConnectedAccounts } from "./ConnectedAccounts";
import { TradingPreviewDialog } from "./TradingPreviewDialog";

const EMPTY = {
  caseId: "",
  company: "",
  asset: "BTC",
  mode: "qty",
  quantity: "",
  usdValue: "",
  recordType: "research",
  country: "",
  banks: [],
  exchanges: [],
  lostAmount: "",
  targetAmount: "",
  confirmedAmount: "",
  departmentConfirmed: false,
  unconfirmedProfit: "",
  transactionEndDate: "",
  description: "",
  internalComment: "",
  transactionDate: "",
  txHash: "",
  evidenceSource: "",
  verificationStatus: "unconfirmed",
  notes: "",
};

const VERIFICATION_LABELS = {
  confirmed: "Confirmed",
  unconfirmed: "UnConfirmed",
  under_investigation: "Under Investigation",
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
export function CryptoRecordForm({
  open,
  onOpenChange,
  cases = [],
  rates,
  caseId,
  clientEmail,
  clientCountry,
  initial,
  fixedCase,
  onSaved,
  onRefreshRates,
}) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(saveCryptoRecord);
  const saveAddress = useServerFn(saveCryptoAddress);
  const fetchNextReference = useServerFn(nextCaseReference);
  const generateFn = useServerFn(generateRecordDescription);
  const buildPlan = useServerFn(previewTradingPlan);
  const [form, setForm] = useState(EMPTY);
  const [addr, setAddr] = useState(EMPTY_ADDR);
  const [evidenceFile, setEvidenceFile] = useState(null);
  useEffect(() => { if (!open) setEvidenceFile(null); }, [open]);
  const [error, setError] = useState("");
  // The statement built for these balances and this period, shown before
  // anything is written. The record is stored only once the desk confirms it.
  const [preview, setPreview] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const correcting = !!initial;
  // A first research entry documents what the client lost. The target amount and
  // the trading activity are added later, from the saved record.
  const isResearch = form.recordType === "research";
  // Trading records are documented by their balances and their period, so the
  // token quantity follows from the starting balance instead of being typed.
  const isTrading = form.recordType === "trading";
  // A withdrawal/deposit record documents one movement of one amount, so it asks
  // for that amount and its period only, and carries the history of the amount.
  const isMovement = form.recordType === "deposit_withdrawal";
  const showsConfirmedAmount = isResearch || isTrading || correcting;
  const needsBalance = isResearch || isTrading;

  // A record can be filed into one of the client's existing cases, which is then
  // fixed for the whole form.
  const fixedCaseId = fixedCase?.id || "";
  // Opened from a client file, the record opens its own case, so the number is
  // shown before saving instead of being picked from a list.
  const autoCase = !!clientEmail && !correcting && !fixedCaseId;
  const nextReference = useQuery({
    queryKey: ["next-case-reference"],
    queryFn: () => fetchNextReference({ data: {} }),
    enabled: open && autoCase,
    staleTime: 0,
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    setAmountDraft({});
    setPreview(null);
    setPreviewOpen(false);
    setForm({
      ...EMPTY,
      caseId: autoCase ? "" : initial?.case_id || fixedCaseId || caseId || cases[0]?.id || "",
      company: initial?.company || "",
      asset: initial?.asset || "BTC",
      quantity: initial ? String(initial.quantity ?? "") : "",
      recordType: initial ? "correction" : "research",
      // The client's own country decides which banks and exchanges are offered.
      country: clientCountry || "",
      banks: initial?.bank ? String(initial.bank).split(",").map((item) => item.trim()).filter(Boolean) : [],
      exchanges: initial?.exchange ? String(initial.exchange).split(",").map((item) => item.trim()).filter(Boolean) : [],
      lostAmount: initial?.lost_amount ? String(initial.lost_amount) : "",
      confirmedAmount: initial?.confirmed_amount ? String(initial.confirmed_amount) : "",
      transactionDate: initial?.transaction_date || "",
      description: initial?.description || "",
      internalComment: initial?.internal_comment || "",
      evidenceSource: initial?.evidence_source || "",
      txHash: initial?.tx_hash || "",
      notes: initial?.notes || "",
      targetAmount: initial?.target_amount ? String(initial.target_amount) : "",
      unconfirmedProfit: initial?.unconfirmed_profit ? String(initial.unconfirmed_profit) : "",
      transactionEndDate: initial?.transaction_end_date || "",
      verificationStatus: initial?.verification_status || "unconfirmed",
    });
    const startAsset = initial?.asset || "BTC";
    setAddr({ ...EMPTY_ADDR, network: networksForAsset(startAsset)[0]?.code || "bitcoin" });
  }, [open, initial, caseId, cases, autoCase, fixedCaseId, clientCountry]);

  // Only the institutions that serve the record's country are offered; cold
  // wallets are listed beside the exchanges.
  const bankOptions = useMemo(() => banksFor(form.country).banks, [form.country]);
  const exchangeOptions = useMemo(
    () => [
      ...(form.country ? exchangesFor(form.country) : EXCHANGES).map((item) => item.name),
      ...WALLET_PROVIDERS.map((item) => item.name),
    ],
    [form.country],
  );

  // The institutions picked above, listed as the accounts the record is tied to.
  const connectedAccounts = useMemo(
    () => [
      ...form.banks.map((name) => ({ name, kind: "bank" })),
      ...form.exchanges.map((name) => ({
        name,
        kind: WALLET_PROVIDERS.some((wallet) => wallet.name === name) ? "wallet" : "exchange",
      })),
    ],
    [form.banks, form.exchanges],
  );

  const quote = useMemo(
    () => (rates?.assets || []).find((item) => item.code === form.asset) || null,
    [rates, form.asset],
  );
  const price = Number(quote?.usd) || 0;
  const priceReady = price > 0;
  const decimals = decimalsFor(form.asset);

  // The fiat amounts are recorded in USD; the chosen country's currency is shown
  // beside them, converted from the same live market data.
  const localCurrency = banksFor(form.country).currency || "USD";
  const localRate = useMemo(() => {
    const usdt = (rates?.assets || []).find((item) => item.code === "USDT") || {};
    const usd = Number(usdt.usd) || 0;
    if (!(usd > 0)) return 0;
    const perUsd = { EUR: Number(usdt.eur) / usd, GBP: Number(usdt.gbp) / usd };
    return perUsd[localCurrency] || 0;
  }, [rates, localCurrency]);
  // The country's own currency leads the two amount fields; the record itself is
  // still stored in USD, shown beside the field.
  const hasLocalRate = localCurrency !== "USD" && localRate > 0;
  const amountCurrency = hasLocalRate ? localCurrency : "USD";
  const round2 = (value) => Math.round(value * 100) / 100;
  const toDisplay = (usd) => {
    const value = Number(usd) || 0;
    if (!value) return "";
    return String(hasLocalRate ? round2(value * localRate) : value);
  };
  const toUsd = (input) => {
    if (!hasLocalRate) return input;
    const value = Number(input) || 0;
    return value ? String(round2(value / localRate)) : "";
  };
  const [amountDraft, setAmountDraft] = useState({});
  const displayAmount = (field) => amountDraft[field]?.currency === amountCurrency
    ? amountDraft[field].value : toDisplay(form[field]);
  const editAmount = (field, entered) => {
    const value = sanitizeAmount(entered);
    setAmountDraft((current) => ({ ...current, [field]: { currency: amountCurrency, value } }));
    setForm((current) => ({
      ...current,
      [field]: toUsd(value),
      ...(field === "confirmedAmount" && { departmentConfirmed: false }),
    }));
  };
  const usdSide = (usd) => {
    const value = Number(usd) || 0;
    return hasLocalRate && value ? `${fiat(value, "USD")} (USD)` : "";
  };

  // Writes the client-facing description from the details already entered.
  const generateDescription = useMutation({
    mutationFn: () =>
      generateFn({
        data: {
          asset: form.asset,
          recordType: form.recordType,
          banks: form.banks.join(", "),
          exchanges: form.exchanges.join(", "),
          lostUsd: Number(form.lostAmount) || 0,
          targetUsd: Number(form.targetAmount) || 0,
          localCurrency: amountCurrency,
          lostLocal: hasLocalRate ? Number(toDisplay(form.lostAmount)) || 0 : undefined,
          targetLocal: hasLocalRate ? Number(toDisplay(form.targetAmount)) || 0 : undefined,
          dateFrom: form.transactionDate,
          dateTo: form.transactionEndDate,
          verification: VERIFICATION_LABELS[form.verificationStatus] || form.verificationStatus,
        },
      }),
    onSuccess: (result) => setForm({ ...form, description: result?.text || form.description }),
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const derivedUsd = usdFromQuantity(form.quantity, price);
  const derivedQuantity = quantityFromUsd(form.usdValue, price, form.asset);

  const quantity = form.mode === "qty" ? Number(form.quantity) || 0 : derivedQuantity ?? 0;
  const usdValue = form.mode === "qty" ? derivedUsd ?? 0 : Number(form.usdValue) || 0;

  // A first research entry is documented by the amount the client lost, so its
  // token quantity follows from that amount at the live market price.
  const lostUsd = Number(form.lostAmount) || 0;
  const recordQuantity =
    needsBalance || isMovement ? (priceReady && lostUsd > 0 ? lostUsd / price : 0) : quantity;

  // The movement this record documents: the amount arriving on the first day of
  // the period. Nothing is simulated, so the history is the amount itself.
  const movementHistory = (() => {
    const amount = Number(form.lostAmount) || 0;
    if (!(amount > 0) || !priceReady) return [];
    return [
      {
        at: form.transactionDate || form.transactionEndDate,
        type: "deposit",
        price,
        quantity: Math.round((amount / price) * 1e8) / 1e8,
        value: amount,
        profit: 0,
      },
    ];
  })();

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const evidence = evidenceFile ? await applicationClient.integrations.Core.UploadPrivateFile({ file: evidenceFile }) : null;
      const saved = await save({ data: { ...payload, evidenceUri: evidence?.file_uri } });
      // The documented address is stored beside the record, on the same case.
      if (addr.enabled && addr.address.trim()) {
        await saveAddress({
          data: {
            caseId: saved.case_id || payload.caseId,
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
      queryClient.invalidateQueries({ queryKey: ["case-ledger"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      queryClient.invalidateQueries({ queryKey: ["client-preview"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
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

  // What the record is saved with: the plain save and the trading history
  // generation both start from these exact values.
  const buildPayload = () => ({
    caseId: autoCase ? undefined : form.caseId,
    caseReference: autoCase ? nextReference.data?.reference : undefined,
    clientEmail: autoCase ? clientEmail : undefined,
    company: form.company.trim(),
    asset: form.asset,
    quantity: recordQuantity,
    recordType: form.recordType,
    bank: form.banks.join(", "),
    exchange: form.exchanges.join(", "),
    lostAmount: Number(form.lostAmount) || 0,
    targetAmount: isMovement ? 0 : Number(form.targetAmount) || 0,
    confirmedAmount: showsConfirmedAmount ? Number(form.confirmedAmount) || 0 : 0,
    departmentConfirmed: showsConfirmedAmount && form.departmentConfirmed ? true : undefined,
    unconfirmedProfit: isMovement ? 0 : Number(form.unconfirmedProfit) || 0,
    // A withdrawal/deposit record carries the history of its own amount.
    tradingHistory: isMovement ? movementHistory : [],
    description: form.description,
    internalComment: form.internalComment,
    transactionDate: form.transactionDate,
    transactionEndDate: form.transactionEndDate,
    txHash: form.txHash,
    evidenceSource: form.evidenceSource,
    // A first research entry always starts under research.
    verificationStatus: isResearch ? "under_investigation" : form.verificationStatus,
    notes: form.notes,
    supersedes: correcting ? initial.id : undefined,
  });

  const valid = () => {
    setError("");
    if (!autoCase && !form.caseId) {
      setError(t("cr.required"));
      return false;
    }
    if (!priceReady) {
      setError(t("cr.priceUnavailable"));
      return false;
    }
    if ((needsBalance || isMovement) && !(lostUsd > 0)) {
      setError(t("cr.lostRequired"));
      return false;
    }
    if (isMovement && (!form.transactionDate || !form.transactionEndDate)) {
      setError(t("cr.periodRequired"));
      return false;
    }
    if (!(recordQuantity > 0)) {
      setError(t("cr.invalidQuantity"));
      return false;
    }
    if (showsConfirmedAmount && Number(form.confirmedAmount) > 0 && !form.departmentConfirmed) {
      setError(t("cr.departmentConfirmed"));
      return false;
    }
    if (["verified", "confirmed_recovery"].includes(form.verificationStatus) && (!form.evidenceSource.trim() || !evidenceFile)) {
      setError(t("val.evidenceRequired"));
      return false;
    }
    if (addr.enabled) {
      const check = validateAddress(addr.network, addr.address);
      if (!check.ok) {
        setError(t("cr.addrInvalid"));
        return false;
      }
    }
    return true;
  };

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["crypto-records"] });
    queryClient.invalidateQueries({ queryKey: ["crypto-history"] });
    queryClient.invalidateQueries({ queryKey: ["client"] });
    queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    queryClient.invalidateQueries({ queryKey: ["workspace"] });
    queryClient.invalidateQueries({ queryKey: ["client-preview"] });
    queryClient.invalidateQueries({ queryKey: ["accounts"] });
  };

  // The activity is built from this crypto's own price movement and shown as a
  // statement before anything is written.
  const buildPreview = useMutation({
    mutationFn: () =>
      buildPlan({
        data: {
          asset: form.asset,
          lostAmount: Number(form.lostAmount) || 0,
          targetAmount: Number(form.targetAmount) || 0,
          from: form.transactionDate,
          to: form.transactionEndDate,
        },
      }),
    onSuccess: (result) => {
      // The statement carries the case and client it will be stored against.
      const chosen = cases.find((item) => item.id === form.caseId);
      setPreview({
        ...result,
        clientEmail: clientEmail || chosen?.client_email,
        caseReference: autoCase ? nextReference.data?.reference : chosen?.reference,
        generatedAt: new Date().toISOString(),
      });
      setPreviewOpen(true);
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  // Only here is the record written, with the exact activity that was approved.
  const savePreview = useMutation({
    mutationFn: async () => {
      const evidence = evidenceFile ? await applicationClient.integrations.Core.UploadPrivateFile({ file: evidenceFile }) : null;
      return save({
        data: {
          ...buildPayload(),
          evidenceUri: evidence?.file_uri,
          targetAmount: preview.capped ? preview.endValue : Number(form.targetAmount) || 0,
          tradingHistory: preview.rows,
          transactionDate: preview.from,
          transactionEndDate: preview.to,
        },
      });
    },
    onSuccess: () => {
      refreshAll();
      setPreviewOpen(false);
      toast.success(t("cr.historySaved"));
      onOpenChange(false);
      onSaved?.();
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  const allowsTradingSimulation = Boolean((fixedCase || cases.find((item) => item.id === form.caseId))?.is_demo);

  const autoGenerate = () => {
    if (!valid()) return;
    setError("");
    if (!isTrading) {
      generateDescription.mutate();
      return;
    }
    if (!(Number(form.targetAmount) > Number(form.lostAmount))) {
      setError(t("cr.targetAbove"));
      return;
    }
    if (!form.transactionDate || !form.transactionEndDate) {
      setError(t("cr.periodRequired"));
      return;
    }
    buildPreview.mutate();
  };

  const submit = (event) => {
    event.preventDefault();
    if (!valid()) return;
    mutation.mutate(buildPayload());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AssetIcon asset={form.asset} size={22} />
            {correcting ? t("cr.editRecord") : t("cr.newRecord")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          {correcting && (
            <p className="rounded-[3px] border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10.5px] leading-relaxed text-amber-800">
              {t("cr.correctionHint")} ({initial.public_id || initial.id.slice(-6)})
            </p>
          )}

          {autoCase ? (
            <Field label={t("cr.caseId")} hint={t("cr.caseIdHint")}>
              <Input
                value={nextReference.data?.reference || "…"}
                readOnly
                disabled
                className="font-mono tracking-wide"
              />
            </Field>
          ) : fixedCaseId ? (
            <Field label={t("cr.case")} hint={fixedCase?.title || undefined}>
              <Input
                value={fixedCase?.reference || fixedCaseId}
                readOnly
                disabled
                className="font-mono tracking-wide"
              />
            </Field>
          ) : (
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
          )}

          {/* The company the record happened with: it names the case it opens. */}
          <Field label={t("cr.company")} hint={t("cr.companyHint")}>
            <Input
              value={form.company}
              onChange={(event) => setForm({ ...form, company: event.target.value })}
              placeholder={t("cr.companyPh")}
            />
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
                {CRYPTO_CATALOG.map((coin) => (
                  <option key={coin.code} value={coin.code}>
                    {coin.name} ({coin.code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("cr.recordType")}>
              <Select value={form.recordType} onChange={(event) => setForm({ ...form, recordType: event.target.value })}>
                {FORM_RECORD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`cr.t.${type}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label={t("cr.country")} hint={t("cr.countryHint")}>
            <CountrySelect
              compact
              value={form.country}
              onChange={(code) =>
                // A different country brings its own banks and exchanges.
                setForm((current) => ({ ...current, country: code, banks: [], exchanges: [] }))
              }
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CheckboxPicker
              label={t("cr.bank")}
              options={bankOptions}
              value={form.banks}
              onChange={(banks) => setForm({ ...form, banks })}
              placeholder={t("cr.searchBank")}
            />
            <CheckboxPicker
              label={t("cr.exchangeWallet")}
              options={exchangeOptions}
              value={form.exchanges}
              onChange={(exchanges) => setForm({ ...form, exchanges })}
              placeholder={t("cr.searchExchange")}
            />
          </div>

          <ConnectedAccounts items={connectedAccounts} />

          {isMovement ? (
            <Field
              label={`${t("cr.amount")} (${amountCurrency})`}
              required
              hint={usdSide(form.lostAmount) || undefined}
            >
              <Input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={displayAmount("lostAmount")}
                onChange={(event) =>
                  editAmount("lostAmount", event.target.value)
                }
                placeholder="0.00"
              />
            </Field>
          ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field
              label={`${t(isTrading ? "cr.startBalance" : "cr.lostAmountBase")} (${amountCurrency})`}
              required={needsBalance}
              hint={usdSide(form.lostAmount) || undefined}
            >
              <Input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={displayAmount("lostAmount")}
                onChange={(event) =>
                  editAmount("lostAmount", event.target.value)
                }
                placeholder="0.00"
              />
            </Field>
            {isTrading && (
              <Field label={`${t("cr.targetBalance")} (${amountCurrency})`} hint={usdSide(form.targetAmount) || undefined}>
                <Input type="text" inputMode="decimal" autoComplete="off" placeholder="0.00"
                  value={displayAmount("targetAmount")} onChange={(event) => editAmount("targetAmount", event.target.value)} />
              </Field>
            )}
            <Field
              label={`${t(showsConfirmedAmount ? "cr.confirmedAmount" : "cr.targetAmountBase")} (${amountCurrency})`}
              hint={usdSide(showsConfirmedAmount ? form.confirmedAmount : form.targetAmount) || undefined}
            >
              <Input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={displayAmount(showsConfirmedAmount ? "confirmedAmount" : "targetAmount")}
                onChange={(event) =>
                  editAmount(showsConfirmedAmount ? "confirmedAmount" : "targetAmount", event.target.value)
                }
                placeholder="0.00"
              />
            </Field>
            {showsConfirmedAmount && Number(form.confirmedAmount) > 0 && (
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={form.departmentConfirmed}
                  onChange={(event) => setForm({ ...form, departmentConfirmed: event.target.checked })} />
                {t("cr.departmentConfirmed")}
              </label>
            )}
            {/* A standalone figure the desk types in: it never follows from the record. */}
            <Field
              label={`${t("cr.unconfirmedProfit")} (${amountCurrency})`}
              hint={usdSide(form.unconfirmedProfit) || undefined}
            >
              <Input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={displayAmount("unconfirmedProfit")}
                onChange={(event) =>
                  editAmount("unconfirmedProfit", event.target.value)
                }
                placeholder="0.00"
              />
            </Field>
          </div>
          )}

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

          {!needsBalance && !isMovement && (
          <>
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
          </>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("cr.dateFrom")}>
              <Input
                type="date"
                value={form.transactionDate}
                onChange={(event) => setForm({ ...form, transactionDate: event.target.value })}
              />
            </Field>
            <Field label={t("cr.dateTo")}>
              <Input
                type="date"
                value={form.transactionEndDate}
                onChange={(event) => setForm({ ...form, transactionEndDate: event.target.value })}
              />
            </Field>
          </div>

          {isResearch ? (
            <Field label={t("val.verification")} hint={t("cr.researchVerHint")}>
              <div className="flex h-9 items-center rounded-[3px] border border-dashed border-dash-line bg-dash-bg/60 px-2.5 text-[12.5px] text-navy/70">
                {t("cr.verResearch")}
              </div>
            </Field>
          ) : (
            <Field label={t("val.verification")}>
              <Select
                value={form.verificationStatus}
                onChange={(event) => setForm({ ...form, verificationStatus: event.target.value })}
              >
                <option value="confirmed">{t("cr.verConfirmed")}</option>
                <option value="unconfirmed">{t("cr.verUnconfirmed")}</option>
                <option value="under_investigation">{t("cr.verInvestigating")}</option>
              </Select>
            </Field>
          )}

          {!isResearch && !isMovement && (
            <>
              {isTrading && !allowsTradingSimulation ? (
                <p className="text-[10px] text-navy/60">{t("cr.autoGenerateDemoOnly")}</p>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={autoGenerate}
                    disabled={generateDescription.isPending || buildPreview.isPending || mutation.isPending}
                    className={cn(btn.ghost, "w-full")}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {generateDescription.isPending || buildPreview.isPending
                      ? t("cr.generating")
                      : t("cr.autoGenerate")}
                  </button>
                  {isTrading && (
                    <p className="-mt-1 text-[9.5px] leading-relaxed text-navy/40">{t("cr.autoGenerateHint")}</p>
                  )}
                </>
              )}
              {isTrading && preview && (
                <p className="-mt-1 text-[9.5px] leading-relaxed text-navy/45">
                  {t("cr.suggestedTrades")}:{" "}
                  <span className="font-semibold text-navy">{preview.trades}</span>
                  {" · "}
                  {t("cr.profit")}: <span className="font-semibold text-navy">{fiat(preview.profit, "USD")}</span>
                </p>
              )}
            </>
          )}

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

          <Field label={t("um.supportingDocument")}>
            <Input type="file" onChange={(event) => setEvidenceFile(event.target.files?.[0] || null)} />
          </Field>

          <Field label={t("val.notes")}>
            <Textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          </Field>

          {networksForAsset(form.asset).length > 0 && (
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
          )}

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

        <TradingPreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          preview={preview}
          onSave={() => savePreview.mutate()}
          saving={savePreview.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}