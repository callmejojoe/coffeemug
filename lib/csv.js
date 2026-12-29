// Quotes a value for CSV. Text starting with = + - or @ gets a leading
// apostrophe, because spreadsheets would run it as a formula, and customers
// choose what goes in some of these fields.
function csvCell(value) {
  const text = String(value ?? "");
  const safe =
    typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

// The leading byte order mark makes Excel read symbols and accents correctly.
export function toCsv(rows) {
  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
