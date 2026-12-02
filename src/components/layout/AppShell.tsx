import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  Box,
  Building2,
  Compass,
  Download,
  GitCompare,
  Home,
  LayoutDashboard,
  Map as MapIcon,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { ROLE_LABELS } from '@/db/seed';
import type { UserRole } from '@/db/schema';
import { getMosqueStats, useAmmarStore } from '@/store/useAmmarStore';
import { scoreArabicMatch } from '@/utils/arabicSearch';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { AmmarLogo } from '../ui/CategoryIcons';
import { Button, DemoDisclaimerPill, Modal } from '../ui/Primitives';
import { LocalAssistantDrawer } from '../assistant/LocalAssistantDrawer';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    activeRole,
    activeUserId,
    users,
    mosques,
    needs,
    contributions,
    notifications,
    settings,
    isOnline,
    toasts,
    dismissToast,
    switchRole,
    updateSettings,
    markNotificationRead,
    markAllNotificationsRead,
    activeNotificationsOpen,
    activeSearchOpen,
    compareDrawerOpen,
    setUiOverlay,
    profiles,
    toggleCompareMosque,
    clearCompareMosques,
  } = useAmmarStore();

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setUiOverlay('activeSearchOpen', !activeSearchOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSearchOpen, setUiOverlay]);

  const activeUser = users.find((u) => u.id === activeUserId) ?? users[0];
  const profile = profiles[activeUserId] ?? {
    favorites: [],
    savedNeeds: [],
    viewedMosques: [],
    compareMosques: [],
  };

  const myNotifications = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.userId === 'all' ||
          n.userId === activeUserId ||
          n.targetRole === activeRole,
      ),
    [notifications, activeUserId, activeRole],
  );
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  const navItems = useMemo(() => {
    const base = [
      { to: '/', label: 'الرئيسية', icon: Home },
      { to: '/explore', label: 'المساجد', icon: Building2 },
      { to: '/atlas', label: 'الأطلس', icon: MapIcon },
      { to: '/studio', label: 'استوديو 3D', icon: Box },
      { to: '/journey', label: 'رحلتي', icon: Compass },
    ];
    if (activeRole === 'manager') {
      base.push({ to: '/manager', label: 'إدارة المسجد', icon: LayoutDashboard });
    }
    if (activeRole === 'admin') {
      base.push({ to: '/admin', label: 'السوبر أدمن', icon: ShieldCheck });
    }
    base.push({ to: '/settings', label: 'التخصيص', icon: Settings });
    return base;
  }, [activeRole]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return { mosques: mosques.slice(0, 4), needs: needs.filter((n) => n.published).slice(0, 4) };
    const mHits = mosques
      .map((m) => ({ m, s: scoreArabicMatch(searchQuery, [m.name, m.city, m.district, m.description]) }))
      .filter((x) => x.s > 12)
      .sort((a, b) => b.s - a.s)
      .slice(0, 5)
      .map((x) => x.m);
    const nHits = needs
      .filter((n) => n.published)
      .map((n) => {
        const m = mosques.find((item) => item.id === n.mosqueId);
        return {
          n,
          s: scoreArabicMatch(searchQuery, [n.title, n.category, n.description, m?.name ?? '', m?.city ?? '']),
        };
      })
      .filter((x) => x.s > 12)
      .sort((a, b) => b.s - a.s)
      .slice(0, 5)
      .map((x) => x.n);
    return { mosques: mHits, needs: nHits };
  }, [searchQuery, mosques, needs]);

  const comparedMosques = useMemo(
    () => mosques.filter((m) => profile.compareMosques.includes(m.id)),
    [mosques, profile.compareMosques],
  );

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-[var(--ammar-bg)] text-[var(--ammar-ink)] pb-24 lg:pb-8">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--ammar-border)] glass-panel">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-5 lg:px-6">
          <Link to="/" className="shrink-0">
            <AmmarLogo
              size={34}
              subtitle={settings.season === 'ramadan' ? 'وضع رمضان المبارك · عرض تجريبي' : 'مساجد السعودية · عرض تجريبي'}
            />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="التنقل الرئيسي" className="hidden lg:flex items-center gap-0.5 xl:gap-1 rounded-2xl bg-[var(--ammar-surface-alt)] p-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1 xl:gap-1.5 rounded-xl px-2 xl:px-3 py-1.5 xl:py-2 text-[11px] xl:text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? 'bg-[var(--ammar-primary)] text-[#FFFCF5] shadow-sm'
                      : 'text-[var(--ammar-ink-muted)] hover:text-[var(--ammar-ink)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Actions Cluster */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Online/Offline status */}
            <span
              className={`hidden sm:inline-flex items-center gap-1 rounded-full border px-2 xl:px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                isOnline
                  ? 'border-[#246A4D]/30 bg-[#246A4D]/10 text-[#246A4D] dark:text-[#8EE0B9]'
                  : 'border-[#C2A26B]/45 bg-[#C2A26B]/18 text-[#7A5922] dark:text-[#E5CFA9]'
              }`}
              title={isOnline ? 'متصل — المخزن المحلي نشط' : 'وضع عدم الاتصال — جميع الوظائف المحلية تعمل'}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              <span className="hidden xl:inline">{isOnline ? 'محلي جاهز' : 'دون إنترنت'}</span>
              {!isOnline && <span className="xl:hidden">أوفلاين</span>}
            </span>

            {/* Global Search */}
            <button
              type="button"
              onClick={() => setUiOverlay('activeSearchOpen', true)}
              aria-label="بحث ذكي"
              className="flex items-center gap-1 rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] p-1.5 sm:px-2.5 sm:py-2 text-xs font-medium text-[var(--ammar-ink-muted)] hover:text-[var(--ammar-ink)] cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span className="hidden xl:inline">بحث</span>
              <kbd className="hidden xl:inline rounded bg-[var(--ammar-surface-alt)] px-1.5 py-0.5 text-[10px]">
                Ctrl+K
              </kbd>
            </button>

            {/* Compare Drawer trigger */}
            {profile.compareMosques.length > 0 && (
              <button
                type="button"
                onClick={() => setUiOverlay('compareDrawerOpen', true)}
                aria-label="مقارنة المساجد"
                className="relative rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] p-1.5 sm:p-2 text-[var(--ammar-ink)] hover:border-[var(--ammar-gold)] cursor-pointer"
              >
                <GitCompare className="h-4 w-4" />
                <span className="absolute -top-1 -left-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--ammar-gold)] text-[10px] font-bold text-[#1A1611]">
                  {profile.compareMosques.length}
                </span>
              </button>
            )}

            {/* Local Assistant */}
            <button
              type="button"
              onClick={() => setUiOverlay('activeAssistantOpen', true)}
              aria-label="مساعد عمّار المحلي"
              className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] p-1.5 sm:p-2 text-[var(--ammar-ink)] hover:border-[var(--ammar-gold)] cursor-pointer"
            >
              <Bot className="h-4 w-4" />
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => setUiOverlay('activeNotificationsOpen', true)}
              aria-label="مركز الإشعارات"
              className="relative rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] p-1.5 sm:p-2 text-[var(--ammar-ink)] hover:border-[var(--ammar-gold)] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -left-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B44338] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Theme Quick Toggle */}
            <button
              type="button"
              onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
              aria-label={settings.theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
              className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] p-1.5 sm:p-2 text-[var(--ammar-ink)] hover:border-[var(--ammar-gold)] cursor-pointer"
            >
              {settings.theme === 'dark' ? <Sun className="h-4 w-4 text-[#C2A26B]" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Quick Role Switcher */}
            <div className="hidden sm:flex items-center gap-1 rounded-2xl border border-[var(--ammar-border-strong)] bg-[var(--ammar-surface)] px-2 py-1 max-w-[130px] xl:max-w-none">
              <UserCheck className="h-3.5 w-3.5 shrink-0 text-[var(--ammar-gold)]" />
              <select
                aria-label="تبديل الدور التجريبي"
                value={activeRole}
                onChange={(e) => {
                  const role = e.target.value as UserRole;
                  switchRole(role);
                  if (role === 'manager') navigate('/manager');
                  else if (role === 'admin') navigate('/admin');
                }}
                className="w-full bg-transparent text-[11px] xl:text-xs font-bold text-[var(--ammar-ink)] focus:outline-none cursor-pointer truncate"
              >
                <option value="visitor" className="bg-[var(--ammar-surface)] text-[var(--ammar-ink)]">
                  زائر
                </option>
                <option value="donor" className="bg-[var(--ammar-surface)] text-[var(--ammar-ink)]">
                  متبرع ({activeUser.role === 'donor' ? activeUser.name : 'سارة العتيبي'})
                </option>
                <option value="manager" className="bg-[var(--ammar-surface)] text-[var(--ammar-ink)]">
                  مدير مسجد
                </option>
                <option value="admin" className="bg-[var(--ammar-surface)] text-[var(--ammar-ink)]">
                  سوبر أدمن
                </option>
              </select>
            </div>

            {installPrompt && (
              <Button size="sm" variant="gold" onClick={() => void handleInstallPwa()}>
                <Download className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">تثبيت التطبيق</span>
              </Button>
            )}
          </div>
        </div>

        {/* Subtle Demo & Season Strip */}
        <div className="border-t border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)]/65 px-4 py-1 text-[11px] text-[var(--ammar-ink-muted)]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <DemoDisclaimerPill compact />
              <span className="hidden md:inline">
                الدور الحالي: <strong className="text-[var(--ammar-ink)]">{ROLE_LABELS[activeRole].title}</strong> ({activeUser.name})
              </span>
            </div>
            <div className="flex items-center gap-2">
              {settings.elderlyMode && (
                <span className="rounded-full bg-[var(--ammar-primary)] px-2 py-0.5 text-[10px] font-bold text-white">
                  وضع كبار السن
                </span>
              )}
              {settings.season === 'ramadan' && (
                <span className="rounded-full bg-[#C2A26B] px-2 py-0.5 text-[10px] font-bold text-[#1A1611]">
                  الهوية الموسمية: رمضان
                </span>
              )}
              <Link to="/settings" className="font-semibold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)] hover:underline">
                إعدادات العرض والأدوار
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>

      {/* Footer */}
      <footer className="mx-auto mt-10 w-full max-w-7xl px-4 pb-6 sm:px-6">
        <div className="surface-card rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--ammar-ink-muted)]">
          <div>
            <div className="font-bold text-[var(--ammar-ink)]">
              عمّار — منصة استعراضية تفاعلية ثلاثية الأبعاد لإعمار مساجد السعودية
            </div>
            <p className="mt-1">
              جميع المساجد والإحداثيات والعمليات المالية والعينية بيانات عرض تجريبية محلية محفوظة في IndexedDB وتعمل دون إنترنت.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/studio" className="rounded-xl bg-[var(--ammar-surface-alt)] px-3 py-1.5 font-semibold text-[var(--ammar-ink)]">
              استوديو 3D
            </Link>
            <Link to="/atlas" className="rounded-xl bg-[var(--ammar-surface-alt)] px-3 py-1.5 font-semibold text-[var(--ammar-ink)]">
              أطلس المساجد
            </Link>
            <Link to="/settings" className="rounded-xl bg-[var(--ammar-surface-alt)] px-3 py-1.5 font-semibold text-[var(--ammar-ink)]">
              النسخ الاحتياطي والإعدادات
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Floating Dock */}
      <nav
        aria-label="شريط التنقل السفلي"
        className="fixed bottom-2.5 inset-x-2.5 z-40 grid grid-cols-6 gap-0.5 rounded-3xl glass-panel px-1.5 py-1.5 lg:hidden"
      >
        {navItems.slice(0, 6).map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[9.5px] font-semibold transition ${
                active ? 'bg-[var(--ammar-primary)] text-[#FFFCF5]' : 'text-[var(--ammar-ink-muted)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="w-full truncate text-center">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Global Smart Search Modal */}
      <Modal
        open={activeSearchOpen}
        onOpenChange={(v) => setUiOverlay('activeSearchOpen', v)}
        title="البحث الذكي المحلي"
        subtitle="ابحث بالاسم أو المدينة أو الحي أو المرادفات (مثل: تبريد، سقيا، قران)"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[var(--ammar-ink-muted)]" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن مسجد النور، مكة، مكيفات، كراسي..."
              className="w-full rounded-2xl border border-[var(--ammar-border-strong)] bg-[var(--ammar-surface-alt)] py-2.5 pr-10 pl-3 text-sm text-[var(--ammar-ink)]"
            />
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto">
            {searchResults.mosques.length > 0 && (
              <div>
                <h4 className="mb-1.5 text-xs font-bold text-[var(--ammar-ink-muted)]">المساجد</h4>
                <div className="space-y-1.5">
                  {searchResults.mosques.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setUiOverlay('activeSearchOpen', false);
                        navigate(`/mosques/${m.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3.5 py-2 text-right text-xs hover:border-[var(--ammar-gold)] cursor-pointer"
                    >
                      <span className="font-bold text-[var(--ammar-ink)]">{m.name}</span>
                      <span className="text-[var(--ammar-ink-muted)]">
                        {m.city} · {m.district}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.needs.length > 0 && (
              <div>
                <h4 className="mb-1.5 text-xs font-bold text-[var(--ammar-ink-muted)]">الاحتياجات</h4>
                <div className="space-y-1.5">
                  {searchResults.needs.map((n) => {
                    const m = mosques.find((item) => item.id === n.mosqueId);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setUiOverlay('activeSearchOpen', false);
                          navigate(`/needs/${n.id}`);
                        }}
                        className="flex w-full items-center justify-between rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3.5 py-2 text-right text-xs hover:border-[var(--ammar-gold)] cursor-pointer"
                      >
                        <div>
                          <div className="font-bold text-[var(--ammar-ink)]">{n.title}</div>
                          <div className="text-[11px] text-[var(--ammar-ink-muted)]">
                            {m?.name} · {n.category}
                          </div>
                        </div>
                        <span className="font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                          {formatCurrency(n.cost)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Notifications Drawer */}
      {activeNotificationsOpen && (
        <div className="fixed inset-y-0 left-0 z-50 flex w-full max-w-md flex-col surface-card border-r border-[var(--ammar-border-strong)] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[var(--ammar-border)] px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--ammar-ink)]">مركز الإشعارات الداخلية</h3>
              <p className="text-[11px] text-[var(--ammar-ink-muted)]">
                تتولد تلقائيًا عند المساهمات والحجوزات واعتماد الاحتياجات
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={markAllNotificationsRead}>
                تحديد الكل كمقروء
              </Button>
              <button
                type="button"
                aria-label="إغلاق الإشعارات"
                onClick={() => setUiOverlay('activeNotificationsOpen', false)}
                className="rounded-xl p-2 text-[var(--ammar-ink-muted)] hover:bg-[var(--ammar-surface-alt)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
            {myNotifications.length === 0 ? (
              <p className="py-10 text-center text-xs text-[var(--ammar-ink-muted)]">لا توجد إشعارات حاليًا.</p>
            ) : (
              myNotifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    if (n.link) {
                      navigate(n.link);
                      setUiOverlay('activeNotificationsOpen', false);
                    }
                  }}
                  className={`w-full rounded-2xl border p-3.5 text-right transition cursor-pointer ${
                    n.read
                      ? 'border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)]/50 opacity-80'
                      : 'border-[var(--ammar-gold)]/50 bg-[var(--ammar-surface-alt)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--ammar-ink)]">{n.title}</span>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-[var(--ammar-gold)]" />}
                  </div>
                  <p className="mt-1 text-xs text-[var(--ammar-ink-muted)]">{n.body}</p>
                  <div className="mt-1.5 text-[10px] text-[var(--ammar-ink-soft)]">
                    {formatDateTime(n.createdAt)}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Compare Mosques Modal */}
      <Modal
        open={compareDrawerOpen}
        onOpenChange={(v) => setUiOverlay('compareDrawerOpen', v)}
        title="مقارنة المساجد"
        subtitle="قارن حتى 3 مساجد من حيث السعة والاحتياجات ونسبة الإعمار"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          {comparedMosques.length === 0 ? (
            <p className="text-sm text-[var(--ammar-ink-muted)]">لم تختر أي مسجد للمقارنة بعد.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {comparedMosques.map((m) => {
                const stats = getMosqueStats(m.id, needs, contributions);
                return (
                  <div key={m.id} className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-[var(--ammar-ink)]">{m.name}</h4>
                        <p className="text-[var(--ammar-ink-muted)]">
                          {m.city} · {m.district}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCompareMosque(m.id)}
                        className="text-[var(--ammar-ink-muted)] hover:text-[#B44338]"
                      >
                        إزالة
                      </button>
                    </div>
                    <div className="space-y-1 pt-2 border-t border-[var(--ammar-border)]">
                      <div className="flex justify-between">
                        <span>السعة التقديرية:</span>
                        <strong>{m.capacity} مصلٍ</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>نسبة الإعمار الممول:</span>
                        <strong>{stats.fundingPct}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>الاحتياجات المنشورة:</span>
                        <strong>{stats.totalNeeds}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>الاحتياجات العاجلة:</span>
                        <strong className="text-[#B44338]">{stats.urgentCount}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>مصلى نساء:</span>
                        <strong>{m.hasWomenSection ? 'متوفر' : 'غير متوفر'}</strong>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="w-full mt-2"
                      onClick={() => {
                        setUiOverlay('compareDrawerOpen', false);
                        navigate(`/mosques/${m.id}`);
                      }}
                    >
                      عرض المسجد
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
          {comparedMosques.length > 0 && (
            <div className="flex justify-end">
              <Button size="sm" variant="ghost" onClick={clearCompareMosques}>
                مسح قائمة المقارنة
              </Button>
            </div>
          )}
        </div>
      </Modal>

      <LocalAssistantDrawer />

      {/* Toast Stack */}
      <div className="fixed bottom-20 left-4 z-50 flex flex-col gap-2 lg:bottom-6 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="glass-panel flex items-start justify-between gap-3 rounded-2xl px-4 py-3 text-xs shadow-xl"
          >
            <div className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ammar-gold)]" />
              <div>
                <div className="font-bold text-[var(--ammar-ink)]">{t.title}</div>
                {t.description && (
                  <p className="mt-0.5 text-[var(--ammar-ink-muted)]">{t.description}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="إغلاق التنبيه"
              className="text-[var(--ammar-ink-muted)] hover:text-[var(--ammar-ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
