import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, Check, Sparkles } from "lucide-react";
import { generateTradingHistory, publishIllustrativeScenario } from "@/lib/crypto-fns";
import { fiat } from "@/lib/crypto-assets";
import { useI18n } from "@/lib/i18n";
import { Field, Input, btn } from "../primitives";
import { IllustrativeScenarios } from "./IllustrativeScenarios";
import { TradingStatement } from "./TradingStatement";

/**
 * Staff side of a trading record: a starting balance, a target balance and a past
 * period produce the trading activity that turns one into the other, built on
 * the asset's own price movement over that period.
 */
export function TradingPlanPanel({ record, onUpdated }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const run = useServerFn(generateTradingHistory);
  const publish = useServerFn(publishIllustrativeScenario);
  const simulationOnly = !record.is_demo;
  const [current, setCurrent] = useState(record);
  const [form, setForm] = useState({
    start: String(record.lost_amount ?? ""),
    target: String(record.target_amount ?? ""),
    from: record.transaction_date || "",
    to: record.transaction_end_date || "",
    trades: "20",
  });
  const set = (key) => (event) => setForm((state) => ({ ...state, [key]: event.target.value }));
  const [plan, setPlan] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: (confirm) =>
      (simulationOnly ? publish : run)({
        data: {
          id: record.id,
          lostAmount: Number(form.start) || 0,
          targetAmount: Number(form.target) || 0,
          from: form.from || undefined,
          to: form.to || undefined,
          trades: Number(form.trades) || undefined,
          confirm,
        },
      }),
    onSuccess: (result) => {
      // Out of reach in this period: nothing is stored until the desk confirms
      // the highest balance the period actually allows.
      if (result?.needsConfirmation) {
        setProposal(result.proposal);
        return;
      }
      setProposal(null);
      setCurrent(result.record);
      setPlan({ position: result.position, capped: result.capped, basis: result.basis });
      onUpdated?.(result.record);
      queryClient.invalidateQueries({ queryKey: ["crypto-history"] });
      queryClient.invalidateQueries({ queryKey: ["crypto-records"] });
      queryClient.invalidateQueries({ queryKey: ["client"] });
      queryClient.invalidateQueries({ queryKey: ["client-preview"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      queryClient.invalidateQueries({ queryKey: ["case"] });
      toast.success(simulationOnly ? "Illustrative Scenario published" : t("cr.historySaved"));
    },
    onError: (err) => {
      const message = err?.message || t("dash.errorGeneric");
      setError(message);
      toast.error(message);
    },
  });

  const shown = proposal
    ? {
        ...record,
        trading_history: proposal.rows,
        target_amount: proposal.target,
        lost_amount: proposal.lost,
        transaction_date: proposal.from,
        transaction_end_date: proposal.to,
      }
    : current;

  return (
    <div className="space-y-2.5">
      {simulationOnly && <p className="text-sm font-semibold">Illustrative Scenario</p>}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Field label={`${simulationOnly ? "Simulation starting value" : t("cr.startBalance")} (USD)`} required>
          <Input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={form.start}
            onChange={set("start")}
            placeholder="0.00"
          />
        </Field>
        <Field label={`${simulationOnly ? "Simulation target value" : t("cr.targetBalance")} (USD)`} hint={t("cr.planHint")}>
          <Input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={form.target}
            onChange={set("target")}
            placeholder="0.00"
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Field label={t("cr.dateFrom")}>
          <Input type="date" value={form.from} onChange={set("from")} />
        </Field>
        <Field label={t("cr.dateTo")}>
          <Input type="date" value={form.to} onChange={set("to")} />
        </Field>
        <Field label={t("cr.tradesLabel")}>
          <Input type="text" inputMode="numeric" autoComplete="off" value={form.trades} onChange={set("trades")} />
        </Field>
      </div>

      <p className="text-[10px] leading-relaxed text-navy/45">
        {t("cr.marketBasis")}
        {plan?.basis === "market" && plan.position
          ? ` ${t("cr.positionSize")}: ${plan.position.toFixed(2)}x`
          : ""}
      </p>

      {error && <p className="text-[10.5px] leading-relaxed text-dash-red">{error}</p>}

      <button
        type="button"
        onClick={() => {
          setError("");
          setProposal(null);
          mutation.mutate(false);
        }}
        disabled={mutation.isPending}
        className={`${btn.ghost} w-full`}
      >
        <Sparkles className="h-3.5 w-3.5" />
        {mutation.isPending ? t("cr.generating") : simulationOnly ? "Generate and publish simulation" : t("cr.autoGenerate")}
      </button>

      {proposal && (
        <div className="rounded-[3px] border border-amber-200 bg-amber-50 px-2.5 py-2">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5" />
            {t("cr.notReachable")}
          </p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-amber-800">
            {t("cr.achievableBalance")}: <span className="font-semibold">{fiat(proposal.endValue, "USD")}</span>
            {` · ${t("cr.profit")}: ${fiat(proposal.profit, "USD")}`}
            {` · ${t("cr.targetBalance")}: ${fiat(proposal.target, "USD")}`}
          </p>
          <button
            type="button"
            onClick={() => mutation.mutate(true)}
            disabled={mutation.isPending}
            className={`${btn.primary} mt-2 h-8`}
          >
            <Check className="h-3.5 w-3.5" />
            {t("cr.confirmSave")}
          </button>
        </div>
      )}

      {simulationOnly ? <IllustrativeScenarios scenarios={current.illustrative_scenario ? [current.illustrative_scenario] : []} /> : <TradingStatement record={shown} />}
    </div>
  );
}