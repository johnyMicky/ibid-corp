import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { COUNTRY_OPTIONS, WALLET_PROVIDERS, banksFor, exchangesFor } from "@/lib/institutions";
import { linkAccount, listLinkedAccounts, unlinkAccount, whitelistAccount } from "@/lib/link-fns";
import { getClientOverview } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, ErrorState, Loading, PageHeader, Select } from "../primitives";
import { InstitutionGrid } from "./InstitutionGrid";
import { LinkDialog } from "./LinkDialog";

/**
 * Every institution a client can hold: crypto exchanges serving their region,
 * cold wallets, and the banks of their country, in one place.
 */
export function LinkedAccountsPage({ snapshot = null, readOnly = false }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const list = useServerFn(listLinkedAccounts);
  const link = useServerFn(linkAccount);
  const unlink = useServerFn(unlinkAccount);
  const whitelist = useServerFn(whitelistAccount);
  const overview = useServerFn(getClientOverview);

  const preview = Boolean(snapshot);
  const [country, setCountry] = useState("");
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  const linkedQuery = useQuery({
    queryKey: ["linked-accounts"],
    queryFn: () => list({ data: {} }),
    enabled: !preview,
  });
  const overviewQuery = useQuery({
    queryKey: ["client-overview"],
    queryFn: () => overview({ data: {} }),
    enabled: !preview,
  });

  const rows = preview ? snapshot.linked || [] : linkedQuery.data?.items || [];
  const homeCountry = preview ? snapshot.profile?.country : overviewQuery.data?.actor?.country;
  const countryCode = (country || homeCountry || "GB").toUpperCase();
  const banks = banksFor(countryCode);
  const countryKnown = COUNTRY_OPTIONS.some((option) => option.code === countryCode);

  const byKind = useMemo(() => {
    const maps = { exchange: new Map(), wallet: new Map(), bank: new Map() };
    rows.forEach((row) => {
      const map = maps[row.kind];
      if (map) map.set(row.institution, row);
    });
    return maps;
  }, [rows]);

  const sections = [
    {
      kind: "exchange",
      title: t("lk.sectionExchanges"),
      subtitle: t("lk.sectionExchangesSub", { country: banks.label }),
      items: exchangesFor(countryCode),
      currency: "USD",
    },
    {
      kind: "wallet",
      title: t("lk.sectionWallets"),
      subtitle: t("lk.sectionWalletsSub"),
      items: WALLET_PROVIDERS.map((item) => ({ name: item.name, region: item.note })),
      currency: "USD",
    },
    {
      kind: "bank",
      title: t("lk.sectionBanks"),
      subtitle: t("lk.sectionBanksSub", { country: banks.label }),
      items: banks.banks.map((name) => ({ name, region: banks.label })),
      currency: banks.currency,
    },
  ];

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["linked-accounts"] });

  const saveLink = async ({ balance, currency: code }) => {
    if (!pending) return;
    setBusy(true);
    try {
      await link({
        data: {
          kind: pending.kind,
          institution: pending.name,
          region: pending.region || banks.label,
          country: pending.kind === "bank" ? countryCode : "",
          currency: code,
          balance,
        },
      });
      await refresh();
      setPending(null);
    } catch (error) {
      toast.error(error?.message || t("dash.error"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (record) => {
    setBusy(true);
    try {
      await unlink({ data: { id: record.id } });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const approve = async (record) => {
    setBusy(true);
    try {
      await whitelist({ data: { id: record.id } });
      await refresh();
      toast.success(t("lk.whitelistedToast"));
    } catch (error) {
      toast.error(error?.message || t("dash.error"));
    } finally {
      setBusy(false);
    }
  };

  const pendingCurrency = sections.find((section) => section.kind === pending?.kind)?.currency || "USD";
  const loading = !preview && linkedQuery.isLoading;
  const failed = !preview && linkedQuery.isError;

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.clientArea")}
        title={t("lk.linkedAccounts")}
        subtitle={t("lk.linkedSub")}
      />

      <div className="mb-4 flex items-start gap-2 rounded-[3px] border border-dash-line bg-white px-4 py-3 text-[11px] leading-relaxed text-navy/55">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
        {t("lk.securityNote")}
      </div>

      <div className="mb-4">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
          {t("lk.countryLabel")}
        </span>
        <Select
          value={countryCode}
          onChange={(event) => setCountry(event.target.value)}
          className="w-full max-w-[260px]"
        >
          {COUNTRY_OPTIONS.map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
          {!countryKnown && <option value={countryCode}>{banks.label}</option>}
        </Select>
      </div>

      {loading && <Loading rows={4} />}
      {failed && (
        <Card>
          <ErrorState onRetry={() => linkedQuery.refetch()} />
        </Card>
      )}

      {!loading &&
        !failed &&
        sections.map((section) => (
          <Card key={section.kind} className="mb-4">
            <CardHeader
              title={section.title}
              subtitle={section.subtitle}
              action={
                <span className="text-[10.5px] tabular-nums text-navy/45">
                  {t("lk.count", { count: section.items.length })}
                </span>
              }
            />
            <div className="p-4">
              <InstitutionGrid
                items={section.items}
                linked={byKind[section.kind]}
                onLink={(item) => setPending({ ...item, kind: section.kind })}
                onUnlink={remove}
                onWhitelist={approve}
                busy={busy}
                readOnly={readOnly}
              />
            </div>
          </Card>
        ))}

      {!readOnly && (
        <LinkDialog
          item={pending}
          currency={pendingCurrency}
          busy={busy}
          onClose={() => setPending(null)}
          onSubmit={saveLink}
        />
      )}
    </div>
  );
}