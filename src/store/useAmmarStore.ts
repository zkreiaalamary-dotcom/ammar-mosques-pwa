import { create } from 'zustand';
import {
  clearIndexedDBSnapshot,
  loadSnapshotFromIndexedDB,
  saveSnapshotToIndexedDB,
} from '@/db/dexieDb';
import type {
  AmmarDatabaseSnapshot,
  AppSettings,
  AuditEvent,
  Contribution,
  DraftNeed,
  ExecutionStage,
  InKindReservation,
  InternalMessage,
  InventoryItem,
  MaintenanceTask,
  Mosque,
  MosqueReview,
  MosqueZoneId,
  Need,
  NotificationItem,
  PriorityLevel,
  ReviewStatus,
  UserAccount,
  UserProfilePrefs,
  UserRole,
} from '@/db/schema';
import { CATEGORY_CONFIG, createSeedData, SCHEMA_VERSION, ZONE_LABELS } from '@/db/seed';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'error' | 'info' | 'warning';
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
}

interface ContributeInput {
  needId: string;
  amount: number;
  anonymous?: boolean;
  giftTo?: string;
  recurringMonthly?: boolean;
  simulateFailure?: boolean;
}

interface ReserveInKindInput {
  needId: string;
  quantity: number;
  deliveryMethod: InKindReservation['deliveryMethod'];
}

interface SaveNeedInput {
  id?: string;
  mosqueId: string;
  title: string;
  description: string;
  category: string;
  zone: MosqueZoneId;
  quantity: number;
  unitLabel?: string;
  cost: number;
  priority: PriorityLevel;
  photo?: string;
}

interface AmmarStoreState extends AmmarDatabaseSnapshot {
  initialized: boolean;
  isOnline: boolean;
  toasts: ToastMessage[];
  activeAssistantOpen: boolean;
  activeNotificationsOpen: boolean;
  activeSearchOpen: boolean;
  compareDrawerOpen: boolean;

  // Lifecycle & persistence
  hydrate: () => Promise<void>;
  setOnlineStatus: (online: boolean) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  setUiOverlay: (
    key: 'activeAssistantOpen' | 'activeNotificationsOpen' | 'activeSearchOpen' | 'compareDrawerOpen',
    value: boolean,
  ) => void;

  // Role & Account
  switchRole: (role: UserRole, userId?: string) => void;
  topUpDemoWallet: (amount: number) => void;

  // Contributions & In-Kind
  submitContribution: (
    input: ContributeInput,
  ) => { ok: boolean; error?: string; contribution?: Contribution };
  cancelRecurringPledge: (pledgeId: string) => void;
  createReservation: (
    input: ReserveInKindInput,
  ) => { ok: boolean; error?: string; reservation?: InKindReservation };
  extendReservation: (reservationId: string) => void;
  cancelReservation: (reservationId: string) => void;
  confirmReservationReceipt: (
    reservationId: string,
    payload: { proofPhoto?: string; thankYouNote?: string },
  ) => void;

  // Needs & Execution Lifecycle
  saveNeed: (input: SaveNeedInput) => { ok: boolean; need: Need };
  deleteOrUnpublishNeed: (needId: string, mode: 'delete' | 'unpublish') => void;
  moderateNeed: (needId: string, decision: ReviewStatus, note?: string) => void;
  advanceNeedExecution: (
    needId: string,
    stage: ExecutionStage,
    note?: string,
    afterPhoto?: string,
  ) => void;
  saveDraftNeed: (draft: DraftNeed) => void;
  clearDraftNeed: (mosqueId: string) => void;

  // Profile interactions
  toggleFavoriteMosque: (mosqueId: string) => void;
  toggleSavedNeed: (needId: string) => void;
  recordMosqueView: (mosqueId: string) => void;
  toggleCompareMosque: (mosqueId: string) => void;
  clearCompareMosques: () => void;

  // Mosque Manager Ops
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'updatedAt'>) => void;
  adjustInventoryQty: (id: string, delta: number) => void;
  saveMaintenanceTask: (task: Omit<MaintenanceTask, 'id' | 'createdAt'>) => void;
  toggleMaintenanceTask: (id: string) => void;
  updateMosqueInfo: (mosqueId: string, patch: Partial<Mosque>) => void;
  addReview: (mosqueId: string, rating: number, comment: string) => void;
  sendInternalMessage: (mosqueId: string, subject: string, body: string) => void;
  replyInternalMessage: (messageId: string, reply: string) => void;
  sendThankYouToDonor: (mosqueId: string, userId: string, message: string) => void;

  // Admin Ops
  addMosque: (mosque: Omit<Mosque, 'id' | 'isIllustrative'>) => Mosque;
  updateUserAccount: (userId: string, patch: Partial<UserAccount>) => void;
  addCategory: (name: string, sampleItems: string[]) => void;
  broadcastNotification: (title: string, body: string, targetRole?: UserRole) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Settings & Backup
  updateSettings: (patch: Partial<AppSettings>) => void;
  exportBackup: () => AmmarDatabaseSnapshot;
  importBackup: (data: unknown) => { ok: boolean; error?: string };
  resetDemoData: () => Promise<void>;
}

const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function extractSnapshot(state: AmmarStoreState): AmmarDatabaseSnapshot {
  return {
    schemaVersion: SCHEMA_VERSION,
    revision: state.revision,
    activeRole: state.activeRole,
    activeUserId: state.activeUserId,
    users: state.users,
    mosques: state.mosques,
    needs: state.needs,
    contributions: state.contributions,
    reservations: state.reservations,
    notifications: state.notifications,
    events: state.events,
    inventory: state.inventory,
    maintenance: state.maintenance,
    reviews: state.reviews,
    messages: state.messages,
    recurring: state.recurring,
    categories: state.categories,
    drafts: state.drafts,
    profiles: state.profiles,
    settings: state.settings,
  };
}

const QUICK_META_KEY = 'ammar_quick_meta';

function writeQuickMeta(state: Pick<AmmarDatabaseSnapshot, 'activeRole' | 'activeUserId' | 'settings'>) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        QUICK_META_KEY,
        JSON.stringify({
          activeRole: state.activeRole,
          activeUserId: state.activeUserId,
          settings: state.settings,
        }),
      );
    }
  } catch {
    // Ignore storage restriction
  }
}

