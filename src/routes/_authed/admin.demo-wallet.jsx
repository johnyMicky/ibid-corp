import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { adjustDemoBalance, getDemoWallet, getMarketRates, reassignDemoData, resetDemoWallet } from "@/lib/crypto-fns";
import { buildAssetRows } from "@/lib/crypto-assets";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, ErrorState, Field, Input, Loading, PageHeader, btn } from "@/components/dash/primitives";
import { AssetOverview } from "@/components/dash/crypto/AssetOverview";
import { DemoWalletPanel } from "@/components/dash/crypto/DemoWalletPanel";

export const Route = createFileRoute("/_authed/admin/demo-wallet")({
  head: () => ({ meta: [{ title: "Demonstration wallet — IBID-CORP" }] }),
  component: DemoWalletPage,
});

function DemoWalletPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchWallet = useServerFn(getDemoWallet);
  const fetchRates = useServerFn(getMarketRates);
  const adjust = useServerFn(adjustDemoBalance);
  const reset = useServerFn(resetDemoWallet);
  const reassign = useServerFn(reassignDemoData);

  const [currency, setCurrency] = useState("USD");
  const [email, setEmail] = useState("");

  const wallet = useQuery({ queryKey: ["demo-wallet"], queryFn: () => fetchWallet({ data: {} }) });
  const rates = useQuery({
    queryKey: ["market-rates"],
    queryFn: () => fetchRates({ data: {} }),
    refetchInterval: 60000,
  });

  useEffect(() => {
    if (wallet.data?.clientEmail) setEmail(wallet.data.clientEmail);
  }, [wallet.data]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["demo-wallet"] });
    queryClient.invalidateQueries({ queryKey: ["crypto-history"] });
  };

  const adjustment = useMutation({
    mutationFn: (payload) => adjust({ data: payload }),
    onSuccess: () => {
      invalidate();
      toast.success(t("cr.applied"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const clear = useMutation({
    mutationFn: () => reset({ data: {} }),
    onSuccess: () => {
      invalidate();
      toast.success(t("demo.resetDone"));
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  const assignment = useMutation({
    mutationFn: () => reassign({ data: { email } }),
    onSuccess: (result) => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      toast.success(`${t("cr.assigned")}: ${result.email}`);
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const balances = wallet.data?.balances || [];
  const { rows, total, lastUpdated } = buildAssetRows(balances, rates.data, currency);

  return (
    <div>
      <PageHeader
        eyebrow={t("demo.banner")}
        title={t("demo.title")}
        subtitle={t("demo.subtitle")}
        actions={
          <Link to="/admin/demo-wallet/history" className={btn.ghost}>
            {t("cr.demoHistoryTitle")}
          </Link>
        }
      />

      {wallet.isLoading && <Loading rows={3} />}
      {wallet.isError && <Card><ErrorState onRetry={() => wallet.refetch()} /></Card>}

      {wallet.data && (
        <div className="space-y-4">
          <AssetOverview
            rows={rows}
            total={total}
            currency={currency}
            onCurrencyChange={setCurrency}
            lastUpdated={lastUpdated}
            stale={rates.data?.stale}
            demo
          />

          <DemoWalletPanel
            balances={balances}
            rates={rates.data}
            currency={currency}
            saving={adjustment.isPending}
            onAdjust={(payload) => adjustment.mutate(payload)}
            onReset={() => clear.mutate()}
          />

          <Card>
            <CardHeader title={t("cr.demoClient")} subtitle={t("cr.demoClientSub")} />
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!email.trim()) return;
                assignment.mutate();
              }}
              className="space-y-3 p-5"
            >
              <Field label={t("cr.demoEmail")} hint={t("cr.assignHint")}>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                />
              </Field>
              <button type="submit" disabled={assignment.isPending} className={btn.primary}>
                {assignment.isPending ? t("dash.saving") : t("cr.assign")}
              </button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}