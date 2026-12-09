import { TransfersView } from "@/components/dash/banking/TransfersView";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listAccountRequests, requestWithdrawalReview } from "@/lib/account-fns";
import { listExchangeRequests } from "@/lib/exchange-fns";
import { listLinkedAccounts } from "@/lib/link-fns";

export const Route = createFileRoute("/_authed/portal/transfers")({
  head: () => ({ meta: [{ title: "Withdraw / Deposit — IBID-CORP" }] }),
  component: TransfersPage,
});

function TransfersPage() {
  const fetchAccounts = useServerFn(listLinkedAccounts);
  const accountsQuery = useQuery({
    queryKey: ["linked-accounts", "transfers"],
    queryFn: () => fetchAccounts({ data: {} }),
  });

  const queryClient = useQueryClient();
  const listRequests = useServerFn(listAccountRequests);
  const submitRequest = useServerFn(requestWithdrawalReview);
  const requests = useQuery({ queryKey: ["account-requests"], queryFn: () => listRequests({ data: {} }) });
  const submission = useMutation({
    mutationFn: (accountId) => submitRequest({ data: { accountId } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["account-requests"] }),
  });

  const listExchanges = useServerFn(listExchangeRequests);
  const exchanges = useQuery({ queryKey: ["exchange-requests"], queryFn: () => listExchanges({ data: {} }) });

  return (
    <TransfersView
      accountsQuery={accountsQuery}
      requests={requests}
      exchanges={exchanges}
      submission={submission}
    />
  );
}
