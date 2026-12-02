import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import * as XLSX from 'xlsx';
import type { Contribution, InKindReservation, Mosque, Need } from '@/db/schema';
import { formatCurrency, formatDateTime } from './formatters';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Renders crisp Arabic text cleanly onto a high-DPI HTML5 Canvas and embeds into jsPDF,
 * avoiding jsPDF's built-in Latin font corruption for Arabic RTL text.
 */
async function renderArabicCardToPdf(
  lines: Array<{ label: string; value: string; accent?: boolean }>,
  title: string,
  subtitle: string,
  filename: string,
  qrText?: string,
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Warm paper background
  ctx.fillStyle = '#F8F4EC';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header banner
  ctx.fillStyle = '#234E3F';
  ctx.fillRect(60, 60, 1120, 220);

  // Gold accent border
  ctx.strokeStyle = '#C2A26B';
  ctx.lineWidth = 4;
  ctx.strokeRect(68, 68, 1104, 204);

  ctx.textAlign = 'right';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#FFFCF5';
  ctx.font = 'bold 48px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif';
  ctx.fillText('عمّار — مساجد السعودية', 1130, 145);

  ctx.fillStyle = '#E5CFA9';
  ctx.font = '28px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(title, 1130, 205);

  ctx.fillStyle = '#B8D2C6';
  ctx.font = '22px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(subtitle, 1130, 248);

  // Main surface card
  ctx.fillStyle = '#FFFCF5';
  ctx.fillRect(60, 320, 1120, 1120);
  ctx.strokeStyle = '#E5CFA9';
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 320, 1120, 1120);

  let y = 410;
  for (const row of lines) {
    ctx.fillStyle = '#8A8375';
    ctx.font = '24px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif';
    ctx.fillText(row.label, 1130, y);

    ctx.fillStyle = row.accent ? '#234E3F' : '#26221C';
    ctx.font = row.accent
      ? 'bold 34px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif'
      : '600 28px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif';
    ctx.fillText(row.value, 1130, y + 44);

    ctx.strokeStyle = 'rgba(38, 34, 28, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(110, y + 66);
    ctx.lineTo(1130, y + 66);
    ctx.stroke();

    y += 108;
  }

  if (qrText) {
    try {
      const qrDataUrl = await QRCode.toDataURL(qrText, {
        width: 220,
        margin: 1,
        color: { dark: '#234E3F', light: '#FFFCF5' },
      });
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject();
        img.src = qrDataUrl;
      });
      ctx.drawImage(img, 110, 1160, 210, 210);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#696256';
      ctx.font = '18px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif';
      ctx.fillText('رمز تحقق تجريبي محلي', 215, 1398);
      ctx.textAlign = 'right';
    } catch {
      // Ignore QR embed failure
    }
  }

  // Footer disclaimer
  ctx.fillStyle = '#EFE8DA';
  ctx.fillRect(60, 1480, 1120, 190);
  ctx.fillStyle = '#26221C';
  ctx.font = 'bold 24px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif';
  ctx.fillText('إيصال استعراضي تجريبي — Demo Showcase Receipt', 1130, 1545);
  ctx.fillStyle = '#696256';
  ctx.font = '21px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif';
  ctx.fillText('هذا المستند صادر محليًا لأغراض العرض والتجربة ولا يمثل معاملة مالية أو بنكية حقيقية.', 1130, 1595);
  ctx.fillText(`تاريخ الإصدار: ${formatDateTime(new Date().toISOString())}`, 1130, 1635);

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const imgData = canvas.toDataURL('image/png');
  pdf.addImage(imgData, 'PNG', 0, 0, 595.28, 841.89);
  pdf.save(filename);
}

