import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link2 } from "lucide-react";
import { WALLET_PROVIDERS } from "@/lib/institutions";
import { linkColdWallet } from "@/lib/link-fns";
import { NETWORKS } from "@/lib/crypto-assets";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, Field, Input, Select, Spinner, btn } from "../primitives";

/** A client submits a public address; their agent confirms ownership. */
export function WalletLinkForm({ onSaved }) {
  const { t } = useI18n();
  const link = useServerFn(linkColdWallet);

  const [provider, setProvider] = useState(WALLET_PROVIDERS[0].name);
  const [network, setNetwork] = useState("bitcoin");
  const [address, setAddress] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSaved(false);
    setBusy(true);
    try {
      await link({ data: { provider, network, address: address.trim(), label: label.trim() || undefined } });
      setAddress("");
      setLabel("");
      setSaved(true);
      if (onSaved) onSaved();
    } catch (err) {
      setError(err?.message || t("dash.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader title={t("lk.walletTitle")} subtitle={t("lk.walletSub")} />
      <form onSubmit={submit} className="space-y-3 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("lk.providerLabel")}>
            <Select value={provider} onChange={(event) => setProvider(event.target.value)}>
              {WALLET_PROVIDERS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("lk.networkLabel")}>
            <Select value={network} onChange={(event) => setNetwork(event.target.value)}>
              {Object.values(NETWORKS).map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("lk.addressLabel")}>
            <Input
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="bc1… / 0x… / T…"
              autoComplete="off"
              spellCheck="false"
            />
          </Field>
          <Field label={t("lk.labelLabel")}>
            <Input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Main wallet" />
          </Field>
        </div>

        {error && <p className="text-[11px] text-dash-red">{error}</p>}
        {saved && <p className="text-[11px] text-emerald-700">{t("lk.walletSaved")}</p>}

        <button type="submit" disabled={busy || address.trim().length < 10} className={btn.primary}>
          {busy ? <Spinner /> : <Link2 className="h-3.5 w-3.5" />}
          {t("lk.walletCta")}
        </button>
      </form>
    </Card>
  );
}