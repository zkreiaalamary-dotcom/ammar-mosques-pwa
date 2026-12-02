import { useEffect, useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { generateQrDataUrl } from '@/utils/exporters';
import { absoluteAssetUrl } from '@/utils/assets';
import { Button, Modal } from '../ui/Primitives';

export function ShareModal({
  open,
  onOpenChange,
  title,
  summary,
  urlPath,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  summary: string;
  urlPath: string;
}) {
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const fullUrl =
    typeof window !== 'undefined' ? absoluteAssetUrl(urlPath) : urlPath;

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    void generateQrDataUrl(fullUrl).then(setQrUrl);
  }, [open, fullUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${title}\n${summary}\n${fullUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: summary, url: fullUrl });
      } catch {
        // User cancelled native share
      }
    } else {
      await handleCopy();
    }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="مشاركة البيانات" subtitle={title}>
      <div className="space-y-4 text-center">
        {qrUrl && (
          <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-[var(--ammar-border)] bg-[#FFFCF5] p-3">
            <img src={qrUrl} alt="رمز QR للمشاركة" className="h-44 w-44" />
            <span className="mt-1 text-[11px] text-[#26221C]">امسح الرمز للوصول السريع</span>
          </div>
        )}
        <p className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3 text-right text-xs text-[var(--ammar-ink)]">
          {summary}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={() => void handleNativeShare()}>
            <Share2 className="h-4 w-4" />
            مشاركة عبر النظام
          </Button>
          <Button variant="secondary" onClick={() => void handleCopy()}>
            {copied ? <Check className="h-4 w-4 text-[#246A4D]" /> : <Copy className="h-4 w-4" />}
            {copied ? 'تم النسخ!' : 'نسخ الملخص والرابط'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