export async function exportContributionReceiptPdf(
  contribution: Contribution,
  need: Need | undefined,
  mosque: Mosque | undefined,
) {
  await renderArabicCardToPdf(
    [
      { label: 'رقم الإيصال التجريبي', value: contribution.receiptNo, accent: true },
      { label: 'اسم المساهم', value: contribution.donorDisplayName },
      { label: 'المسجد', value: mosque ? `${mosque.name} — ${mosque.city}` : contribution.mosqueId },
      { label: 'الاحتياج', value: need ? need.title : contribution.needId },
      { label: 'مبلغ المساهمة الافتراضية', value: formatCurrency(contribution.amount), accent: true },
      { label: 'الإهداء / التخصيص', value: contribution.giftTo || 'مساهمة عامة في إعمار المسجد' },
      { label: 'الدورية', value: contribution.recurringMonthly ? 'تبرع شهري مجدول (تجريبي)' : 'مساهمة لمرة واحدة' },
      { label: 'تاريخ العملية', value: formatDateTime(contribution.createdAt) },
    ],
    'إيصال مساهمة تجريبية',
    'توثيق محلي غير مالي — منصة عمّار الاستعراضية',
    `${contribution.receiptNo}.pdf`,
    JSON.stringify({ receipt: contribution.receiptNo, amount: contribution.amount, demo: true }),
  );
}

export async function exportReservationProofPdf(
  reservation: InKindReservation,
  need: Need | undefined,
  mosque: Mosque | undefined,
) {
  await renderArabicCardToPdf(
    [
      { label: 'رقم إثبات الاستلام / الحجز', value: reservation.receiptProofNo || reservation.code, accent: true },
      { label: 'رمز الحجز العيني', value: reservation.code },
      { label: 'المساهم', value: reservation.donorName },
      { label: 'المسجد', value: mosque ? `${mosque.name} — ${mosque.city}` : reservation.mosqueId },
      { label: 'البند العيني والكمية', value: `${need?.title ?? reservation.needId} (${reservation.quantity} وحدة)` },
      { label: 'الحالة الحالية', value: reservation.status === 'received' ? 'تم الاستلام والتوثيق' : 'حجز نشط' },
      { label: 'ملاحظة مدير المسجد', value: reservation.thankYouNote || 'شكراً لمبادرتكم الكريمة في خدمة بيوت الله.' },
      { label: 'تاريخ التحديث', value: formatDateTime(reservation.receivedAt || reservation.createdAt) },
    ],
    'شهادة توثيق مساهمة عينية',
    'سجل الاستلام المحلي — منصة عمّار الاستعراضية',
    `${reservation.code}.pdf`,
    reservation.qrPayload,
  );
}

export async function exportAdminSummaryPdf(summary: {
  mosqueCount: number;
  needCount: number;
  completedCount: number;
  totalContributed: number;
  activeReservations: number;
}) {
  await renderArabicCardToPdf(
    [
      { label: 'إجمالي المساجد المسجلة (تجريبية)', value: `${summary.mosqueCount} مسجدًا`, accent: true },
      { label: 'إجمالي الاحتياجات', value: `${summary.needCount} احتياج` },
      { label: 'الاحتياجات المكتملة التنفيذ', value: `${summary.completedCount} احتياج`, accent: true },
      { label: 'إجمالي المساهمات الافتراضية', value: formatCurrency(summary.totalContributed), accent: true },
      { label: 'الحجوزات العينية النشطة', value: `${summary.activeReservations} حجز` },
      { label: 'حالة التشغيل', value: 'محلي بالكامل — Offline-First IndexedDB' },
    ],
    'التقرير التنفيذي لمنصة عمّار',
    'تقرير إحصائي صادر من لوحة السوبر أدمن',
    `ammar-report-${new Date().toISOString().slice(0, 10)}.pdf`,
  );
}

export function exportRowsToCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const csvContent = '\uFEFF' + [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  triggerBlobDownload(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }), filename);
}

export function exportWorkbookExcel(
  filename: string,
  sheets: Array<{ name: string; rows: Array<Record<string, string | number | boolean>> }>,
) {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.json_to_sheet(sheet.rows);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  }
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerBlobDownload(
    new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    filename,
  );
}

export function exportJsonFile(filename: string, payload: unknown) {
  const json = JSON.stringify(payload, null, 2);
  triggerBlobDownload(new Blob([json], { type: 'application/json;charset=utf-8' }), filename);
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 240,
    margin: 1,
    color: { dark: '#234E3F', light: '#FFFCF5' },
  });
}
