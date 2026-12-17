import { generatePdf, addDataTable } from "../core/pdfGenerator";
import { RED_FLAG_CATEGORY_LABELS } from "../../redFlags";

export interface TranscriptExportMessage {
  id?: string;
  timestamp?: string | number | null;
  senderName?: string;
  senderRole?: string;
  text?: string;
  messageType?: string;
  evidenceUrl?: string | null;
  redFlagged?: boolean;
  redFlagCategories?: string[];
}

export interface TranscriptExportOptions {
  title: string;
  subtitle: string;
  filenameBase: string;
  messages: TranscriptExportMessage[];
}

const formatIsoTimestamp = (value: string | number | null | undefined): string => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
};

const formatDisplayTimestamp = (value: string | number | null | undefined): string => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const formatMessageText = (msg: TranscriptExportMessage): string => {
  if (msg.messageType === "image") {
    return msg.text ? `[Image Attachment] ${msg.text}` : "[Image Attachment]";
  }
  if (msg.messageType === "file") {
    return msg.text ? `[File Attachment] ${msg.text}` : "[File Attachment]";
  }
  return String(msg.text || "");
};

const formatFlagCategories = (categories?: string[]): string => {
  if (!Array.isArray(categories) || categories.length === 0) return "";
  return categories.map((c) => RED_FLAG_CATEGORY_LABELS[c] || c).join("; ");
};

const sanitizeFilename = (name: string): string =>
  name.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

// Neutralize CSV formula injection (CWE-1236) and escape double quotes
const escapeCsvCell = (val: string | null | undefined): string => {
  const raw = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function exportTranscriptCsv(options: TranscriptExportOptions): void {
  const { filenameBase, messages } = options;
  const headers = [
    "Timestamp (ISO)",
    "Sender",
    "Role",
    "Flagged",
    "Flagged Categories",
    "Message",
    "Evidence / Attachment URL",
  ];

  const rows = [headers.join(",")];
  for (const m of messages) {
    rows.push(
      [
        escapeCsvCell(formatIsoTimestamp(m.timestamp)),
        escapeCsvCell(m.senderName || "Unknown"),
        escapeCsvCell(m.senderRole || "user"),
        escapeCsvCell(m.redFlagged ? "Yes" : "No"),
        escapeCsvCell(formatFlagCategories(m.redFlagCategories)),
        escapeCsvCell(formatMessageText(m)),
        escapeCsvCell(m.evidenceUrl || ""),
      ].join(",")
    );
  }

  const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${sanitizeFilename(filenameBase)}-${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTranscriptPdf(options: TranscriptExportOptions): void {
  const { title, subtitle, filenameBase, messages } = options;
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `${sanitizeFilename(filenameBase)}-${dateStamp}.pdf`;

  generatePdf(title, subtitle, undefined, "p", filename, (doc, autoTable, gen) => {
    addDataTable(doc, autoTable, gen, {
      title: `Messages (${messages.length})`,
      head: [["Timestamp", "Sender", "Role", "Message", "Safety Flag"]],
      data: messages,
      theme: "grid",
      fontSize: 8,
      columnStyles: {
        0: { cellWidth: 32 },
        1: { cellWidth: 28 },
        2: { cellWidth: 18 },
        3: { cellWidth: "auto" },
        4: { cellWidth: 28 },
      },
      mapFn: (m: TranscriptExportMessage) => {
        const body = m.evidenceUrl
          ? `${formatMessageText(m)}\n[Evidence: ${m.evidenceUrl}]`
          : formatMessageText(m);
        const flagInfo = m.redFlagged
          ? formatFlagCategories(m.redFlagCategories) || "Flagged"
          : "-";
        return [
          formatDisplayTimestamp(m.timestamp),
          m.senderName || "Unknown",
          (m.senderRole || "user").toUpperCase(),
          body,
          flagInfo,
        ];
      },
    });
  });
}
