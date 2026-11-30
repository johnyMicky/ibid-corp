import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { Card, PageHeader, btn } from "@/components/dash/primitives";
import { CryptoHistory } from "@/components/dash/crypto/CryptoHistory";

export const Route = createFileRoute("/_authed/admin/demo-wallet_/history")({
  head: () => ({ meta: [{ title: "Demo transaction history — IBID-CORP" }] }),
  component: DemoHistoryPage,
});

function DemoHistoryPage() {
  const { t } = useI18n();

  return (
    <div>
      <PageHeader
        eyebrow={t("demo.banner")}
        title={t("cr.demoHistoryTitle")}
        subtitle={t("cr.demoHistorySub")}
        actions={
          <Link to="/admin/demo-wallet" className={btn.ghost}>
            {t("demo.title")}
          </Link>
        }
      />

      <Card>
        <CryptoHistory scope="demo" pageSize={10} />
      </Card>

      <p className="mt-3 text-[10px] leading-relaxed text-navy/40">{t("demo.noFunds")}</p>
    </div>
  );
}