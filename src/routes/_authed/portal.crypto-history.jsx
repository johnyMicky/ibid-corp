import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { Card, PageHeader, btn } from "@/components/dash/primitives";
import { CryptoHistory } from "@/components/dash/crypto/CryptoHistory";

export const Route = createFileRoute("/_authed/portal/crypto-history")({
  head: () => ({ meta: [{ title: "Transaction and research history — IBID-CORP" }] }),
  component: ClientCryptoHistoryPage,
});

function ClientCryptoHistoryPage() {
  const { t } = useI18n();

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.clientArea")}
        title={t("cr.clientHistoryTitle")}
        subtitle={t("cr.clientHistorySub")}
        actions={
          <Link to="/portal/valuation" className={btn.ghost}>
            {t("cr.overview")}
          </Link>
        }
      />

      <Card>
        <CryptoHistory scope="client" pageSize={10} />
      </Card>

      <p className="mt-3 text-[10px] leading-relaxed text-navy/40">{t("val.disclaimer")}</p>
    </div>
  );
}