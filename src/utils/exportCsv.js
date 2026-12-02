/**
 * Safe CSV Exporter with Spreadsheet Formula-Injection Protection
 */
function sanitizeCsvCell(value) {
  let str = String(value ?? "");
  // Prevent CSV formula injection in Excel / Sheets (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function downloadCsv(filename, headers, rows) {
  const headerLine = headers.map((h) => sanitizeCsvCell(h.label)).join(",");
  const bodyLines = rows.map((row) =>
    headers.map((h) => sanitizeCsvCell(typeof h.get === "function" ? h.get(row) : row[h.key])).join(",")
  );
  const csvContent = "\uFEFF" + [headerLine, ...bodyLines].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
