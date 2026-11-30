import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { listCmsEntries, saveSettings } from "@/lib/admin-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, Field, Input, Loading, PageHeader, Textarea, btn } from "@/components/dash/primitives";

const TEXT_FIELDS = [
  { key: "contact.company_name", section: "contact", labelKey: "dash.companyName" },
  { key: "contact.email", section: "contact", labelKey: "dash.contactEmail" },
  { key: "contact.phone", section: "contact", labelKey: "dash.contactPhone" },
  { key: "contact.address", section: "contact", labelKey: "dash.address" },
  { key: "security.banner_text", section: "security", labelKey: "dash.securityBanner" },
  { key: "seo.title", section: "seo", labelKey: "dash.seoTitle" },
  { key: "seo.description", section: "seo", labelKey: "dash.seoDescription" },
  { key: "analytics.ga_id", section: "analytics", labelKey: "dash.gaId" },
  { key: "analytics.pixel_id", section: "analytics", labelKey: "dash.pixelId" },
];

const VISIBILITY = ["branches", "team", "news", "research", "claim"];

export const Route = createFileRoute("/_authed/admin/settings")({
  head: () => ({ meta: [{ title: "Settings — IBID-CORP" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchEntries = useServerFn(listCmsEntries);
  const saveAll = useServerFn(saveSettings);

  const { data = [], isLoading } = useQuery({ queryKey: ["cms"], queryFn: () => fetchEntries({ data: {} }) });

  const [form, setForm] = useState({});
  useEffect(() => {
    const map = {};
    TEXT_FIELDS.forEach((field) => {
      const entry = data.find((item) => item.key === field.key && item.locale === "en");
      map[field.key] = entry?.value ?? entry?.published_value ?? "";
    });
    VISIBILITY.forEach((section) => {
      const entry = data.find((item) => item.key === `visibility.${section}` && item.locale === "en");
      map[`visibility.${section}`] = (entry?.value ?? entry?.published_value ?? "true") !== "false";
    });
    setForm(map);
  }, [data]);

  const mutation = useMutation({
    mutationFn: () =>
      saveAll({
        data: {
          entries: [
            ...TEXT_FIELDS.map((field) => ({
              key: field.key,
              section: field.section,
              locale: "en",
              label: t(field.labelKey),
              value: String(form[field.key] ?? ""),
            })),
            ...VISIBILITY.map((section) => ({
              key: `visibility.${section}`,
              section: "visibility",
              locale: "en",
              label: `visibility.${section}`,
              value: form[`visibility.${section}`] === false ? "false" : "true",
            })),
          ],
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cms"] });
      queryClient.invalidateQueries({ queryKey: ["public-content"] });
      toast.success(t("dash.settingsSaved"));
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  return (
    <div>
      <PageHeader eyebrow={t("dash.staffArea")} title={t("dash.settings")} subtitle={t("a.subtitle")} />

      {isLoading ? (
        <Loading rows={4} />
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
          className="grid gap-4 lg:grid-cols-3"
        >
          <Card className="lg:col-span-2">
            <CardHeader title={t("dash.companyName")} subtitle={t("a.branchesHint")} />
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {TEXT_FIELDS.filter((field) => field.section === "contact").map((field) => (
                <Field key={field.key} label={t(field.labelKey)}>
                  <Input
                    value={form[field.key] || ""}
                    onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                  />
                </Field>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title={t("dash.sectionVisibility")} subtitle={t("a.visibilityHint")} />
            <div className="space-y-2 p-5">
              {VISIBILITY.map((section) => (
                <label key={section} className="flex items-center gap-2 text-[11.5px] capitalize text-navy/70">
                  <input
                    type="checkbox"
                    checked={form[`visibility.${section}`] !== false}
                    onChange={(event) =>
                      setForm({ ...form, [`visibility.${section}`]: event.target.checked })
                    }
                  />
                  {section}
                </label>
              ))}
            </div>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader title={t("dash.securityBanner")} subtitle={t("a.securityHint")} />
            <div className="p-5">
              <Field label={t("dash.securityBanner")}>
                <Textarea
                  value={form["security.banner_text"] || ""}
                  onChange={(event) => setForm({ ...form, "security.banner_text": event.target.value })}
                />
              </Field>
            </div>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title={t("dash.seoTitle")} subtitle={t("a.seoHint")} />
            <div className="grid gap-3 p-5">
              <Field label={t("dash.seoTitle")}>
                <Input
                  value={form["seo.title"] || ""}
                  onChange={(event) => setForm({ ...form, "seo.title": event.target.value })}
                />
              </Field>
              <Field label={t("dash.seoDescription")}>
                <Textarea
                  value={form["seo.description"] || ""}
                  onChange={(event) => setForm({ ...form, "seo.description": event.target.value })}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title={t("dash.analytics")} subtitle={t("a.analyticsHint")} />
            <div className="grid gap-3 p-5">
              <Field label={t("dash.gaId")}>
                <Input
                  value={form["analytics.ga_id"] || ""}
                  onChange={(event) => setForm({ ...form, "analytics.ga_id": event.target.value })}
                  placeholder="G-XXXXXXX"
                />
              </Field>
              <Field label={t("dash.pixelId")}>
                <Input
                  value={form["analytics.pixel_id"] || ""}
                  onChange={(event) => setForm({ ...form, "analytics.pixel_id": event.target.value })}
                  placeholder="000000000000000"
                />
              </Field>
            </div>
          </Card>

          <div className="lg:col-span-3">
            <button type="submit" disabled={mutation.isPending} className={btn.primary}>
              {mutation.isPending ? t("dash.saving") : t("a.saveAll")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}