function readQuickMeta(): Partial<Pick<AmmarDatabaseSnapshot, 'activeRole' | 'activeUserId' | 'settings'>> | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(QUICK_META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

let draftPersistTimer: ReturnType<typeof setTimeout> | null = null;
function schedulePersist(state: AmmarStoreState, options?: { draftOnly?: boolean }) {
  const snap = extractSnapshot(state);
  if (options?.draftOnly) {
    if (draftPersistTimer) clearTimeout(draftPersistTimer);
    draftPersistTimer = setTimeout(() => {
      void saveSnapshotToIndexedDB(snap);
    }, 120);
    return;
  }
  if (draftPersistTimer) {
    clearTimeout(draftPersistTimer);
    draftPersistTimer = null;
  }
  writeQuickMeta(snap);
  void saveSnapshotToIndexedDB(snap);
}

const initialSeed = createSeedData();

export const useAmmarStore = create<AmmarStoreState>((set, get) => ({
  ...initialSeed,
  initialized: false,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  toasts: [],
  activeAssistantOpen: false,
  activeNotificationsOpen: false,
  activeSearchOpen: false,
  compareDrawerOpen: false,

  hydrate: async () => {
    const saved = await loadSnapshotFromIndexedDB();
    const quick = readQuickMeta();
    if (saved && Array.isArray(saved.mosques) && saved.mosques.length > 0) {
      const merged: AmmarDatabaseSnapshot = {
        ...saved,
        activeRole: quick?.activeRole ?? saved.activeRole,
        activeUserId: quick?.activeUserId ?? saved.activeUserId,
        settings: quick?.settings ? { ...saved.settings, ...quick.settings } : saved.settings,
      };
      set({ ...merged, initialized: true });
    } else {
      const fresh = createSeedData();
      const merged: AmmarDatabaseSnapshot = quick
        ? {
            ...fresh,
            activeRole: quick.activeRole ?? fresh.activeRole,
            activeUserId: quick.activeUserId ?? fresh.activeUserId,
            settings: quick.settings ? { ...fresh.settings, ...quick.settings } : fresh.settings,
          }
        : fresh;
      set({ ...merged, initialized: true });
      await saveSnapshotToIndexedDB(merged);
    }
  },

  setOnlineStatus: (online) => set({ isOnline: online }),

  pushToast: (toast) => {
    const id = uid('toast');
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4200);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setUiOverlay: (key, value) => set({ [key]: value } as Partial<AmmarStoreState>),

  switchRole: (role, userId) => {
    set((s) => {
      const matchingUser =
        (userId ? s.users.find((u) => u.id === userId) : s.users.find((u) => u.role === role)) ?? s.users[0];
      const evt: AuditEvent = {
        id: uid('evt'),
        action: 'ROLE_SWITCH',
        summary: `تبديل الحساب التجريبي إلى ${matchingUser.name} (${role})`,
        actorId: matchingUser.id,
        actorName: matchingUser.name,
        actorRole: role,
        createdAt: new Date().toISOString(),
      };
      const next = {
        activeRole: role,
        activeUserId: matchingUser.id,
        revision: s.revision + 1,
        events: [evt, ...s.events].slice(0, 200),
      };
      schedulePersist({ ...s, ...next });
      return next;
    });
  },

  topUpDemoWallet: (amount) => {
    if (amount <= 0) return;
    set((s) => {
      const users = s.users.map((u) =>
        u.id === s.activeUserId
          ? { ...u, walletBalance: u.walletBalance + amount, openingBalance: u.openingBalance + amount }
          : u,
      );
      const actor = users.find((u) => u.id === s.activeUserId) ?? users[0];
      const evt: AuditEvent = {
        id: uid('evt'),
        action: 'WALLET_TOPUP',
        summary: `شحن الرصيد الافتراضي بمبلغ ${amount} ر.س (تجريبي)`,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: s.activeRole,
        createdAt: new Date().toISOString(),
      };
      const next = { users, revision: s.revision + 1, events: [evt, ...s.events].slice(0, 200) };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم شحن المحفظة الافتراضية', description: `أضيف ${amount} ر.س لرصيد التجربة.`, tone: 'success' });
  },

  submitContribution: (input) => {
    const s = get();
    const need = s.needs.find((n) => n.id === input.needId);
    if (!need) return { ok: false, error: 'الاحتياج غير موجود.' };
    if (input.amount <= 0 || Number.isNaN(input.amount)) {
      return { ok: false, error: 'يرجى إدخال مبلغ مساهمة صحيح.' };
    }

    const activeUser = s.users.find((u) => u.id === s.activeUserId) ?? s.users[1];
    const shouldFail = input.simulateFailure || s.settings.enableDemoFailureTest;

    if (shouldFail) {
      const failEvt: AuditEvent = {
        id: uid('evt'),
        action: 'CONTRIBUTION_FAILED_SIM',
        summary: `محاكاة فشل مساهمة تجريبية بمبلغ ${input.amount} ر.س لـ ${need.title}`,
        actorId: activeUser.id,
        actorName: activeUser.name,
        actorRole: s.activeRole,
        mosqueId: need.mosqueId,
        needId: need.id,
        createdAt: new Date().toISOString(),
      };
      set((cur) => {
        const next = { events: [failEvt, ...cur.events].slice(0, 200), revision: cur.revision + 1 };
        schedulePersist({ ...cur, ...next });
        return next;
      });
      return { ok: false, error: 'تمت محاكاة فشل العملية التجريبية بنجاح (اختبار الفشل).' };
    }

    if (activeUser.role === 'visitor') {
      return { ok: false, error: 'يرجى التبديل إلى حساب متبرع لتنفيذ المساهمة الافتراضية.' };
    }

    if (activeUser.walletBalance < input.amount) {
      return { ok: false, error: 'الرصيد الافتراضي غير كافٍ. يمكنك شحن المحفظة الافتراضية فورًا.' };
    }

    const alreadyRaised = s.contributions
      .filter((c) => c.needId === need.id && c.status === 'succeeded')
      .reduce((acc, c) => acc + c.amount, 0);
    const newTotal = alreadyRaised + input.amount;
    const reachedGoal = newTotal >= need.cost;
    const nowIso = new Date().toISOString();
    const receiptNo = `AMR-2026-${String(1001 + s.contributions.length)}`;

    const contribution: Contribution = {
      id: uid('c'),
      receiptNo,
      userId: activeUser.id,
      donorDisplayName: input.anonymous ? 'فاعل خير' : activeUser.name,
      needId: need.id,
      mosqueId: need.mosqueId,
      amount: input.amount,
      kind: 'wallet',
      anonymous: Boolean(input.anonymous),
      giftTo: input.giftTo?.trim() ?? '',
      recurringMonthly: Boolean(input.recurringMonthly),
      createdAt: nowIso,
      status: 'succeeded',
    };

    const mosque = s.mosques.find((m) => m.id === need.mosqueId);

    set((cur) => {
      const users = cur.users.map((u) =>
        u.id === activeUser.id ? { ...u, walletBalance: Math.max(0, u.walletBalance - input.amount) } : u,
      );

      const needs = cur.needs.map((n) => {
        if (n.id !== need.id) return n;
        const nextStage: ExecutionStage = reachedGoal && n.executionStage === 'open' ? 'funded' : n.executionStage;
        const timeline = [
          ...n.timeline,
          {
            stage: 'contributed' as const,
            label: 'مساهمة مجتمعية جديدة',
            note: `${contribution.donorDisplayName} ساهم بمبلغ ${input.amount} ر.س`,
            actor: contribution.donorDisplayName,
            at: nowIso,
          },
          ...(reachedGoal && n.executionStage === 'open'
            ? [
                {
                  stage: 'funded' as const,
                  label: 'اكتمال التمويل',
                  note: 'اكتمل تمويل الاحتياج بنسبة 100% وأصبح جاهزًا للشراء والتركيب.',
                  actor: 'النظام المحلي',
                  at: nowIso,
                },
              ]
            : []),
        ];
        return { ...n, executionStage: nextStage, updatedAt: nowIso, timeline };
      });

      const recurring = input.recurringMonthly
        ? [
            {
              id: uid('rec'),
              userId: activeUser.id,
              needId: need.id,
              mosqueId: need.mosqueId,
              amount: input.amount,
              cadence: 'monthly' as const,
              active: true,
              nextChargeAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
              createdAt: nowIso,
            },
            ...cur.recurring,
          ]
        : cur.recurring;

      const newNotifs: NotificationItem[] = [
        {
          id: uid('notif'),
          userId: activeUser.id,
          targetRole: 'donor',
          title: `تم تسجيل مساهمتك (${receiptNo})`,
          body: `ساهمت بمبلغ ${input.amount} ر.س في ${need.title} — ${mosque?.name ?? ''}.`,
          category: 'contribution',
          link: `/needs/${need.id}`,
          read: false,
          createdAt: nowIso,
        },
        {
          id: uid('notif'),
          userId: 'manager',
          targetRole: 'manager',
          title: reachedGoal ? 'اكتمل تمويل احتياج في مسجدك' : 'مساهمة جديدة في مسجدك',
          body: `${contribution.donorDisplayName} ساهم بمبلغ ${input.amount} ر.س لـ ${need.title}.`,
          category: 'contribution',
          link: '/manager',
          read: false,
          createdAt: nowIso,
        },
      ];

      const evt: AuditEvent = {
        id: uid('evt'),
        action: 'CONTRIBUTION_CREATED',
        summary: `مساهمة تجريبية ${receiptNo} بمبلغ ${input.amount} ر.س لـ ${need.title}`,
        actorId: activeUser.id,
        actorName: activeUser.name,
        actorRole: cur.activeRole,
        mosqueId: need.mosqueId,
        needId: need.id,
        createdAt: nowIso,
      };

      const next = {
        users,
        needs,
        contributions: [contribution, ...cur.contributions],
        recurring,
        notifications: [...newNotifs, ...cur.notifications].slice(0, 120),
        events: [evt, ...cur.events].slice(0, 200),
        revision: cur.revision + 1,
      };
      schedulePersist({ ...cur, ...next });
      return next;
    });

    return { ok: true, contribution };
  },

  cancelRecurringPledge: (pledgeId) => {
    set((s) => {
      const recurring = s.recurring.map((r) => (r.id === pledgeId ? { ...r, active: false } : r));
      const next = { recurring, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم إيقاف المساهمة الدورية التجريبية', tone: 'info' });
  },

  createReservation: (input) => {
    const s = get();
    const need = s.needs.find((n) => n.id === input.needId);
    if (!need) return { ok: false, error: 'الاحتياج غير موجود.' };
    if (input.quantity <= 0) return { ok: false, error: 'يرجى تحديد كمية صحيحة.' };

    const activeUser = s.users.find((u) => u.id === s.activeUserId) ?? s.users[1];
    const nowIso = new Date().toISOString();
    const code = `RSV-2026-${String(500 + s.reservations.length)}`;
    const unitValue = Math.round(need.cost / Math.max(1, need.quantity));
    const reservation: InKindReservation = {
      id: uid('rsv'),
      code,
      qrPayload: JSON.stringify({ code, needId: need.id, mosqueId: need.mosqueId, qty: input.quantity, demo: true }),
      needId: need.id,
      mosqueId: need.mosqueId,
      userId: activeUser.id,
      donorName: activeUser.name,
      quantity: input.quantity,
      estimatedValue: Math.min(need.cost, unitValue * input.quantity),
      deliveryMethod: input.deliveryMethod,
      status: 'active',
      expiresAt: new Date(Date.now() + 72 * 3_600_000).toISOString(),
      createdAt: nowIso,
    };

    set((cur) => {
      const newNotifs: NotificationItem[] = [
        {
          id: uid('notif'),
          userId: 'manager',
          targetRole: 'manager',
          title: `حجز تبرع عيني جديد (${code})`,
          body: `حجز ${activeUser.name} عدد ${input.quantity} من "${need.title}" — يرجى تأكيد الاستلام عند الوصول.`,
          category: 'reservation',
          link: '/manager',
          read: false,
          createdAt: nowIso,
        },
        {
          id: uid('notif'),
          userId: activeUser.id,
          targetRole: 'donor',
          title: `تم تأكيد الحجز العيني ${code}`,
          body: `صالح لمدة 72 ساعة — يمكنك عرض رمز QR وتمديد المهلة من رحلتك.`,
          category: 'reservation',
          link: '/journey',
          read: false,
          createdAt: nowIso,
        },
      ];
      const evt: AuditEvent = {
        id: uid('evt'),
        action: 'RESERVATION_CREATED',
        summary: `إنشاء حجز عيني ${code} (${input.quantity} وحدة) لـ ${need.title}`,
        actorId: activeUser.id,
        actorName: activeUser.name,
        actorRole: cur.activeRole,
        mosqueId: need.mosqueId,
        needId: need.id,
        createdAt: nowIso,
      };
      const next = {
        reservations: [reservation, ...cur.reservations],
        notifications: [...newNotifs, ...cur.notifications].slice(0, 120),
        events: [evt, ...cur.events].slice(0, 200),
        revision: cur.revision + 1,
      };
      schedulePersist({ ...cur, ...next });
      return next;
    });
    return { ok: true, reservation };
  },

  extendReservation: (reservationId) => {
    set((s) => {
      const reservations = s.reservations.map((r) => {
        if (r.id !== reservationId) return r;
        const base = Math.max(Date.now(), new Date(r.expiresAt).getTime());
        return { ...r, status: 'extended' as const, expiresAt: new Date(base + 48 * 3_600_000).toISOString() };
      });
      const next = { reservations, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم تمديد مهلة الحجز العيني 48 ساعة إضافية', tone: 'success' });
  },

  cancelReservation: (reservationId) => {
    set((s) => {
      const target = s.reservations.find((r) => r.id === reservationId);
      const reservations = s.reservations.map((r) =>
        r.id === reservationId ? { ...r, status: 'cancelled' as const } : r,
      );
      const evt: AuditEvent = {
        id: uid('evt'),
        action: 'RESERVATION_CANCELLED',
        summary: `إلغاء الحجز العيني ${target?.code ?? reservationId}`,
        actorId: s.activeUserId,
        actorName: s.users.find((u) => u.id === s.activeUserId)?.name ?? 'مستخدم',
        actorRole: s.activeRole,
        mosqueId: target?.mosqueId,
        needId: target?.needId,
        createdAt: new Date().toISOString(),
      };
      const next = { reservations, events: [evt, ...s.events].slice(0, 200), revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم إلغاء الحجز العيني', tone: 'info' });
  },

  confirmReservationReceipt: (reservationId, payload) => {
    const nowIso = new Date().toISOString();
    set((s) => {
      const target = s.reservations.find((r) => r.id === reservationId);
      if (!target) return s;
      const proofNo = `RCV-${Date.now().toString().slice(-5)}`;
      const reservations = s.reservations.map((r) =>
        r.id === reservationId
          ? {
              ...r,
              status: 'received' as const,
              receivedAt: nowIso,
              proofPhoto: payload.proofPhoto || '/images/interior-after.webp',
              receiptProofNo: proofNo,
              thankYouNote: payload.thankYouNote || 'تم الاستلام بنجاح، جزاكم الله خيرًا.',
            }
          : r,
      );

      const needs = s.needs.map((n) => {
        if (n.id !== target.needId) return n;
        const nextStage: ExecutionStage = n.executionStage === 'open' || n.executionStage === 'funded' ? 'received' : n.executionStage;
        return {
          ...n,
          executionStage: nextStage,
          updatedAt: nowIso,
          timeline: [
            ...n.timeline,
            {
              stage: 'received' as const,
              label: `توثيق استلام تبرع عيني (${proofNo})`,
              note: payload.thankYouNote || `استلام ${target.quantity} وحدة من ${target.donorName}`,
              actor: 'مدير المسجد',
              at: nowIso,
              photo: payload.proofPhoto || '/images/interior-after.webp',
            },
          ],
        };
      });

      const notif: NotificationItem = {
        id: uid('notif'),
        userId: target.userId,
        targetRole: 'donor',
        title: `تم استلام مساهمتك العينية (${target.code})`,
        body: `أصدر مدير المسجد إثبات الاستلام رقم ${proofNo}. شكراً لعطائك!`,
        category: 'thankyou',
        link: `/needs/${target.needId}`,
        read: false,
        createdAt: nowIso,
      };

      const evt: AuditEvent = {
        id: uid('evt'),
        action: 'RESERVATION_RECEIVED',
        summary: `توثيق استلام الحجز ${target.code} وإصدار إثبات ${proofNo}`,
        actorId: s.activeUserId,
        actorName: s.users.find((u) => u.id === s.activeUserId)?.name ?? 'مدير المسجد',
        actorRole: s.activeRole,
        mosqueId: target.mosqueId,
        needId: target.needId,
        createdAt: nowIso,
      };

      const next = {
        reservations,
        needs,
        notifications: [notif, ...s.notifications].slice(0, 120),
        events: [evt, ...s.events].slice(0, 200),
        revision: s.revision + 1,
      };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم توثيق الاستلام وإصدار الشهادة وإشعار المتبرع', tone: 'success' });
  },

  saveNeed: (input) => {
    const s = get();
    const nowIso = new Date().toISOString();
    const actor = s.users.find((u) => u.id === s.activeUserId) ?? s.users[2];
    const cfg = CATEGORY_CONFIG[input.category];
    const existing = input.id ? s.needs.find((n) => n.id === input.id) : undefined;

    const need: Need = existing
      ? {
          ...existing,
          title: input.title,
          description: input.description,
          category: input.category,
          zone: input.zone,
          quantity: input.quantity,
          unitLabel: input.unitLabel ?? cfg?.unit ?? existing.unitLabel,
          cost: input.cost,
          priority: input.priority,
          photo: input.photo ?? existing.photo,
          updatedAt: nowIso,
        }
      : {
          id: uid('n'),
          mosqueId: input.mosqueId,
          title: input.title,
          description: input.description,
          category: input.category,
          zone: input.zone,
          quantity: input.quantity,
          unitLabel: input.unitLabel ?? cfg?.unit ?? 'وحدة',
          cost: input.cost,
          priority: input.priority,
          reviewStatus: s.activeRole === 'admin' ? 'approved' : 'pending',
          published: s.activeRole === 'admin',
          executionStage: 'open',
          photo: input.photo || '/images/interior-before.webp',
          afterPhoto: '',
          createdAt: nowIso,
          updatedAt: nowIso,
          timeline: [
            {
              stage: 'submitted',
              label: 'تقديم الاحتياج',
              note: `رصد الاحتياج في ${ZONE_LABELS[input.zone]} بانتظار اعتماد السوبر أدمن`,
              actor: actor.name,
              at: nowIso,
            },
          ],
        };

    set((cur) => {
      const needs = existing ? cur.needs.map((n) => (n.id === existing.id ? need : n)) : [need, ...cur.needs];
      const drafts = { ...cur.drafts };
      delete drafts[input.mosqueId];

      const newNotifs: NotificationItem[] = !existing && need.reviewStatus === 'pending'
        ? [
            {
              id: uid('notif'),
              userId: 'admin',
              targetRole: 'admin',
              title: 'احتياج جديد بانتظار الاعتماد',
              body: `أضاف ${actor.name} احتياج "${need.title}" للمراجعة والنشر.`,
              category: 'moderation',
              link: '/admin',
              read: false,
              createdAt: nowIso,
            },
          ]
        : [];

      const evt: AuditEvent = {
        id: uid('evt'),
        action: existing ? 'NEED_UPDATED' : 'NEED_CREATED',
        summary: `${existing ? 'تحديث' : 'إضافة'} الاحتياج: ${need.title}`,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: cur.activeRole,
        mosqueId: need.mosqueId,
        needId: need.id,
        createdAt: nowIso,
      };

      const next = {
        needs,
        drafts,
        notifications: [...newNotifs, ...cur.notifications].slice(0, 120),
        events: [evt, ...cur.events].slice(0, 200),
        revision: cur.revision + 1,
      };
      schedulePersist({ ...cur, ...next });
      return next;
    });

    return { ok: true, need };
  },

  deleteOrUnpublishNeed: (needId, mode) => {
    const nowIso = new Date().toISOString();
    set((s) => {
      const target = s.needs.find((n) => n.id === needId);
      const needs =
        mode === 'delete'
          ? s.needs.filter((n) => n.id !== needId)
          : s.needs.map((n) => (n.id === needId ? { ...n, published: false, updatedAt: nowIso } : n));
      const evt: AuditEvent = {
        id: uid('evt'),
        action: mode === 'delete' ? 'NEED_DELETED' : 'NEED_UNPUBLISHED',
        summary: `${mode === 'delete' ? 'حذف' : 'إلغاء نشر'} الاحتياج: ${target?.title ?? needId}`,
        actorId: s.activeUserId,
        actorName: s.users.find((u) => u.id === s.activeUserId)?.name ?? 'مشرف',
        actorRole: s.activeRole,
        mosqueId: target?.mosqueId,
        needId,
        createdAt: nowIso,
      };
      const next = { needs, events: [evt, ...s.events].slice(0, 200), revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: mode === 'delete' ? 'تم حذف الاحتياج' : 'تم إلغاء نشر الاحتياج', tone: 'info' });
  },

  moderateNeed: (needId, decision, note) => {
    const nowIso = new Date().toISOString();
    set((s) => {
      const actor = s.users.find((u) => u.id === s.activeUserId) ?? s.users[3];
      const target = s.needs.find((n) => n.id === needId);
      const needs = s.needs.map((n) => {
        if (n.id !== needId) return n;
        const published = decision === 'approved';
        const timeline = [
          ...n.timeline,
          {
            stage: 'approved' as const,
            label: decision === 'approved' ? 'اعتماد ونشر الاحتياج' : 'رفض أو تعليق الاحتياج',
            note: note || (decision === 'approved' ? 'تم الاعتماد من السوبر أدمن ونشره للجمهور.' : 'تم الرفض للمراجعة.'),
            actor: actor.name,
            at: nowIso,
          },
        ];
        return { ...n, reviewStatus: decision, published, updatedAt: nowIso, timeline };
      });

      const notif: NotificationItem = {
        id: uid('notif'),
        userId: 'manager',
        targetRole: 'manager',
        title: decision === 'approved' ? 'تم اعتماد احتياجك ونشره' : 'تمت مراجعة احتياجك',
        body: `القرار على "${target?.title ?? needId}": ${decision === 'approved' ? 'معتمد ومنشور الآن' : 'مرفوض'}.`,
        category: 'moderation',
        link: target ? `/mosques/${target.mosqueId}` : '/manager',
        read: false,
        createdAt: nowIso,
      };

      const evt: AuditEvent = {
        id: uid('evt'),
        action: `NEED_${decision.toUpperCase()}`,
        summary: `${decision === 'approved' ? 'اعتماد' : decision === 'rejected' ? 'رفض' : 'تعليق'} الاحتياج: ${target?.title ?? needId}`,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: s.activeRole,
        mosqueId: target?.mosqueId,
        needId,
        createdAt: nowIso,
      };

      const next = {
        needs,
        notifications: [notif, ...s.notifications].slice(0, 120),
        events: [evt, ...s.events].slice(0, 200),
        revision: s.revision + 1,
      };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({
      title: decision === 'approved' ? 'تم اعتماد الاحتياج ونشره مباشرة' : 'تم تحديث حالة المراجعة',
      tone: decision === 'approved' ? 'success' : 'warning',
    });
  },

  advanceNeedExecution: (needId, stage, note, afterPhoto) => {
    const nowIso = new Date().toISOString();
    set((s) => {
      const target = s.needs.find((n) => n.id === needId);
      if (!target) return s;
      const actor = s.users.find((u) => u.id === s.activeUserId) ?? s.users[2];
      const stageLabels: Record<ExecutionStage, string> = {
        open: 'مفتوح',
        funded: 'اكتمال التمويل',
        purchased: 'تأكيد الشراء',
        received: 'توثيق الاستلام',
        installed: 'التركيب والتشغيل',
        completed: 'اكتمال التنفيذ وظهور الأثر',
      };

      const needs = s.needs.map((n) => {
        if (n.id !== needId) return n;
        const resolvedAfter = stage === 'completed' ? afterPhoto || n.afterPhoto || '/images/interior-after.webp' : n.afterPhoto;
        return {
          ...n,
          executionStage: stage,
          afterPhoto: resolvedAfter,
          updatedAt: nowIso,
          timeline: [
            ...n.timeline,
            {
              stage,
              label: stageLabels[stage],
              note: note || `انتقلت حالة الاحتياج إلى: ${stageLabels[stage]}`,
              actor: actor.name,
              at: nowIso,
              photo: stage === 'completed' ? resolvedAfter : undefined,
            },
          ],
        };
      });

      // Notify contributors of this need
      const contributorIds = Array.from(
        new Set(s.contributions.filter((c) => c.needId === needId).map((c) => c.userId)),
      );
      const donorNotifs: NotificationItem[] = contributorIds.map((uidTarget) => ({
        id: uid('notif'),
        userId: uidTarget,
        targetRole: 'donor',
        title: `تحديث الأثر: ${stageLabels[stage]}`,
        body: `احتياج "${target.title}" وصل إلى مرحلة "${stageLabels[stage]}"${stage === 'completed' ? ' وتحدث في النموذج ثلاثي الأبعاد!' : '.'}`,
        category: 'execution',
        link: `/needs/${needId}`,
        read: false,
        createdAt: nowIso,
      }));

      const evt: AuditEvent = {
        id: uid('evt'),
        action: 'EXECUTION_STAGE_CHANGED',
        summary: `تحديث تنفيذ "${target.title}" إلى ${stageLabels[stage]}`,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: s.activeRole,
        mosqueId: target.mosqueId,
        needId,
        createdAt: nowIso,
      };

      const next = {
        needs,
        notifications: [...donorNotifs, ...s.notifications].slice(0, 120),
        events: [evt, ...s.events].slice(0, 200),
        revision: s.revision + 1,
      };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم تحديث مرحلة التنفيذ وجواز الأثر', tone: 'success' });
  },

  saveDraftNeed: (draft) => {
    set((s) => {
      const drafts = { ...s.drafts, [draft.mosqueId]: draft };
      schedulePersist({ ...s, drafts }, { draftOnly: true });
      return { drafts };
    });
  },

  clearDraftNeed: (mosqueId) => {
    set((s) => {
      const drafts = { ...s.drafts };
      delete drafts[mosqueId];
      schedulePersist({ ...s, drafts });
      return { drafts };
    });
  },

  toggleFavoriteMosque: (mosqueId) => {
    set((s) => {
      const current = s.profiles[s.activeUserId] ?? {
        favorites: [],
        savedNeeds: [],
        viewedMosques: [],
        compareMosques: [],
      };
      const exists = current.favorites.includes(mosqueId);
      const updated: UserProfilePrefs = {
        ...current,
        favorites: exists ? current.favorites.filter((id) => id !== mosqueId) : [mosqueId, ...current.favorites],
      };
      const profiles = { ...s.profiles, [s.activeUserId]: updated };
      schedulePersist({ ...s, profiles });
      return { profiles };
    });
  },

  toggleSavedNeed: (needId) => {
    set((s) => {
      const current = s.profiles[s.activeUserId] ?? {
        favorites: [],
        savedNeeds: [],
        viewedMosques: [],
        compareMosques: [],
      };
      const exists = current.savedNeeds.includes(needId);
      const updated: UserProfilePrefs = {
        ...current,
        savedNeeds: exists ? current.savedNeeds.filter((id) => id !== needId) : [needId, ...current.savedNeeds],
      };
      const profiles = { ...s.profiles, [s.activeUserId]: updated };
      schedulePersist({ ...s, profiles });
      return { profiles };
    });
  },

  recordMosqueView: (mosqueId) => {
    set((s) => {
      const current = s.profiles[s.activeUserId] ?? {
        favorites: [],
        savedNeeds: [],
        viewedMosques: [],
        compareMosques: [],
      };
      const updated: UserProfilePrefs = {
        ...current,
        viewedMosques: [mosqueId, ...current.viewedMosques.filter((id) => id !== mosqueId)].slice(0, 12),
      };
      const profiles = { ...s.profiles, [s.activeUserId]: updated };
      schedulePersist({ ...s, profiles });
      return { profiles };
    });
  },

  toggleCompareMosque: (mosqueId) => {
    set((s) => {
      const current = s.profiles[s.activeUserId] ?? {
        favorites: [],
        savedNeeds: [],
        viewedMosques: [],
        compareMosques: [],
      };
      const exists = current.compareMosques.includes(mosqueId);
      const list = exists
        ? current.compareMosques.filter((id) => id !== mosqueId)
        : [...current.compareMosques, mosqueId].slice(-3);
      const profiles = { ...s.profiles, [s.activeUserId]: { ...current, compareMosques: list } };
      schedulePersist({ ...s, profiles });
      return { profiles };
    });
  },

  clearCompareMosques: () => {
    set((s) => {
      const current = s.profiles[s.activeUserId] ?? {
        favorites: [],
        savedNeeds: [],
        viewedMosques: [],
        compareMosques: [],
      };
      const profiles = { ...s.profiles, [s.activeUserId]: { ...current, compareMosques: [] } };
      schedulePersist({ ...s, profiles });
      return { profiles };
    });
  },

  addInventoryItem: (item) => {
    set((s) => {
      const newItem: InventoryItem = { ...item, id: uid('inv'), updatedAt: new Date().toISOString() };
      const inventory = [newItem, ...s.inventory];
      const next = { inventory, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تمت إضافة الصنف إلى المخزون', tone: 'success' });
  },

  adjustInventoryQty: (id, delta) => {
    set((s) => {
      const inventory = s.inventory.map((i) =>
        i.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta), updatedAt: new Date().toISOString() } : i,
      );
      const next = { inventory, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
  },

  saveMaintenanceTask: (task) => {
    set((s) => {
      const newTask: MaintenanceTask = { ...task, id: uid('mnt'), createdAt: new Date().toISOString() };
      const maintenance = [newTask, ...s.maintenance];
      const next = { maintenance, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تمت إضافة مهمة الصيانة', tone: 'success' });
  },

  toggleMaintenanceTask: (id) => {
    set((s) => {
      const maintenance = s.maintenance.map((t) =>
        t.id === id ? { ...t, status: t.status === 'done' ? ('open' as const) : ('done' as const) } : t,
      );
      const next = { maintenance, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
  },

  updateMosqueInfo: (mosqueId, patch) => {
    set((s) => {
      const mosques = s.mosques.map((m) => (m.id === mosqueId ? { ...m, ...patch } : m));
      const evt: AuditEvent = {
        id: uid('evt'),
        action: 'MOSQUE_UPDATED',
        summary: `تحديث بيانات المسجد (${mosques.find((m) => m.id === mosqueId)?.name ?? mosqueId})`,
        actorId: s.activeUserId,
        actorName: s.users.find((u) => u.id === s.activeUserId)?.name ?? 'مشرف',
        actorRole: s.activeRole,
        mosqueId,
        createdAt: new Date().toISOString(),
      };
      const next = { mosques, events: [evt, ...s.events].slice(0, 200), revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم حفظ تحديثات المسجد', tone: 'success' });
  },

  addReview: (mosqueId, rating, comment) => {
    const clean = comment.trim();
    if (!clean) return;
    set((s) => {
      const actor = s.users.find((u) => u.id === s.activeUserId) ?? s.users[1];
      const rev: MosqueReview = {
        id: uid('rev'),
        mosqueId,
        userId: actor.id,
        authorName: actor.name,
        rating,
        comment: clean,
        createdAt: new Date().toISOString(),
      };
      const reviews = [rev, ...s.reviews];
      const next = { reviews, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم نشر التقييم التجريبي', tone: 'success' });
  },

  sendInternalMessage: (mosqueId, subject, body) => {
    if (!body.trim()) return;
    const nowIso = new Date().toISOString();
    set((s) => {
      const actor = s.users.find((u) => u.id === s.activeUserId) ?? s.users[1];
      const msg: InternalMessage = {
        id: uid('msg'),
        mosqueId,
        senderId: actor.id,
        senderName: actor.name,
        senderRole: s.activeRole,
        subject: subject.trim() || 'استفسار للمسجد',
        body: body.trim(),
        createdAt: nowIso,
      };
      const notif: NotificationItem = {
        id: uid('notif'),
        userId: 'manager',
        targetRole: 'manager',
        title: `رسالة داخلية جديدة: ${msg.subject}`,
        body: `من ${actor.name}: ${msg.body.slice(0, 80)}`,
        category: 'system',
        link: '/manager',
        read: false,
        createdAt: nowIso,
      };
      const next = {
        messages: [msg, ...s.messages],
        notifications: [notif, ...s.notifications].slice(0, 120),
        revision: s.revision + 1,
      };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم إرسال الرسالة الداخلية لمدير المسجد', tone: 'success' });
  },

  replyInternalMessage: (messageId, reply) => {
    if (!reply.trim()) return;
    const nowIso = new Date().toISOString();
    set((s) => {
      const target = s.messages.find((m) => m.id === messageId);
      const messages = s.messages.map((m) =>
        m.id === messageId ? { ...m, reply: reply.trim(), repliedAt: nowIso } : m,
      );
      const notif: NotificationItem | null = target
        ? {
            id: uid('notif'),
            userId: target.senderId,
            targetRole: target.senderRole,
            title: `رد مدير المسجد على: ${target.subject}`,
            body: reply.trim(),
            category: 'system',
            link: `/mosques/${target.mosqueId}`,
            read: false,
            createdAt: nowIso,
          }
        : null;
      const next = {
        messages,
        notifications: notif ? [notif, ...s.notifications].slice(0, 120) : s.notifications,
        revision: s.revision + 1,
      };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم إرسال الرد الداخلي', tone: 'success' });
  },

  sendThankYouToDonor: (mosqueId, userId, message) => {
    const nowIso = new Date().toISOString();
    set((s) => {
      const mosque = s.mosques.find((m) => m.id === mosqueId);
      const notif: NotificationItem = {
        id: uid('notif'),
        userId,
        targetRole: 'donor',
        title: `شكر وتقدير من ${mosque?.name ?? 'إدارة المسجد'}`,
        body: message,
        category: 'thankyou',
        link: `/mosques/${mosqueId}`,
        read: false,
        createdAt: nowIso,
      };
      const next = {
        notifications: [notif, ...s.notifications].slice(0, 120),
        revision: s.revision + 1,
      };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم إرسال رسالة الشكر التجريبية للمتبرع', tone: 'success' });
  },

  addMosque: (mosqueInput) => {
    const newMosque: Mosque = {
      ...mosqueInput,
      id: `m${String(get().mosques.length + 1).padStart(2, '0')}-${Date.now().toString(36).slice(-3)}`,
      isIllustrative: true,
    };
    set((s) => {
      const evt: AuditEvent = {
        id: uid('evt'),
        action: 'MOSQUE_CREATED',
        summary: `إضافة مسجد تجريبي جديد: ${newMosque.name} (${newMosque.city})`,
        actorId: s.activeUserId,
        actorName: s.users.find((u) => u.id === s.activeUserId)?.name ?? 'السوبر أدمن',
        actorRole: s.activeRole,
        mosqueId: newMosque.id,
        createdAt: new Date().toISOString(),
      };
      const next = {
        mosques: [newMosque, ...s.mosques],
        events: [evt, ...s.events].slice(0, 200),
        revision: s.revision + 1,
      };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تمت إضافة المسجد إلى قاعدة البيانات المحلية', tone: 'success' });
    return newMosque;
  },

  updateUserAccount: (userId, patch) => {
    set((s) => {
      const users = s.users.map((u) => (u.id === userId ? { ...u, ...patch } : u));
      const next = { users, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم تحديث بيانات الحساب التجريبي', tone: 'success' });
  },

  addCategory: (name, sampleItems) => {
    const clean = name.trim();
    if (!clean) return;
    set((s) => {
      const categories = { ...s.categories, [clean]: sampleItems.length ? sampleItems : [clean] };
      const next = { categories, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: `تمت إضافة التصنيف: ${clean}`, tone: 'success' });
  },

  broadcastNotification: (title, body, targetRole) => {
    const nowIso = new Date().toISOString();
    set((s) => {
      const notif: NotificationItem = {
        id: uid('notif'),
        userId: 'all',
        targetRole,
        title,
        body,
        category: 'system',
        read: false,
        createdAt: nowIso,
      };
      const next = {
        notifications: [notif, ...s.notifications].slice(0, 120),
        revision: s.revision + 1,
      };
      schedulePersist({ ...s, ...next });
      return next;
    });
    get().pushToast({ title: 'تم تعميم الإشعار الداخلي بنجاح', tone: 'success' });
  },

  markNotificationRead: (id) => {
    set((s) => {
      const notifications = s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      schedulePersist({ ...s, notifications });
      return { notifications };
    });
  },

  markAllNotificationsRead: () => {
    set((s) => {
      const notifications = s.notifications.map((n) => ({ ...n, read: true }));
      schedulePersist({ ...s, notifications });
      return { notifications };
    });
  },

  updateSettings: (patch) => {
    set((s) => {
      const settings = { ...s.settings, ...patch };
      const next = { settings, revision: s.revision + 1 };
      schedulePersist({ ...s, ...next });
      return next;
    });
  },

  exportBackup: () => extractSnapshot(get()),

  importBackup: (data) => {
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'صيغة ملف النسخة الاحتياطية غير صالحة.' };
    }
    const candidate = data as Partial<AmmarDatabaseSnapshot>;
    if (!Array.isArray(candidate.mosques) || !Array.isArray(candidate.needs) || !Array.isArray(candidate.users)) {
      return { ok: false, error: 'الملف لا يحتوي على جداول عمّار الأساسية.' };
    }
    const base = createSeedData();
    const merged: AmmarDatabaseSnapshot = {
      ...base,
      ...candidate,
      settings: { ...base.settings, ...(candidate.settings ?? {}) },
      revision: (candidate.revision ?? 1) + 1,
    };
    set({ ...merged, initialized: true });
    void saveSnapshotToIndexedDB(merged);
    get().pushToast({ title: 'تم استيراد النسخة الاحتياطية بنجاح', tone: 'success' });
    return { ok: true };
  },

  resetDemoData: async () => {
    await clearIndexedDBSnapshot();
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(QUICK_META_KEY);
    } catch {
      // Ignore storage restriction
    }
    const fresh = createSeedData();
    set({ ...fresh, initialized: true });
    writeQuickMeta(fresh);
    await saveSnapshotToIndexedDB(fresh);
    get().pushToast({ title: 'تمت استعادة البيانات الافتراضية بنجاح', tone: 'success' });
  },
}));

// Derived selectors
export function getNeedRaisedAmount(needId: string, contributions: Contribution[]): number {
  return contributions
    .filter((c) => c.needId === needId && c.status === 'succeeded')
    .reduce((acc, c) => acc + c.amount, 0);
}

export function getMosqueStats(
  mosqueId: string,
  needs: Need[],
  contributions: Contribution[],
) {
  const mNeeds = needs.filter((n) => n.mosqueId === mosqueId && n.published);
  const totalCost = mNeeds.reduce((s, n) => s + n.cost, 0);
  const totalRaised = mNeeds.reduce(
    (s, n) => s + Math.min(n.cost, getNeedRaisedAmount(n.id, contributions)),
    0,
  );
  const completedCount = mNeeds.filter((n) => n.executionStage === 'completed').length;
  const urgentCount = mNeeds.filter(
    (n) => (n.priority === 'critical' || n.priority === 'high') && n.executionStage === 'open',
  ).length;
  const fundingPct = totalCost > 0 ? Math.min(100, Math.round((totalRaised / totalCost) * 100)) : 100;
  return {
    totalNeeds: mNeeds.length,
    totalCost,
    totalRaised,
    completedCount,
    urgentCount,
    fundingPct,
  };
}

export function computeUserAchievements(
  userId: string,
  contributions: Contribution[],
  reservations: InKindReservation[],
  needs: Need[],
): AchievementBadge[] {
  const userContribs = contributions.filter((c) => c.userId === userId && c.status === 'succeeded');
  const userRes = reservations.filter((r) => r.userId === userId);
  const totalSpent = userContribs.reduce((s, c) => s + c.amount, 0);
  const uniqueMosques = new Set(userContribs.map((c) => c.mosqueId)).size;
  const completedSupported = userContribs.filter(
    (c) => needs.find((n) => n.id === c.needId)?.executionStage === 'completed',
  ).length;

  return [
    {
      id: 'first-step',
      title: 'لبنة الإعمار الأولى',
      description: 'تنفيذ أول مساهمة تجريبية لخدمة أحد بيوت الله',
      unlocked: userContribs.length >= 1,
      progressText: `${Math.min(1, userContribs.length)} / 1`,
    },
    {
      id: 'mosque-explorer',
      title: 'راعي عدة مساجد',
      description: 'المساهمة في احتياجات 3 مساجد مختلفة على الأقل',
      unlocked: uniqueMosques >= 3,
      progressText: `${Math.min(3, uniqueMosques)} / 3`,
    },
    {
      id: 'in-kind-pioneer',
      title: 'مبادر العطاء العيني',
      description: 'إنشاء حجز عيني موثق برمز QR',
      unlocked: userRes.length >= 1,
      progressText: `${Math.min(1, userRes.length)} / 1`,
    },
    {
      id: 'impact-witness',
      title: 'شاهد الأثر المكتمل',
      description: 'متابعة مساهمة حتى اكتمال التنفيذ وظهور الأثر البصري',
      unlocked: completedSupported >= 1,
      progressText: `${Math.min(1, completedSupported)} / 1`,
    },
    {
      id: 'generous-steward',
      title: 'وسام السخاء التجريبي',
      description: 'تجاوز إجمالي المساهمات الافتراضية 5,000 ر.س',
      unlocked: totalSpent >= 5000,
      progressText: `${Math.min(5000, totalSpent)} / 5000 ر.س`,
    },
  ];
}
