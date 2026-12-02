export interface ClearanceCsvRow {
  regNumber: string;
  fullName: string;
  feeTitle: string;
  amount: number;
  status: "Paid" | "Unpaid";
  receiptCode: string;
  paidAt: string;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildClearanceCsv(rows: ClearanceCsvRow[]): string {
  const headers = [
    "Reg Number",
    "Full Name",
    "Fee Title",
    "Amount (NGN)",
    "Status",
    "Receipt Code",
    "Paid At",
  ];

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [
        row.regNumber,
        row.fullName,
        row.feeTitle,
        row.amount,
        row.status,
        row.receiptCode,
        row.paidAt,
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];

  return lines.join("\r\n");
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
