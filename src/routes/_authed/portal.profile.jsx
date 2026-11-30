import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { KeyRound, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getWorkspace, updateMyProfile } from "@/lib/dash-fns";
import { useAuth } from "@/lib/AuthContext";
import { LANGUAGES, useI18n } from "@/lib/i18n";
import { Card, CardHeader, Field, Input, Loading, PageHeader, SavedNote, Select, btn } from "@/components/dash/primitives";

export const Route = createFileRoute("/_authed/portal/profile")({
  head: () => ({ meta: [{ title: "Profile settings — IBID-CORP" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { t, setLanguage } = useI18n();
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const fetchWorkspace = useServerFn(getWorkspace);
  const save = useServerFn(updateMyProfile);

  const { data, isLoading } = useQuery({ queryKey: ["workspace"], queryFn: () => fetchWorkspace({ data: {} }) });
  const [form, setForm] = useState({ full_name: "", phone: "", locale: "en" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!data?.actor) return;
    setForm({
      full_name: data.actor.name || "",
      phone: data.actor.phone || "",
      locale: data.actor.locale || "en",
    });
  }, [data]);

  const mutation = useMutation({
    mutationFn: () => save({ data: form }),
    onSuccess: () => {
      setLanguage(form.locale);
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      setSaved(true);
      toast.success(t("dash.profileSaved"));
      setTimeout(() => setSaved(false), 2500);
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("dash.profile")} subtitle={t("c.subtitle")} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t("dash.profile")} action={saved ? <SavedNote show label={t("dash.saved")} /> : null} />
          {isLoading ? (
            <div className="p-5">
              <Loading rows={3} />
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!form.full_name.trim()) {
                  toast.error(t("dash.requiredField"));
                  return;
                }
                mutation.mutate();
              }}
              className="grid gap-4 p-5 sm:grid-cols-2"
            >
              <Field label={t("dash.name")} required>
                <Input
                  value={form.full_name}
                  onChange={(event) => setForm({ ...form, full_name: event.target.value })}
                  required
                />
              </Field>
              <Field label={t("dash.email")} hint={t("dash.passwordHint")}>
                <Input value={user?.email || ""} disabled />
              </Field>
              <Field label={t("dash.phone")}>
                <Input
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  placeholder="+44 20 0000 0000"
                />
              </Field>
              <Field label={t("dash.language")} hint={t("dash.languageHint")}>
                <Select
                  value={form.locale}
                  onChange={(event) => setForm({ ...form, locale: event.target.value })}
                >
                  {LANGUAGES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="sm:col-span-2">
                <button type="submit" disabled={mutation.isPending} className={btn.primary}>
                  {mutation.isPending ? t("dash.saving") : t("dash.save")}
                </button>
              </div>
            </form>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t("dash.twoFactor")} subtitle={t("dash.twoFactorHint")} />
            <div className="space-y-2 p-5">
              <Link to="/mfa" className={`${btn.ghost} w-full`}>
                <ShieldCheck className="h-3.5 w-3.5" />
                {t("dash.twoFactor")}
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await base44.auth.resetPasswordRequest(user?.email).catch(() => null);
                  toast.success(t("auth.resetSent"));
                }}
                className={`${btn.ghost} w-full`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                {t("dash.changePassword")}
              </button>
              <button type="button" onClick={() => logout()} className={`${btn.ghost} w-full text-dash-red`}>
                {t("dash.logout")}
              </button>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-[10px] uppercase tracking-[0.14em] text-navy/40">{t("dash.memberSince")}</p>
            <p className="mt-1 text-[12px] text-navy">{data?.actor?.email}</p>
            <p className="mt-3 text-[10.5px] leading-relaxed text-navy/45">{t("dash.secureNote")}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}