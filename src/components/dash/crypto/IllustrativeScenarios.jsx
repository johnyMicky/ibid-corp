import { Download } from "lucide-react";
import { toast } from "sonner";
import { Card, CardHeader, btn } from "../primitives";
import { useI18n } from "@/lib/i18n";
import { scenarioLedger } from "@/lib/illustrative-scenarios";

const usd = (value) =>
  `$${(Number(value) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const token = (value, asset) => {
  const digits = asset === "USDT" ? 2 : 8;
  return `${(Number(value) || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  })} ${asset || ""}`.trim();
};

const dayLabel = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
};

const COLUMNS = [
  ["cr.colDate", "text-left", 21],
  ["cr.colOperation", "text-left", 22],
  ["cr.colPrice", "text-right", 27],
  ["cr.colQuantity", "text-right", 33],
  ["cr.colValue", "text-right", 26],
  ["cr.colProfit", "text-right", 25],
  ["cr.colBalance", "text-right", 28],
];

async function downloadScenario(scenario, t) {
  try {
    const ledger = scenarioLedger(scenario);
    const asset = scenario.asset || "";
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    doc.setProperties({ title: t("cr.pdfStatement") });
    const margin = 14;
    const right = 210 - margin;

    const drawHead = (y) => {
      doc.setFontSize(15);
      doc.setFont("helvetica", "bold");
      doc.text(t("cr.pdfStatement"), margin, 18);
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(`${asset} | ${scenario.from} - ${scenario.to}`, margin, 25);

      const boxes = [
        [t("cr.op.deposit"), usd(ledger.start)],
        [t("cr.profit"), usd(ledger.profit)],
        [t("cr.finalBalance"), usd(ledger.end)],
      ];
      const boxWidth = (right - margin - 8) / 3;
      boxes.forEach(([label, value], index) => {
        const x = margin + index * (boxWidth + 4);
        doc.setFontSize(6.8);
        doc.setTextColor(110, 120, 130);
        doc.text(String(label).toUpperCase(), x, 33);
        doc.setFontSize(10.5);
        doc.setTextColor(15, 25, 31);
        doc.text(value, x, 38.5);
      });

      doc.setFillColor(238, 240, 242);
      doc.rect(margin, 43, right - margin, 7, "F");
      doc.setFontSize(6.8);
      doc.setTextColor(110, 120, 130);
      let x = margin;
      COLUMNS.forEach(([key, align, width]) => {
        const tx = align === "text-right" ? x + width - 2.5 : x + 2.5;
        doc.text(String(t(key)).toUpperCase(), tx, 47.6, { align: align === "text-right" ? "right" : "left" });
        x += width;
      });
      return 50;
    };

    let y = drawHead();
    ledger.rows.forEach((row, index) => {
      if (y > 272) {
        doc.addPage();
        y = 20;
      }
      if (index % 2 === 1) {
        doc.setFillColor(250, 250, 250);
        doc.rect(margin, y, right - margin, 6.4, "F");
      }
      const cells = [
        dayLabel(row.at),
        t(`cr.op.${row.type}`),
        usd(row.price),
        token(row.quantity, asset),
        usd(row.value),
        row.profit > 0 ? usd(row.profit) : "-",
        usd(row.balance),
      ];
      doc.setFontSize(7.6);
      let x = margin;
      COLUMNS.forEach(([, align, width], position) => {
        doc.setFont("helvetica", position === 1 ? "bold" : "normal");
        doc.setTextColor(...(position === 5 && row.profit > 0 ? [4, 120, 87] : [15, 25, 31]));
        const tx = align === "text-right" ? x + width - 2.5 : x + 2.5;
        doc.text(cells[position], tx, y + 4.4, { align: align === "text-right" ? "right" : "left" });
        x += width;
      });
      y += 6.4;
    });

    doc.save("illustrative-scenario.pdf");
  } catch {
    toast.error("Could not download the PDF.");
  }
}

export function IllustrativeScenarios({ scenarios = [] }) {
  const { t } = useI18n();
  if (!scenarios.length) return null;

  return (
    <div className="space-y-4">
      {scenarios.map((scenario) => {
        const ledger = scenarioLedger(scenario);
        const asset = scenario.asset || "";
        return (
          <Card key={scenario.id || scenario.caseReference || scenario.asset}>
            <CardHeader
              title="Illustrative Scenario"
              subtitle={`Simulation · ${asset} · ${scenario.from} — ${scenario.to}`}
              action={
                <button type="button" className={btn.ghost} onClick={() => downloadScenario(scenario, t)}>
                  <Download className="h-3.5 w-3.5" /> {t("cr.pdfDownload")}
                </button>
              }
            />

            <div className="grid grid-cols-3 gap-2 px-4 pt-3">
              {[
                [t("cr.op.deposit"), usd(ledger.start), ""],
                [t("cr.profit"), usd(ledger.profit), ledger.profit > 0 ? "text-emerald-700" : ""],
                [t("cr.finalBalance"), usd(ledger.end), "text-emerald-700"],
              ].map(([label, value, tone]) => (
                <div key={label} className="rounded-[3px] border border-dash-line bg-navy/[0.02] px-3 py-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">{label}</p>
                  <p className={`mt-0.5 font-heading text-[13px] tabular-nums text-navy ${tone}`}>{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="bg-navy/[0.04]">
                    {COLUMNS.map(([key, align]) => (
                      <th
                        key={key}
                        className={`whitespace-nowrap border-b border-dash-line px-3 py-2 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-navy/45 ${align}`}
                      >
                        {t(key)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ledger.rows.map((row, index) => (
                    <tr key={index} className={index % 2 === 1 ? "bg-navy/[0.015]" : ""}>
                      <td className="whitespace-nowrap border-b border-dash-line px-3 py-1.5 tabular-nums text-navy/70">
                        {dayLabel(row.at)}
                      </td>
                      <td className="whitespace-nowrap border-b border-dash-line px-3 py-1.5 font-semibold text-navy">
                        {t(`cr.op.${row.type}`)}
                      </td>
                      <td className="whitespace-nowrap border-b border-dash-line px-3 py-1.5 text-right tabular-nums text-navy">
                        {usd(row.price)}
                      </td>
                      <td className="whitespace-nowrap border-b border-dash-line px-3 py-1.5 text-right tabular-nums text-navy">
                        {token(row.quantity, asset)}
                      </td>
                      <td className="whitespace-nowrap border-b border-dash-line px-3 py-1.5 text-right tabular-nums text-navy">
                        {usd(row.value)}
                      </td>
                      <td
                        className={`whitespace-nowrap border-b border-dash-line px-3 py-1.5 text-right tabular-nums ${
                          row.profit > 0 ? "text-emerald-700" : "text-navy/45"
                        }`}
                      >
                        {row.profit > 0 ? usd(row.profit) : "-"}
                      </td>
                      <td className="whitespace-nowrap border-b border-dash-line px-3 py-1.5 text-right tabular-nums text-navy">
                        {usd(row.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
