import { assetUrl } from './assets';

export function formatCurrency(value: number): string {
  return (
    new Intl.NumberFormat('ar-SA-u-nu-latn', {
      maximumFractionDigits: 0,
    }).format(Math.round(value)) + ' ر.س'
  );
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('ar-SA-u-nu-latn', {
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Riyadh',
  }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Riyadh',
  }).format(date);
}

export function mosqueImageUrl(imageKey: string): string {
  const map: Record<string, string> = {
    najdi: 'images/mosque-najdi.webp',
    hejazi: 'images/mosque-hejazi.webp',
    madinah: 'images/mosque-madinah.webp',
    taif: 'images/mosque-taif.webp',
    eastern: 'images/mosque-eastern.webp',
    asir: 'images/mosque-asir.webp',
  };
  return assetUrl(map[imageKey] ?? 'images/mosque-najdi.webp');
}

export function formatCountdown(expiresIso: string, nowMs = Date.now()): string {
  const diff = new Date(expiresIso).getTime() - nowMs;
  if (diff <= 0) return 'منتهي الصلاحية';
  const totalHours = Math.floor(diff / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  if (days > 0) return `${days} يوم و ${hours} ساعة`;
  if (hours > 0) return `${hours} ساعة و ${mins} دقيقة`;
  return `${mins} دقيقة`;
}
