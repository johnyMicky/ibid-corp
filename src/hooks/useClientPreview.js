import { useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getClientPreview } from "@/lib/preview-fns";

export const validatePreviewSearch = (search) => ({
  clientId: typeof search.clientId === "string" && search.clientId.length <= 100 ? search.clientId : undefined,
});

export default function useClientPreview() {
  const { clientId } = useSearch({ strict: false });
  const load = useServerFn(getClientPreview);
  return useQuery({
    queryKey: ["client-preview", clientId || "unselected"],
    queryFn: () => load({ data: { clientId } }),
    enabled: Boolean(clientId),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}