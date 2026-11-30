import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { Card, CardHeader } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { fiat, tokenAmount } from "@/lib/crypto-assets";

/** Documented value on file, split by asset: the headline of the client file. */
export function PortfolioCard({ holdings, total, currency, entries }) {
  const { t } = useI18n();
  const slices = holdings.filter((row) => row.value > 0);
  const share = (value) => (total > 0 ? Math.round((value / total) * 100) : 0);

  return (
    <Card>
      <CardHeader title={t("cf.total")} subtitle={t("cf.valueNote")} />
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-heading text-[36px] leading-none tabular-nums text-navy">{fiat(total, currency)}</p>
          <p className="mt-2 text-[10.5px] uppercase tracking-[0.12em] text-navy/40">
            {t("cf.records", { count: entries })}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="h-[128px] w-[128px] shrink-0">
            {slices.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="value"
                    nameKey="code"
                    innerRadius={40}
                    outerRadius={62}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {slices.map((row) => (
                      <Cell key={row.code} fill={row.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full w-full place-items-center rounded-full border border-dashed border-dash-line text-center text-[8.5px] uppercase tracking-[0.12em] text-navy/30">
                {t("cf.allocation")}
              </div>
            )}
          </div>

          <ul className="space-y-2.5">
            {holdings.map((row) => (
              <li key={row.code} className="flex items-start gap-2">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-[1px]" style={{ background: row.color }} />
                <span>
                  <span className="flex items-baseline gap-2 text-[11px]">
                    <span className="w-9 font-medium text-navy">{row.code}</span>
                    <span className="tabular-nums text-navy/60">{fiat(row.value, currency)}</span>
                    <span className="tabular-nums text-navy/40">{share(row.value)}%</span>
                  </span>
                  <span className="block text-[9.5px] tabular-nums text-navy/35">
                    {tokenAmount(row.quantity, row.decimals)} {row.code}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}