import { Download } from "lucide-react";
import { toast } from "sonner";
import { Card, CardHeader, btn } from "../primitives";
import { scenarioRows } from "@/lib/illustrative-scenarios";

const columns = ["Date", "Simulated Activity", "Simulated Value (USD)"];

async function downloadScenario(scenario) {
  try {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    doc.setProperties({ title: "Illustrative Scenario" });
    const drawHeader = () => {
      doc.setFontSize(17);
      doc.text("Illustrative Scenario", 15, 18);
      doc.setFontSize(10);
      doc.text(`${scenario.asset} | ${scenario.from} - ${scenario.to}`, 15, 27);
      columns.forEach((label, index) => doc.text(label, [15, 52, 128][index], 38));
      return 46;
    };
    let y = drawHeader();
    for (const row of scenarioRows(scenario)) {
      if (y > 280) {
        doc.addPage();
        y = drawHeader();
      }
      row.forEach((value, index) => doc.text(value, [15, 52, 128][index], y));
      y += 7;
    }
    doc.save("illustrative-scenario.pdf");
  } catch {
    toast.error("Could not download the PDF.");
  }
}

export function IllustrativeScenarios({ scenarios = [] }) {
  if (!scenarios.length) return null;
  return (
    <div className="space-y-4">
      {scenarios.map((scenario) => (
        <Card key={scenario.id || scenario.caseReference || scenario.asset}>
          <CardHeader title="Illustrative Scenario"
            subtitle={`Simulation · ${scenario.asset} · ${scenario.from} — ${scenario.to}`}
            action={<button type="button" className={btn.ghost} onClick={() => downloadScenario(scenario)}>
              <Download className="h-3.5 w-3.5" /> Download PDF
            </button>} />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr>{columns.map((column) => <th key={column} className="border-b px-4 py-2">{column}</th>)}</tr></thead>
              <tbody>
                {scenarioRows(scenario).map((row, index) => (
                  <tr key={index}>{row.map((value, column) => <td key={column} className="border-b px-4 py-2">{value}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
    </div>
  );
}
