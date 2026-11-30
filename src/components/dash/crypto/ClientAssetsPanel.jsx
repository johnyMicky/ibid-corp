import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { CoinBalanceStrip } from "@/components/dash/banking/CoinBalanceStrip";
import { Card, CardHeader } from "../primitives";
import { CaseAmountsDialog } from "./CaseAmountsDialog";
import { ClientCasesList } from "./ClientCasesList";
import { CryptoHistory } from "./CryptoHistory";
import { CryptoRecordForm } from "./CryptoRecordForm";

/** Documented holdings, their estimated valuation and the record history. */
export function ClientAssetsPanel({ clientEmail, clientCountry, cases = [], records = [], balances, rates, onRefreshRates }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [correcting, setCorrecting] = useState(null);
  // The case a new record is filed into; empty while a new case is being opened.
  const [recordCase, setRecordCase] = useState(null);
  // The case whose amounts are being edited.
  const [amountsCase, setAmountsCase] = useState(null);

  return (
    <Card>
      <CardHeader title={t("cr.assetsTitle")} subtitle={t("cr.assetsSub")} />

      <CoinBalanceStrip groups={balances.coinGroups} totals={balances.totals} currency={balances.currency} fx={balances.fx} />

      <ClientCasesList
        cases={cases}
        records={records}
        onAddRecord={(item) => {
          setCorrecting(null);
          setRecordCase(item);
          setOpen(true);
        }}
        onEditAmounts={setAmountsCase}
        onEditRecord={(record) => {
          setCorrecting(record);
          setRecordCase(null);
          setOpen(true);
        }}
        onAddCase={() => {
          setCorrecting(null);
          setRecordCase(null);
          setOpen(true);
        }}
      />

      <div className="border-t border-dash-line">
        <CryptoHistory
          scope="research"
          clientEmail={clientEmail}
          pageSize={5}
          onCorrect={(record) => {
            setCorrecting(record);
            setRecordCase(null);
            setOpen(true);
          }}
        />
      </div>

      <CryptoRecordForm
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setRecordCase(null);
        }}
        cases={cases}
        clientEmail={clientEmail}
        clientCountry={clientCountry}
        rates={rates}
        initial={correcting}
        fixedCase={recordCase}
        onRefreshRates={onRefreshRates}
      />

      <CaseAmountsDialog
        open={!!amountsCase}
        onOpenChange={(next) => {
          if (!next) setAmountsCase(null);
        }}
        matter={amountsCase}
      />
    </Card>
  );
}