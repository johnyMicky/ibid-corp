import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { Card, PageHeader, btn } from "@/components/dash/primitives";
import { CryptoHistory } from "@/components/dash/crypto/CryptoHistory";

export const Route = createFileRoute("/_authed/admin/crypto-history")({
  head: () => ({ meta: [{ title: "Research activity history — IBID-CORP" }] }),
  component: ResearchHistoryPage,
});

function ResearchHistoryPage() {
  const { t } = useI18n();

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("cr.historyTitle")}
        subtitle={t("cr.historySub")}
        actions={
          <Link to="/admin/valuation" className={btn.ghost}>
            {t("val.title")}
          </Link>
        }
      />

      <Card>
        <CryptoHistory scope="research" pageSize={10} />
      </Card>

      <p className="mt-3 text-[10px] leading-relaxed text-navy/40">{t("val.disclaimer")}</p>
    </div>
  );
}