import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { deleteCryptoAddress } from "@/lib/crypto-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, btn } from "../primitives";
import { AddressForm } from "./AddressForm";
import { AddressList } from "./AddressList";

/** Public blockchain addresses recorded against a client's research cases. */
export function ClientAddressPanel({ clientEmail, cases = [], addresses = [] }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteCryptoAddress);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const deletion = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client"] });
      queryClient.invalidateQueries({ queryKey: ["crypto-addresses"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      toast.success(t("cr.addressRemoved"));
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  return (
    <Card>
      <CardHeader
        title={t("cr.addresses")}
        subtitle={t("cr.addressesSub")}
        action={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className={btn.primary}
          >
            <Plus className="h-3.5 w-3.5" />
            {t("cr.addAddress")}
          </button>
        }
      />

      <AddressList
        addresses={addresses}
        editable
        onEdit={(record) => {
          setEditing(record);
          setOpen(true);
        }}
        onDelete={(record) => deletion.mutate(record.id)}
      />

      <p className="border-t border-dash-line px-5 py-2.5 text-[10px] leading-relaxed text-navy/40">{t("cr.notPayable")}</p>

      <AddressForm open={open} onOpenChange={setOpen} cases={cases} caseId={cases[0]?.id} initial={editing} />
    </Card>
  );
}