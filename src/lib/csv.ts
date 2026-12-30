/**
 * Pure. RFC 4180-ish CSV: a cell is quoted if it contains a comma, a
 * quote (doubled), or a newline. Shared helper for hard rule 5 ("every
 * table is exportable to CSV from the admin UI") — reports is the
 * first table built against it; the rest of the admin UI's tables
 * still need this applied, tracked in DECISIONS.md.
 */
export function toCsv(rows: string[][]): string {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

function escapeCell(cell: string): string {
  if (/[",\n\r]/.test(cell)) {
    return `"${cell.replaceAll('"', '""')}"`;
  }
  return cell;
}
