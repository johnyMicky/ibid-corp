import { useState } from "react";
import { Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { buildAssetRows, fiat, quantitiesFromRecords, tokenAmount } from "@/lib/crypto-assets";
import { Card, CardHeader, btn } from "../primitives";
import { AssetIcon } from "./AssetIcon";
import { CryptoHistory } from "./CryptoHistory";
import { CryptoRecordForm } from "./CryptoRecordForm";

/** Documented holdings, their estimated valuation and the record history. */
export function ClientAssetsPanel({ clientEmail, cases = [], records = [], rates, onRefreshRates }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [correcting, setCorrecting] = useState(null);

  const { rows, total } = buildAssetRows(quantitiesFromRecords(records), rates, "USD");

  return (
    <Card>
      <CardHeader
        title={t("cr.assetsTitle")}
        subtitle={t("cr.assetsSub")}
        action={
          <button
            type="button"
            onClick={() => {
              setCorrecting(null);
              setOpen(true);
            }}
            className={btn.primary}
          >
            <Plus className="h-3.5 w-3.5" />
            {t("cr.addRecord")}
          </button>
        }
      />

      <div className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-4">
        {rows.map((row) => (
          <div key={row.code} className="rounded-[3px] border border-dash-line p-3">
            <div className="flex items-center gap-2">
              <AssetIcon asset={row.code} size={22} />
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{row.code}</span>
            </div>
            <p className="mt-2 font-mono text-[12px] text-navy">{tokenAmount(row.quantity, row.decimals)}</p>
            <p className="mt-0.5 text-[11px] font-medium tabular-nums text-navy">{fiat(row.value, "USD")}</p>
          </div>
        ))}
        <div className="rounded-[3px] bg-dash-navy p-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/45">{t("cr.total")}</p>
          <p className="mt-2 font-heading text-[18px] leading-none tabular-nums text-white">{fiat(total, "USD")}</p>
          <p className="mt-1 text-[9px] text-white/40">{t("cr.estimated")}</p>
        </div>
      </div>

      <div className="border-t border-dash-line">
        <CryptoHistory
          scope="research"
          clientEmail={clientEmail}
          pageSize={5}
          onCorrect={(record) => {
            setCorrecting(record);
            setOpen(true);
          }}
        />
      </div>

      <CryptoRecordForm
        open={open}
        onOpenChange={setOpen}
        cases={cases}
        rates={rates}
        initial={correcting}
        onRefreshRates={onRefreshRates}
      />
    </Card>
  );
}