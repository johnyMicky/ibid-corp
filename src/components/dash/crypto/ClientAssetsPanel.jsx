import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { deleteCryptoRecord } from "@/lib/crypto-fns";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { CoinBalanceStrip } from "@/components/dash/banking/CoinBalanceStrip";
import { btn, Card, CardHeader } from "../primitives";
import { CaseAmountsDialog } from "./CaseAmountsDialog";
import { ClientCasesList } from "./ClientCasesList";
import { CryptoHistory } from "./CryptoHistory";
import { CryptoRecordForm } from "./CryptoRecordForm";

/** Documented holdings, their estimated valuation and the record history. */
export function ClientAssetsPanel({ clientEmail, clientCountry, cases = [], records = [], balances, rates, onRefreshRates, canDeleteRecord }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const removeRecord = useServerFn(deleteCryptoRecord);
  const [removing, setRemoving] = useState(null);
  const deletion = useMutation({
    mutationFn: (id) => removeRecord({ data: { id } }),
    onSuccess: async () => {
      await Promise.all(["client", "client-preview", "portfolio", "accounts", "workspace", "case-ledger", "crypto-records", "crypto-history"]
        .map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
      setRemoving(null);
      toast.success(t("cr.recordDeleted"));
    },
    onError: (error) => toast.error(error?.message || t("dash.errorGeneric")),
  });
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
        onDeleteRecord={canDeleteRecord ? setRemoving : undefined}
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
          superseded={new Set(records.map((record) => record.supersedes).filter(Boolean))}
          onEditAmounts={(record) => {
            const matter = cases.find((item) => item.id === record.case_id);
            if (matter) setAmountsCase({ ...matter, records: [record] });
          }}
          onDeleteRecord={canDeleteRecord ? setRemoving : undefined}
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
      <Dialog open={Boolean(removing)} onOpenChange={(next) => { if (!next && !deletion.isPending) setRemoving(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("cr.deleteRecord")}</DialogTitle>
            <DialogDescription>{t("cr.deleteRecordHint")} {removing?.public_id}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button type="button" className={btn.ghost} disabled={deletion.isPending} onClick={() => setRemoving(null)}>{t("dash.cancel")}</button>
            <button type="button" className={btn.primary} disabled={deletion.isPending || !removing}
              onClick={() => deletion.mutate(removing.id)}>{t("dash.delete")}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}