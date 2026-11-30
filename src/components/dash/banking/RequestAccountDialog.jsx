import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Layers, Plus, Search, Wallet } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Spinner, Textarea, btn } from "@/components/dash/primitives";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { requestAccount } from "@/lib/account-fns";
import { quantitiesFromRecords, tokenAmount } from "@/lib/crypto-assets";
import { CRYPTO_CATALOG, CRYPTO_BY_CODE } from "@/lib/crypto-catalog";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * A client adds an account: pick the crypto, then the purpose. A split takes part
 * of a wallet the client already holds in that crypto; a crypto they do not hold
 * gets a new wallet.
 */
export function RequestAccountDialog({ records = [], requests = [], readOnly = false }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const send = useServerFn(requestAccount);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [asset, setAsset] = useState("BTC");
  const [purpose, setPurpose] = useState("split");
  const [source, setSource] = useState("main");
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [deskNote, setDeskNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const mainQuantities = useMemo(() => {
    const map = {};
    quantitiesFromRecords(records).forEach((row) => {
      map[row.asset] = row.quantity;
    });
    return map;
  }, [records]);

  // Every wallet the client already holds in a crypto: the main balance and the
  // additional accounts the desk has confirmed.
  const walletsFor = (code) => {
    const list = [];
    // Splits already taken from the main wallet leave the rest of the balance on it.
    const taken = requests
      .filter(
        (row) =>
          row.purpose === "split" &&
          row.status !== "declined" &&
          row.asset === code &&
          (!row.source_account || row.source_account === "Main account"),
      )
      .reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
    const held = Math.max(0, (mainQuantities[code] || 0) - taken);
    if (held > 0) list.push({ key: "main", label: t("ac.mainAccount"), available: held });
    requests
      .filter(
        (row) =>
          row.status === "active" &&
          (row.account_status || "active") === "active" &&
          row.asset === code &&
          Number(row.amount) > 0,
      )
      .forEach((row) => {
        list.push({
          key: row.id,
          label: row.label || row.reference || t("ac.mainAccount"),
          reference: row.reference,
          available: Number(row.amount) || 0,
        });
      });
    return list;
  };

  const wallets = walletsFor(asset);
  const meta = CRYPTO_BY_CODE[asset] || { decimals: 8 };
  const selected = wallets.find((row) => row.key === source) || wallets[0] || null;
  const held = selected?.available || 0;

  const decimalsFor = (code) => CRYPTO_BY_CODE[code]?.decimals ?? 8;

  // A split starts as half of the wallet being split, and the name follows the
  // crypto's own series: BTC-Split-1, BTC-Split-2, …
  const halfOf = (value, code) => {
    const result = Number(value) / 2;
    if (!(result > 0)) return "";
    return String(Number(result.toFixed(decimalsFor(code))));
  };

  const nextSplitLabel = (code) => {
    const used = requests
      .filter((row) => row.asset === code)
      .map((row) => String(row.label || "").match(new RegExp(`^${code}-Split-(\\d+)$`, "i")))
      .filter(Boolean)
      .map((match) => Number(match[1]));
    return `${code}-Split-${(used.length ? Math.max(...used) : 0) + 1}`;
  };

  // A separate wallet runs its own series in the same crypto: ETH-1, ETH-2, …
  const nextWalletLabel = (code) => {
    const used = requests
      .filter((row) => row.asset === code)
      .map((row) => String(row.label || "").match(new RegExp(`^${code}-(\\d+)$`, "i")))
      .filter(Boolean)
      .map((match) => Number(match[1]));
    return `${code}-${(used.length ? Math.max(...used) : 0) + 1}`;
  };

  const visibleCoins = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return CRYPTO_CATALOG;
    return CRYPTO_CATALOG.filter(
      (coin) => coin.code.toLowerCase().includes(term) || coin.name.toLowerCase().includes(term),
    );
  }, [query]);

  const start = () => {
    const list = walletsFor("BTC");
    const first = list[0] || null;
    setQuery("");
    setAsset("BTC");
    setPurpose(first ? "split" : "deposit");
    setSource(first?.key || "main");
    setAmount(first ? halfOf(first.available, "BTC") : "");
    setLabel(first ? nextSplitLabel("BTC") : nextWalletLabel("BTC"));
    setDeskNote("");
    setBusy(false);
    setError("");
    setSent(false);
    setOpen(true);
  };

  const chooseAsset = (code) => {
    const list = walletsFor(code);
    const first = list[0] || null;
    setAsset(code);
    setError("");
    setSource(first?.key || "main");
    setPurpose(first ? "split" : "deposit");
    setAmount(first ? halfOf(first.available, code) : "");
    setLabel(first ? nextSplitLabel(code) : nextWalletLabel(code));
  };

  const submit = async () => {
    if (readOnly) return;
    const value = Number(amount);
    if (purpose === "split") {
      if (!selected) {
        setError(t("ac.sourceRequired"));
        return;
      }
      if (!value || value <= 0) {
        setError(t("ac.amountRequired"));
        return;
      }
      if (value > held) {
        setError(t("ac.insufficient", { asset }));
        return;
      }
    }
    setBusy(true);
    setError("");
    try {
      await send({
        data: {
          asset,
          purpose,
          source: purpose === "split" ? selected.key : null,
          amount: purpose === "split" ? value : null,
          label: label.trim() || null,
          note: deskNote.trim() || null,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["account-requests"] });
      setSent(true);
    } catch {
      setError(t("ac.failed"));
    } finally {
      setBusy(false);
    }
  };

  const purposeOption = (value, icon, title, hint) => {
    const active = purpose === value;
    const Icon = icon;
    return (
      <button
        type="button"
        onClick={() => {
          setPurpose(value);
          setError("");
          if (value === "split") {
            setAmount(selected ? halfOf(selected.available, asset) : "");
            setLabel(nextSplitLabel(asset));
          } else {
            setAmount("");
            setLabel(nextWalletLabel(asset));
          }
        }}
        aria-pressed={active}
        className={cn(
          "flex w-full items-start gap-2.5 rounded-[3px] border px-3 py-2.5 text-left transition",
          active
            ? "border-dash-navy bg-dash-navy/[0.04] ring-1 ring-dash-navy/10"
            : "border-dash-line bg-white hover:border-navy/30",
        )}
      >
        <Icon className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", active ? "text-dash-red" : "text-navy/40")} aria-hidden="true" />
        <span className="min-w-0">
          <span className="block text-[11.5px] font-semibold text-navy">{title}</span>
          <span className="mt-0.5 block text-[10.5px] leading-relaxed text-navy/50">{hint}</span>
        </span>
      </button>
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-dash-red px-2.5 text-[11px] font-medium text-white transition hover:brightness-95"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        {t("ac.addAccount")}
      </button>

      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <DialogContent className="max-w-[480px] gap-0 rounded-[3px] p-0">
          <DialogHeader className="border-b border-dash-line px-5 py-3.5">
            <DialogTitle className="text-[12.5px] font-semibold text-navy">{t("ac.addAccount")}</DialogTitle>
            <DialogDescription className="mt-0.5 text-[11px] leading-relaxed text-navy/50">
              {t("ac.chooseCrypto")}
            </DialogDescription>
          </DialogHeader>

          {!sent ? (
            <div className="max-h-[74vh] space-y-4 overflow-y-auto px-5 py-4">
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                  1 · {t("ac.stepAsset")}
                </p>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy/30"
                    aria-hidden="true"
                  />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t("ac.searchAsset")}
                    className="pl-8"
                    aria-label={t("ac.searchAsset")}
                  />
                </div>
                <div className="mt-2 grid max-h-[186px] grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                  {visibleCoins.map((coin) => {
                    const active = asset === coin.code;
                    const available = mainQuantities[coin.code] || 0;
                    return (
                      <button
                        key={coin.code}
                        type="button"
                        onClick={() => chooseAsset(coin.code)}
                        aria-pressed={active}
                        className={cn(
                          "flex items-center gap-2 rounded-[3px] border px-2 py-1.5 text-left transition",
                          active
                            ? "border-dash-navy bg-dash-navy/[0.04] ring-1 ring-dash-navy/10"
                            : "border-dash-line bg-white hover:border-navy/30",
                        )}
                      >
                        <CurrencyMark code={coin.code} size={16} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11px] font-semibold text-navy">{coin.code}</span>
                          <span className="block truncate text-[9.5px] text-navy/45">
                            {available > 0
                              ? `${tokenAmount(available, coin.decimals)} ${coin.code}`
                              : coin.name}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                  {visibleCoins.length === 0 && (
                    <p className="col-span-2 py-3 text-center text-[11px] text-navy/45">{t("ac.noCoinFound")}</p>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                  2 · {t("ac.stepPurpose")}
                </p>
                {wallets.length > 0 ? (
                  <div className="space-y-2">
                    {purposeOption("split", Layers, t("ac.purpose_split"), t("ac.splitHint"))}
                    {purposeOption("deposit", Wallet, t("ac.purpose_deposit"), t("ac.separateHint"))}
                  </div>
                ) : (
                  <p className="rounded-[3px] border border-dashed border-dash-line bg-white px-3 py-2.5 text-[10.5px] leading-relaxed text-navy/55">
                    {t("ac.noWallet", { asset })}
                  </p>
                )}
              </div>

              {purpose === "split" && wallets.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                    3 · {t("ac.walletToSplit")}
                  </p>
                  <div className="space-y-1.5">
                    {wallets.map((wallet) => {
                      const active = selected?.key === wallet.key;
                      return (
                        <button
                          key={wallet.key}
                          type="button"
                          onClick={() => {
                            setSource(wallet.key);
                            setAmount(halfOf(wallet.available, asset));
                            setError("");
                          }}
                          aria-pressed={active}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-[3px] border px-3 py-2 text-left transition",
                            active
                              ? "border-dash-navy bg-dash-navy/[0.04] ring-1 ring-dash-navy/10"
                              : "border-dash-line bg-white hover:border-navy/30",
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <CurrencyMark code={asset} size={15} />
                            <span className="min-w-0">
                              <span className="block truncate text-[11.5px] font-medium text-navy">{wallet.label}</span>
                              {wallet.reference && (
                                <span className="block truncate text-[9.5px] text-navy/45">{wallet.reference}</span>
                              )}
                            </span>
                          </span>
                          <span className="shrink-0 text-[11px] tabular-nums text-navy/60">
                            {tokenAmount(wallet.available, meta.decimals)} {asset}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {purpose === "split" && wallets.length > 0 && (
                <Field
                  label={t("ac.splitAmount")}
                  hint={t("ac.splitAmountHint", { amount: tokenAmount(held, meta.decimals), asset })}
                  required
                >
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      max={held}
                      step={meta.decimals === 2 ? "0.01" : "0.00000001"}
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      disabled={purpose === "split"}
                      className="disabled:cursor-not-allowed disabled:bg-navy/[0.03] disabled:text-navy/60"
                    />
                    <span className="flex shrink-0 items-center gap-1.5 text-[11.5px] font-medium text-navy">
                      <CurrencyMark code={asset} size={16} />
                      {asset}
                    </span>
                  </div>
                </Field>
              )}

              <Field label={t("ac.accountName")} hint={t("ac.accountNameHint")}>
                <Input
                  value={label}
                  maxLength={60}
                  placeholder={`${asset} ${purpose === "split" ? t("ac.purpose_split") : t("ac.purpose_deposit")}`}
                  onChange={(event) => setLabel(event.target.value)}
                  disabled={purpose === "split"}
                  className="disabled:cursor-not-allowed disabled:bg-navy/[0.03] disabled:text-navy/60"
                />
              </Field>

              <Field label={t("ac.deskNote")}>
                <Textarea value={deskNote} maxLength={500} onChange={(event) => setDeskNote(event.target.value)} />
              </Field>

              {error && <p className="text-[11px] text-dash-red">{error}</p>}

              {readOnly && (
                <p className="rounded-[3px] border border-dashed border-amber-300 bg-amber-50 px-3 py-2 text-[10.5px] leading-relaxed text-amber-800">
                  {t("ac.previewOnly")}
                </p>
              )}

              <button type="button" onClick={submit} disabled={busy || readOnly} className={cn(btn.primary, "w-full")}>
                {busy ? <Spinner /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                {busy ? t("ac.sending") : t("ac.submit")}
              </button>
            </div>
          ) : (
            <div className="px-5 py-5 text-center">
              <span className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-2.5 text-[12.5px] font-semibold text-navy">{t("ac.sent")}</p>
              <p className="mx-auto mt-1 max-w-[300px] text-[11px] leading-relaxed text-navy/50">{t("ac.sentBody")}</p>
              <button type="button" onClick={() => setOpen(false)} className={cn(btn.ghost, "mt-4 w-full")}>
                {t("ac.close")}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}