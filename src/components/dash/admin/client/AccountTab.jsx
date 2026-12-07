import { LinkedAccountsPanel } from "@/components/dash/admin/LinkedAccountsPanel";
import { ClientBalancePanel } from "@/components/dash/admin/client/ClientBalancePanel";
import { ClientAssetsPanel } from "@/components/dash/crypto/ClientAssetsPanel";
import { PersonalWalletPanel } from "@/components/dash/crypto/PersonalWalletPanel";

export function AccountTab({
  clientEmail,
  clientCountry,
  isDemo,
  canDeleteRecord,
  clientId,
  mainAccountStatus,
  cases,
  crypto,
  balances,
  linked,
  requests = [],
  rates,
  onRefreshRates,
  onChanged,
}) {
  return (
    <div className="space-y-4">
      <ClientBalancePanel balances={balances} requests={requests} onChanged={onChanged}
        clientId={canDeleteRecord ? clientId : undefined} mainAccountStatus={mainAccountStatus} />
      <ClientAssetsPanel
        clientEmail={clientEmail}
        clientCountry={clientCountry}
        cases={cases}
        records={crypto}
        canDeleteRecord={canDeleteRecord}
        balances={balances}
        rates={rates}
        onRefreshRates={onRefreshRates}
      />
      <PersonalWalletPanel clientEmail={clientEmail} isDemo={isDemo} />
      <LinkedAccountsPanel rows={linked} onChanged={onChanged} />
    </div>
  );
}