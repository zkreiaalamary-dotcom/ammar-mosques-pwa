import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Accessibility,
  Download,
  Moon,
  MoonStar,
  Palette,
  RotateCcw,
  Sliders,
  Sun,
  Upload,
  UserCog,
} from 'lucide-react';
import type { QualityTier, UserRole } from '@/db/schema';
import { ROLE_LABELS } from '@/db/seed';
import { useAmmarStore } from '@/store/useAmmarStore';
import { exportJsonFile } from '@/utils/exporters';
import { Button, Card } from '@/components/ui/Primitives';

const ACCENTS = [
  { name: 'أخضر مريمي (أساسي)', hex: '#234E3F' },
  { name: 'زمردي عميق', hex: '#1E5A46' },
  { name: 'زيتوني هادئ', hex: '#3A6B58' },
  { name: 'كحلي معماري', hex: '#244A5E' },
];

export function SettingsPage() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    activeRole,
    activeUserId,
    users,
    settings,
    switchRole,
    updateSettings,
    exportBackup,
    importBackup,
    resetDemoData,
    pushToast,
  } = useAmmarStore();

  const [importError, setImportError] = useState('');

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = importBackup(parsed);
      if (!res.ok) setImportError(res.error ?? 'تعذر استيراد الملف.');
    } catch {
      setImportError('ملف JSON غير صالح.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display-ar text-2xl sm:text-3xl font-bold text-[var(--ammar-ink)]">
          مختبر التخصيص وإعدادات التشغيل
        </h1>
        <p className="text-xs text-[var(--ammar-ink-muted)]">
          تبديل الحسابات التجريبية، المظهر الليلي، وضع كبار السن، الهوية الموسمية، جودة 3D، والنسخ الاحتياطي المحلي
        </p>
      </div>

      {/* Demo Role Switcher */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <UserCog className="h-5 w-5 text-[var(--ammar-gold)]" />
          <h2 className="text-base font-bold text-[var(--ammar-ink)]">مبدل الأدوار والحسابات التجريبية</h2>
        </div>
        <p className="text-xs text-[var(--ammar-ink-muted)]">
          هذه صلاحيات تجريبية محلية لاستعراض رحلة كل دور داخل المنصة، وليست نظام أمان إنتاجي.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(['visitor', 'donor', 'manager', 'admin'] as UserRole[]).map((role) => {
            const acc = users.find((u) => u.role === role);
            const active = activeRole === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => {
                  switchRole(role, acc?.id);
                  if (role === 'manager') navigate('/manager');
                  if (role === 'admin') navigate('/admin');
                }}
                className={`rounded-2xl border p-4 text-right transition cursor-pointer ${
                  active
                    ? 'border-[var(--ammar-primary)] bg-[var(--ammar-primary)]/10'
                    : 'border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] hover:border-[var(--ammar-gold)]'
                }`}
              >
                <div className="text-sm font-bold text-[var(--ammar-ink)]">
                  {ROLE_LABELS[role].title}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                  {acc?.name}
                </div>
                <div className="mt-1 text-[11px] text-[var(--ammar-ink-muted)]">
                  {ROLE_LABELS[role].subtitle}
                </div>
              </button>
            );
          })}
        </div>
        <div className="text-xs text-[var(--ammar-ink-muted)]">
          المعرف النشط حاليًا: <strong>{activeUserId}</strong>
        </div>
      </Card>

      {/* Theme, Accent, Season, Elderly Mode */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-[var(--ammar-gold)]" />
            <h2 className="text-base font-bold">الهوية البصرية والموسمية</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={settings.theme === 'light' ? 'primary' : 'secondary'}
              onClick={() => updateSettings({ theme: 'light' })}
            >
              <Sun className="h-4 w-4" />
              الوضع النهاري
            </Button>
            <Button
              variant={settings.theme === 'dark' ? 'primary' : 'secondary'}
              onClick={() => updateSettings({ theme: 'dark' })}
            >
              <Moon className="h-4 w-4" />
              الوضع الليلي (#151E1A)
            </Button>
            <Button
              variant={settings.season === 'ramadan' ? 'gold' : 'secondary'}
              onClick={() =>
                updateSettings({ season: settings.season === 'ramadan' ? 'standard' : 'ramadan' })
              }
            >
              <MoonStar className="h-4 w-4" />
              {settings.season === 'ramadan' ? 'وضع رمضان: مفعل' : 'تفعيل وضع رمضان'}
            </Button>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold">اللون الرئيسي للنظام</div>
            <div className="flex flex-wrap gap-2">
              {ACCENTS.map((a) => (
                <button
                  key={a.hex}
                  type="button"
                  onClick={() => updateSettings({ accent: a.hex })}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    settings.accent === a.hex
                      ? 'border-[var(--ammar-gold)] bg-[var(--ammar-surface-alt)]'
                      : 'border-[var(--ammar-border)]'
                  }`}
                >
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: a.hex }} />
                  <span>{a.name}</span>
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Accessibility className="h-5 w-5 text-[var(--ammar-gold)]" />
            <h2 className="text-base font-bold">إمكانية الوصول وجودة 3D</h2>
          </div>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between rounded-2xl bg-[var(--ammar-surface-alt)] p-3 cursor-pointer">
              <div>
                <div className="font-bold">وضع كبار السن</div>
                <div className="text-[var(--ammar-ink-muted)]">تكبير الخطوط والأزرار وتحسين التباين</div>
              </div>
              <input
                type="checkbox"
                checked={settings.elderlyMode}
                onChange={(e) => updateSettings({ elderlyMode: e.target.checked })}
                className="h-5 w-5 accent-[var(--ammar-primary)]"
              />
            </label>

            <label className="flex items-center justify-between rounded-2xl bg-[var(--ammar-surface-alt)] p-3 cursor-pointer">
              <div>
                <div className="font-bold">تفعيل الحركات والانتقالات</div>
                <div className="text-[var(--ammar-ink-muted)]">يمكن إيقافها لتقليل الحركة أو توفير البطارية</div>
              </div>
              <input
                type="checkbox"
                checked={settings.motion}
                onChange={(e) => updateSettings({ motion: e.target.checked })}
                className="h-5 w-5 accent-[var(--ammar-primary)]"
              />
            </label>

            <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold">
                  <Sliders className="h-4 w-4 text-[var(--ammar-gold)]" />
                  جودة التصيير ثلاثي الأبعاد
                </span>
                <strong>{settings.quality}</strong>
              </div>
              <select
                aria-label="جودة 3D"
                value={settings.quality}
                onChange={(e) => updateSettings({ quality: e.target.value as QualityTier })}
                className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] px-3 py-2 font-semibold"
              >
                <option value="auto">تلقائي حسب الجهاز (Auto)</option>
                <option value="high">جودة عالية (High)</option>
                <option value="balanced">متوازن (Balanced)</option>
                <option value="low">موفر للطاقة (Low)</option>
                <option value="2d">الوضع البديل ثنائي الأبعاد (2D Blueprint)</option>
              </select>
            </div>
          </div>
        </Card>
      </div>

      {/* Offline Backup / Import / Reset */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold">إدارة البيانات المحلية (IndexedDB) والنسخ الاحتياطي</h2>
        <p className="text-xs text-[var(--ammar-ink-muted)]">
          جميع تعديلاتك ومحفظتك ومساهماتك محفوظة محليًا في متصفحك وتستمر عند إغلاق التطبيق أو انقطاع الإنترنت.
        </p>

        <div className="flex flex-wrap gap-3">
          <Button
            variant="primary"
            onClick={() => {
              exportJsonFile(`ammar-backup-${new Date().toISOString().slice(0, 10)}.json`, exportBackup());
              pushToast({ title: 'تم تصدير النسخة الاحتياطية JSON', tone: 'success' });
            }}
          >
            <Download className="h-4 w-4" />
            تصدير نسخة احتياطية (JSON)
          </Button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={(e) => void handleImport(e)}
            className="hidden"
          />
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            استيراد نسخة احتياطية
          </Button>

          <Button variant="danger" onClick={() => void resetDemoData()}>
            <RotateCcw className="h-4 w-4" />
            إعادة ضبط البيانات التجريبية
          </Button>
        </div>

        {importError && <p className="text-xs font-semibold text-[#B44338]">{importError}</p>}
      </Card>
    </div>
  );
}
