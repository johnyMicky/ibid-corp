import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMarketRates } from "@/lib/crypto-fns";

/**
 * Forces a fresh market quote past the 60 second server cache and writes it
 * straight into the shared rates query, so every calculator on the page updates.
 */
export function useRefreshRates() {
  const queryClient = useQueryClient();
  const fetchRates = useServerFn(getMarketRates);
  const mutation = useMutation({
    mutationFn: () => fetchRates({ data: { force: true } }),
    onSuccess: (data) => queryClient.setQueryData(["market-rates"], data),
  });
  return { refresh: () => mutation.mutate(), refreshing: mutation.isPending };
}