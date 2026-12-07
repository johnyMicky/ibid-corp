// Renders a record's generated trading activity as a printable statement.
// Built in the browser only (jsPDF is imported on demand), so nothing of this
// module runs during server rendering.
import { statementTotals } from "./trading-totals";
const NAVY = [20, 32, 45];
const RED = [242, 59, 62];
const INK = [15, 25, 31];
const MUTED = [110, 120, 130];
const LINE = [229, 231, 235];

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

/**
 * Opens the statement in a new tab (falling back to a download when the tab is
 * blocked). Returns false when the record has no activity to document yet.
 */
export async function openTradingHistoryPdf(record, t = () => "") {
  const rows = record?.trading_history || [];
  if (!rows.length) return false;

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const width = 210;
  const margin = 14;
  const right = width - margin;
  const asset = record.asset || "";

  // ---------------------------------------------------------------- masthead
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, width, 30, "F");
  doc.setFillColor(...RED);
  doc.rect(0, 30, width, 1.2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("IBID-CORP", margin, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(t("cr.pdfStatement"), right, 13, { align: "right" });
  doc.setFontSize(8);
  doc.text(record.public_id || String(record.id || "").slice(-6), right, 19, { align: "right" });

  // ------------------------------------------------------------------- facts
  const pairs = [
    [t("cr.pdfRecord"), record.public_id || "-"],
    [t("cr.pdfCase"), record.case_reference || "-"],
    [t("cr.pdfClient"), record.client_email || "-"],
    [t("cr.pdfAsset"), asset],
    [
      t("cr.pdfPeriod"),
      `${dayLabel(record.transaction_date)} - ${dayLabel(record.transaction_end_date)}`,
    ],
    [t("cr.pdfGenerated"), dayLabel(new Date().toISOString())],
  ];

  pairs.forEach((pair, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = column === 0 ? margin : 110;
    const y = 42 + row * 9;
    doc.setFontSize(6.8);
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "bold");
    doc.text(String(pair[0]).toUpperCase(), x, y);
    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...INK);
    doc.text(String(pair[1]), x, y + 4.2);
  });

  // ------------------------------------------------------- connected accounts
  const bankNames = String(record.bank || "").split(",").map((item) => item.trim()).filter(Boolean);
  const exchangeNames = String(record.exchange || "").split(",").map((item) => item.trim()).filter(Boolean);
  const accountLines = [
    bankNames.length ? `${t("cr.acct.bank")}: ${bankNames.join(", ")}` : "",
    exchangeNames.length ? `${t("cr.acct.exchange")}: ${exchangeNames.join(", ")}` : "",
  ].filter(Boolean);

  let accountsBottom = 66;
  if (accountLines.length) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(...MUTED);
    doc.text(String(t("cr.connectedAccounts")).toUpperCase(), margin, 68);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    let y = 72.4;
    accountLines.forEach((line) => {
      doc.splitTextToSize(line, right - margin).forEach((part) => {
        doc.text(part, margin, y);
        y += 4.4;
      });
    });
    accountsBottom = y;
  }

  // ---------------------------------------------------------------- summary
  const { deposit, start: startValue, profit } = statementTotals(rows);
  const target = Number(record.target_amount) || 0;
  const boxesTop = Math.max(74, accountsBottom + 4);

  const boxes = [
    { label: t("cr.op.deposit"), value: usd(startValue), note: token(deposit?.quantity, asset) },
    { label: t("cr.profit"), value: usd(profit), note: "", good: profit > 0 },
    { label: t("cr.finalBalance"), value: usd(startValue + profit), note: "", good: target > 0 && startValue + profit + 0.01 >= target },
  ];

  // The hand-entered profit sits beside the statement figures without joining them.
  const unconfirmed = Number(record.unconfirmed_profit) || 0;
  if (unconfirmed > 0) boxes.push({ label: t("cr.unconfirmedProfit"), value: usd(unconfirmed), note: "" });

  const boxWidth = (right - margin - 4 * (boxes.length - 1)) / boxes.length;
  boxes.forEach((box, index) => {
    const x = margin + index * (boxWidth + 4);
    doc.setFillColor(246, 247, 248);
    doc.setDrawColor(...LINE);
    doc.roundedRect(x, boxesTop, boxWidth, 20, 1.2, 1.2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(...MUTED);
    doc.text(String(box.label).toUpperCase(), x + 3, boxesTop + 5.5);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...(box.good ? [4, 120, 87] : INK));
    doc.text(box.value, x + 3, boxesTop + 12.5);
    if (box.note) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...MUTED);
      doc.text(box.note, x + 3, boxesTop + 17);
    }
  });

  // ------------------------------------------------------------------ ledger
  const columns = [
    { label: t("cr.colDate"), width: 21, align: "left" },
    { label: t("cr.colOperation"), width: 22, align: "left" },
    { label: t("cr.colPrice"), width: 27, align: "right" },
    { label: t("cr.colQuantity"), width: 33, align: "right" },
    { label: t("cr.colValue"), width: 26, align: "right" },
    { label: t("cr.colProfit"), width: 25, align: "right" },
    { label: t("cr.colBalance"), width: 28, align: "right" },
  ];

  // The balance the account carries after each operation, so the ledger
  // reconciles with the summary instead of ending on a leveraged trade value.
  let running = startValue;
  const ledger = rows.map((row) => {
    running += Number(row.profit) || 0;
    return { ...row, balance: running };
  });

  const cellText = (row) => [
    dayLabel(row.at),
    t(`cr.op.${row.type}`),
    usd(row.price),
    token(row.quantity, asset),
    usd(row.value),
    row.profit > 0 ? usd(row.profit) : "-",
    usd(row.balance),
  ];

  const drawHead = (y) => {
    doc.setFillColor(238, 240, 242);
    doc.rect(margin, y, right - margin, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(...MUTED);
    let x = margin;
    columns.forEach((column) => {
      const tx = column.align === "right" ? x + column.width - 2.5 : x + 2.5;
      doc.text(String(column.label).toUpperCase(), tx, y + 4.6, { align: column.align });
      x += column.width;
    });
    return y + 7;
  };

  let cursor = boxesTop + 26;
  cursor = drawHead(cursor);

  ledger.forEach((row, index) => {
    if (cursor > 268) {
      doc.addPage();
      cursor = 20;
      cursor = drawHead(cursor);
    }
    const height = 6.4;
    if (index % 2 === 1) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, cursor, right - margin, height, "F");
    }
    const cells = cellText(row);
    let x = margin;
    doc.setFontSize(7.8);
    columns.forEach((column, position) => {
      const isProfit = position === 5;
      doc.setFont("helvetica", position === 1 ? "bold" : "normal");
      doc.setTextColor(...(isProfit && row.profit > 0 ? [4, 120, 87] : INK));
      const tx = column.align === "right" ? x + column.width - 2.5 : x + 2.5;
      doc.text(cells[position], tx, cursor + 4.4, { align: column.align });
      x += column.width;
    });
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.15);
    doc.line(margin, cursor + height, right, cursor + height);
    cursor += height;
  });

  // ------------------------------------------------------------------ footer
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(margin, 282, right, 282);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(...MUTED);
    doc.text(doc.splitTextToSize(t("cr.pdfNote"), 150), margin, 286);
    doc.text(`${page} / ${pages}`, right, 286, { align: "right" });
  }

  const file = `trading-history-${record.public_id || "record"}.pdf`;
  const opened = window.open(doc.output("bloburl"), "_blank");
  if (!opened) doc.save(file);
  return true;
}