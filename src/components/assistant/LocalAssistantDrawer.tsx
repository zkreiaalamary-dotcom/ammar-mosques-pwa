import { useMemo, useState } from 'react';
import { Bot, Compass, Search, Send, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getNeedRaisedAmount, useAmmarStore } from '@/store/useAmmarStore';
import { scoreArabicMatch } from '@/utils/arabicSearch';
import { formatCurrency } from '@/utils/formatters';
import { Button } from '../ui/Primitives';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  links?: Array<{ label: string; to: string }>;
}

export function LocalAssistantDrawer() {
  const navigate = useNavigate();
  const { activeAssistantOpen, setUiOverlay, mosques, needs, contributions } = useAmmarStore();
  const [query, setQuery] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'init',
      role: 'assistant',
      text: 'أهلاً بك في مساعد عمّار المحلي. أعمل وفق قواعد محلية ومحرك بحث عربي دون اتصال أو ذكاء اصطناعي سحابي. اسألني عن: الاحتياجات العاجلة، مساجد مدينة معينة، المكيفات، أو التبرع العيني.',
      links: [
        { label: 'استكشاف الاحتياجات العاجلة', to: '/explore?priority=critical' },
        { label: 'فتح الاستوديو 3D', to: '/studio' },
        { label: 'خريطة مساجد السعودية', to: '/atlas' },
      ],
    },
  ]);

  const suggestions = useMemo(
    () => [
      'أرني الاحتياجات العاجلة في مكة',
      'مساجد تحتاج صيانة مكيفات',
      'كيف أتبرع عينيًا برمز QR؟',
      'أريد جولة ثلاثية الأبعاد',
    ],
    [],
  );

  if (!activeAssistantOpen) return null;

  const answerLocally = (prompt: string): ChatTurn => {
    const clean = prompt.trim();
    const published = needs.filter((n) => n.published);

    if (/تبرع عيني|عيني|حجز|qr/i.test(clean)) {
      return {
        id: String(Date.now()),
        role: 'assistant',
        text: 'لتنفيذ تبرع عيني: افتح أي احتياج واضغط «تبرع عيني»، حدد الكمية وطريقة التسليم، وسيصدر رمز حجز QR ومؤقت لمدة 72 ساعة يمكنك تمديده أو تأكيد استلامه من لوحة مدير المسجد.',
        links: [{ label: 'تصفح الاحتياجات المفتوحة', to: '/explore' }],
      };
    }

    if (/3d|ثلاثي|نموذج|جوله|جولة/i.test(clean)) {
      return {
        id: String(Date.now()),
        role: 'assistant',
        text: 'يمكنك استكشاف المسجد التفاعلي ثلاثي الأبعاد، فتح المقطع الداخلي، التبديل بين إضاءة الصباح والليل، وتشغيل الاستعراض السينمائي من استوديو 3D.',
        links: [{ label: 'الانتقال إلى استوديو 3D', to: '/studio' }],
      };
    }

    const scoredNeeds = published
      .map((n) => {
        const m = mosques.find((item) => item.id === n.mosqueId);
        const score = scoreArabicMatch(clean, [
          n.title,
          n.category,
          n.description,
          m?.name ?? '',
          m?.city ?? '',
          m?.district ?? '',
          n.priority === 'critical' ? 'عاجل جدا' : n.priority === 'high' ? 'عاجل' : '',
        ]);
        return { n, m, score };
      })
      .filter((x) => x.score > 10)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (scoredNeeds.length > 0) {
      return {
        id: String(Date.now()),
        role: 'assistant',
        text: `وجدت ${scoredNeeds.length} احتياجات مطابقة في قاعدة البيانات المحلية:`,
        links: scoredNeeds.map(({ n, m }) => {
          const raised = getNeedRaisedAmount(n.id, contributions);
          return {
            label: `${n.title} — ${m?.name ?? ''} (${m?.city ?? ''}) · المتبقي ${formatCurrency(Math.max(0, n.cost - raised))}`,
            to: `/needs/${n.id}`,
          };
        }),
      };
    }

    return {
      id: String(Date.now()),
      role: 'assistant',
      text: 'لم أجد تطابقًا مباشرًا عبر القواعد المحلية. يمكنك استخدام الاستكشاف المتقدم أو الخريطة التفاعلية للوصول لأقرب مسجد.',
      links: [
        { label: 'استكشاف المساجد', to: '/explore' },
        { label: 'خريطة الأطلس', to: '/atlas' },
      ],
    };
  };

  const submitQuery = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: 'user', text: clean };
    const botTurn = answerLocally(clean);
    setTurns((prev) => [...prev, userTurn, botTurn]);
    setQuery('');
  };

  return (
    <div className="fixed inset-y-0 left-0 z-50 flex w-full max-w-md flex-col surface-card border-r border-[var(--ammar-border-strong)] shadow-2xl">
      <div className="flex items-center justify-between border-b border-[var(--ammar-border)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--ammar-primary)] text-white">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[var(--ammar-ink)]">مساعد عمّار المحلي</h3>
            <p className="text-[11px] text-[var(--ammar-ink-muted)]">
              محرك قواعد وبحث محلي (يعمل دون إنترنت — ليس نموذج ذكاء اصطناعي)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setUiOverlay('activeAssistantOpen', false)}
          aria-label="إغلاق المساعد"
          className="rounded-xl p-2 text-[var(--ammar-ink-muted)] hover:bg-[var(--ammar-surface-alt)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {turns.map((t) => (
          <div
            key={t.id}
            className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
              t.role === 'user'
                ? 'mr-8 bg-[var(--ammar-primary)] text-[#FFFCF5]'
                : 'ml-6 border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink)]'
            }`}
          >
            <p>{t.text}</p>
            {t.links && t.links.length > 0 && (
              <div className="mt-2.5 flex flex-col gap-1.5">
                {t.links.map((lnk) => (
                  <button
                    key={lnk.to}
                    type="button"
                    onClick={() => {
                      navigate(lnk.to);
                      setUiOverlay('activeAssistantOpen', false);
                    }}
                    className="flex items-center justify-between rounded-xl border border-[var(--ammar-border-strong)] bg-[var(--ammar-surface)] px-3 py-2 text-right font-semibold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)] hover:brightness-95 cursor-pointer"
                  >
                    <span>{lnk.label}</span>
                    <Compass className="h-3.5 w-3.5 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-[var(--ammar-border)] p-4 space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => submitQuery(s)}
              className="rounded-full border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-2.5 py-1 text-[11px] text-[var(--ammar-ink-muted)] hover:text-[var(--ammar-ink)] cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuery(query);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-[var(--ammar-ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اكتب سؤالك هنا..."
              className="w-full rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] py-2 pr-9 pl-3 text-xs text-[var(--ammar-ink)]"
            />
          </div>
          <Button type="submit" size="sm" variant="primary" aria-label="إرسال">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
