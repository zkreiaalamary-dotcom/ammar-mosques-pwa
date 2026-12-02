export function assetUrl(path: string): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}

export function absoluteAssetUrl(path: string): string {
  const resolved = assetUrl(path);
  if (typeof window === 'undefined') return resolved;
  return new URL(resolved, window.location.origin).toString();
}
