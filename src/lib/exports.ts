import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(esc).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export type InvoicePdfData = {
  invoice_number: string;
  issued_at: string;
  client_name: string;
  items: { description: string; quantity: number; unit_price: number; line_total: number }[];
  subtotal: number; discount: number; total: number;
  payments: { paid_at: string; method: string; amount: number }[];
};

export function downloadInvoicePDF(data: InvoicePdfData) {
  const doc = new jsPDF();
  const money = (n: number) => `KSh ${Number(n).toLocaleString()}`;

  // Header
  doc.setFillColor(26, 26, 46);
  doc.rect(0, 0, 210, 38, "F");
  doc.setTextColor(201, 168, 76);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("J&B Royal Grooming & SPA", 14, 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(220, 220, 220);
  doc.text("Premium grooming experiences", 14, 26);
  doc.setFontSize(11);
  doc.setTextColor(201, 168, 76);
  doc.text(`INVOICE ${data.invoice_number}`, 196, 18, { align: "right" });
  doc.setTextColor(220, 220, 220);
  doc.setFontSize(9);
  doc.text(new Date(data.issued_at).toLocaleString(), 196, 25, { align: "right" });

  // Client
  doc.setTextColor(50, 50, 50);
  doc.setFontSize(10);
  doc.text("BILLED TO", 14, 50);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(data.client_name, 14, 57);
  doc.setFont("helvetica", "normal");

  // Items table
  autoTable(doc, {
    startY: 68,
    head: [["Description", "Qty", "Unit Price", "Total"]],
    body: data.items.map((i) => [i.description, String(i.quantity), money(i.unit_price), money(i.line_total)]),
    theme: "striped",
    headStyles: { fillColor: [26, 26, 46], textColor: [201, 168, 76], fontStyle: "bold" },
    styles: { fontSize: 10 },
    columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
  });

  // Totals
  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  const right = 196;
  doc.setFontSize(10);
  doc.text("Subtotal", 140, finalY); doc.text(money(data.subtotal), right, finalY, { align: "right" });
  doc.text("Discount", 140, finalY + 6); doc.text(`-${money(data.discount)}`, right, finalY + 6, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(201, 168, 76);
  doc.text("TOTAL", 140, finalY + 16); doc.text(money(data.total), right, finalY + 16, { align: "right" });
  doc.setTextColor(50, 50, 50);
  doc.setFont("helvetica", "normal");

  // Payments
  if (data.payments.length > 0) {
    autoTable(doc, {
      startY: finalY + 26,
      head: [["Payment date", "Method", "Amount"]],
      body: data.payments.map((p) => [new Date(p.paid_at).toLocaleString(), p.method, money(p.amount)]),
      theme: "plain",
      headStyles: { textColor: [201, 168, 76], fontStyle: "bold" },
      styles: { fontSize: 9 },
      columnStyles: { 2: { halign: "right" } },
    });
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text("Thank you for choosing J&B Royal. For inquiries, contact the front desk.", 14, 285);

  doc.save(`${data.invoice_number}.pdf`);
}
