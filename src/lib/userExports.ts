import * as XLSX from 'xlsx';
import type { AdminHealer, AdminSeeker } from './users';

const formatDate = (value: string | null) => {
  if (!value) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
};

// Neutralize CSV formula injection (CWE-1236) for spreadsheet software
export const sanitizeCsvCell = (value: string | null | undefined): string => {
  const raw = String(value ?? '');
  return /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
};

export const exportHealersCsv = (rows: AdminHealer[]) => {
  const worksheet = XLSX.utils.json_to_sheet(rows.map((row) => ({
    ID: sanitizeCsvCell(row.id),
    Name: sanitizeCsvCell(row.name),
    Email: sanitizeCsvCell(row.email),
    Subscription: sanitizeCsvCell(row.subscription),
    Status: sanitizeCsvCell(row.status),
    TotalEarnedUSD: row.totalEarned,
    JoinedDate: sanitizeCsvCell(formatDate(row.joinedDate)),
    Location: sanitizeCsvCell(row.location || ''),
    Rating: row.rating ?? '',
    ReviewCount: row.reviewCount ?? '',
  })));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Healers');
  XLSX.writeFile(workbook, 'ultrahealers-healers.csv', { bookType: 'csv' });
};

export const exportSeekersCsv = (rows: AdminSeeker[]) => {
  const worksheet = XLSX.utils.json_to_sheet(rows.map((row) => ({
    ID: sanitizeCsvCell(row.id),
    Name: sanitizeCsvCell(row.name),
    Email: sanitizeCsvCell(row.email),
    Status: sanitizeCsvCell(row.status),
    TotalSpentUSD: row.totalSpent,
    JoinedDate: sanitizeCsvCell(formatDate(row.joinedDate)),
    Location: sanitizeCsvCell(row.location || ''),
  })));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Seekers');
  XLSX.writeFile(workbook, 'ultrahealers-seekers.csv', { bookType: 'csv' });
};
