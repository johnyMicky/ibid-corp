import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Globe } from "lucide-react";
import {
  listCmsEntries,
  publishCmsEntry,
  restoreCmsRevision,
  saveCmsEntry,
  unpublishCmsEntry,
  verifyCmsEntry,
} from "@/lib/admin-fns";
import { useI18n } from "@/lib/i18n";
import {
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  Textarea,
  btn,
  formatDate,
} from "@/components/dash/primitives";

const SECTIONS = ["landing", "nav", "buttons", "contact", "security", "footer", "seo", "analytics", "visibility"];

// Company performance figures, financial outcomes and third-party affiliations
// must be verified before they can be published.
const isFactual = (entry) =>
  ["stat.", "trust.", "affiliation."].some((prefix) => String(entry.key || "").startsWith(prefix)) ||
  entry.section === "trust";

export const Route = createFileRoute("/_authed/admin/cms")({
  head: () => ({ meta: [{ title: "Website CMS — IBID-CORP" }] }),
  component: CmsPage,
});

function CmsPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchEntries = useServerFn(listCmsEntries);
  const saveDraft = useServerFn(saveCmsEntry);
  const publish = useServerFn(publishCmsEntry);
  const unpublish = useServerFn(unpublishCmsEntry);
  const verify = useServerFn(verifyCmsEntry);
  const restore = useServerFn(restoreCmsRevision);

  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["cms"],
    queryFn: () => fetchEntries({ data: {} }),
  });

  const [drafts, setDrafts] = useState({});
  useEffect(() => {
    const map = {};
    data.forEach((entry) => {
      map[entry.id] = entry.value || "";
    });
    setDrafts(map);
  }, [data]);

  const [newEntry, setNewEntry] = useState({ key: "", section: "landing", locale: "en", label: "", value: "" });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["cms"] });
    queryClient.invalidateQueries({ queryKey: ["public-content"] });
  };

  const createEntry = useMutation({
    mutationFn: () => saveDraft({ data: { ...newEntry } }),
    onSuccess: () => {
      setNewEntry({ key: "", section: "landing", locale: "en", label: "", value: "" });
      invalidate();
      toast.success(t("dash.savedChanges"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const draft = useMutation({
    mutationFn: (entry) =>
      saveDraft({
        data: {
          id: entry.id,
          key: entry.key,
          section: entry.section,
          locale: entry.locale,
          label: entry.label,
          value: drafts[entry.id] ?? "",
        },
      }),
    onSuccess: () => {
      invalidate();
      toast.success(t("dash.savedChanges"));
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  const live = useMutation({
    mutationFn: (id) => publish({ data: { id } }),
    onSuccess: () => {
      invalidate();
      toast.success(t("dash.saved"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const withdraw = useMutation({
    mutationFn: (id) => unpublish({ data: { id } }),
    onSuccess: () => {
      invalidate();
      toast.success(t("dash.saved"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const verifyEntry = useMutation({
    mutationFn: (payload) => verify({ data: payload }),
    onSuccess: () => {
      invalidate();
      toast.success(t("dash.saved"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const restoreEntry = useMutation({
    mutationFn: (payload) => restore({ data: payload }),
    onSuccess: () => {
      invalidate();
      toast.success(t("dash.saved"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const grouped = SECTIONS.map((section) => ({
    section,
    entries: data.filter((entry) => entry.section === section),
  })).filter((group) => group.entries.length > 0);

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("dash.cms")}
        subtitle={t("a.cmsHint")}
        actions={
          <Link to="/" search={{ preview: "1" }} target="_blank" className={btn.ghost}>
            {t("cmsx.preview")}
          </Link>
        }
      />

      <Card className="mb-4">
        <CardHeader title={t("cmsx.newEntry")} subtitle={t("cmsx.newEntryHint")} />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!newEntry.key.trim()) return;
            createEntry.mutate();
          }}
          className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <Field label={t("cmsx.key")} required>
            <Input
              value={newEntry.key}
              onChange={(event) => setNewEntry({ ...newEntry, key: event.target.value })}
              placeholder="nav.services"
            />
          </Field>
          <Field label={t("cmsx.section")}>
            <Select
              value={newEntry.section}
              onChange={(event) => setNewEntry({ ...newEntry, section: event.target.value })}
            >
              {SECTIONS.map((section) => (
                <option key={section} value={section}>
                  {section}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("cmsx.locale")}>
            <Select
              value={newEntry.locale}
              onChange={(event) => setNewEntry({ ...newEntry, locale: event.target.value })}
            >
              <option value="en">EN</option>
              <option value="fr">FR</option>
              <option value="de">DE</option>
            </Select>
          </Field>
          <Field label={t("cmsx.label")}>
            <Input
              value={newEntry.label}
              onChange={(event) => setNewEntry({ ...newEntry, label: event.target.value })}
            />
          </Field>
          <Field label={t("cmsx.value")}>
            <Input
              value={newEntry.value}
              onChange={(event) => setNewEntry({ ...newEntry, value: event.target.value })}
            />
          </Field>
          <div className="sm:col-span-2 lg:col-span-5">
            <button type="submit" disabled={createEntry.isPending} className={btn.primary}>
              {createEntry.isPending ? t("dash.saving") : t("cmsx.create")}
            </button>
          </div>
        </form>
      </Card>

      {isLoading && <Loading rows={4} />}
      {isError && <Card><ErrorState onRetry={() => refetch()} /></Card>}
      {!isLoading && !isError && grouped.length === 0 && (
        <Card>
          <EmptyState icon={Globe} title={t("a.noEntries")} body={t("a.cmsHint")} />
        </Card>
      )}

      <div className="space-y-4">
        {grouped.map((group) => (
          <Card key={group.section}>
            <CardHeader title={group.section.toUpperCase()} subtitle={`${group.entries.length}`} />
            <div className="divide-y divide-dash-line">
              {group.entries.map((entry) => (
                <div key={entry.id} className="p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11.5px] font-medium text-navy">{entry.label || entry.key}</p>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-navy/35">
                        {entry.key} · {entry.locale}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isFactual(entry) && (
                        <span
                          className={`rounded-[2px] border px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em] ${
                            entry.verification_status === "verified"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-dash-red/30 bg-dash-red/5 text-dash-red"
                          }`}
                        >
                          {entry.verification_status === "verified" ? t("cmsx.verified") : t("cmsx.unverified")}
                        </span>
                      )}
                      <span
                        className={`rounded-[2px] border px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em] ${
                          entry.status === "published"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-amber-200 bg-amber-50 text-amber-700"
                        }`}
                      >
                        {entry.status === "published" ? t("dash.published") : t("dash.draft")}
                      </span>
                    </div>
                  </div>

                  <Textarea
                    value={drafts[entry.id] ?? ""}
                    onChange={(event) => setDrafts({ ...drafts, [entry.id]: event.target.value })}
                    className="min-h-[58px]"
                  />

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => draft.mutate(entry)} className={btn.small}>
                      {t("dash.save")}
                    </button>
                    <button type="button" onClick={() => live.mutate(entry.id)} className={btn.small}>
                      {t("dash.publishNow")}
                    </button>
                    {entry.status === "published" && (
                      <button type="button" onClick={() => withdraw.mutate(entry.id)} className={btn.small}>
                        {t("cmsx.withdraw")}
                      </button>
                    )}
                    {isFactual(entry) && (
                      <button
                        type="button"
                        onClick={() =>
                          verifyEntry.mutate({
                            id: entry.id,
                            verified: entry.verification_status !== "verified",
                          })
                        }
                        className={btn.small}
                      >
                        {entry.verification_status === "verified" ? t("cmsx.unverified") : t("cmsx.verify")}
                      </button>
                    )}
                    {entry.published_value && (
                      <span className="text-[10px] text-navy/40">
                        {t("dash.publishedValue")}: {entry.published_value.slice(0, 60)}
                      </span>
                    )}
                  </div>

                  {entry.history?.length > 0 && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-[10px] uppercase tracking-[0.1em] text-navy/35">
                        {t("dash.revisions")} ({entry.history.length})
                      </summary>
                      <ul className="mt-1 space-y-1">
                        {entry.history.slice(0, 5).map((revision, index) => (
                          <li key={index} className="flex items-center gap-2 text-[10px] text-navy/45">
                            <span className="min-w-0 flex-1 truncate">
                              {formatDate(revision.at)} · {revision.by}: {String(revision.value || "").slice(0, 80)}
                            </span>
                            <button
                              type="button"
                              onClick={() => restoreEntry.mutate({ id: entry.id, index })}
                              className="shrink-0 text-[9.5px] font-medium text-dash-red hover:underline"
                            >
                              {t("cmsx.restore")}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}