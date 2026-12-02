import { beforeEach, describe, expect, it } from 'vitest';
import { createSeedData } from '@/db/seed';
import {
  computeUserAchievements,
  getMosqueStats,
  getNeedRaisedAmount,
  useAmmarStore,
} from '@/store/useAmmarStore';
import { normalizeArabic, scoreArabicMatch } from '@/utils/arabicSearch';
import { estimateDistances, haversineDistanceKm } from '@/utils/geo';

describe('AMMAR Seed & Domain Integrity', () => {
  it('seeds at least 30 mosques, 150 needs, all 17+ categories, and the owner admin email', () => {
    const seed = createSeedData();
    expect(seed.mosques.length).toBeGreaterThanOrEqual(36);
    expect(seed.needs.length).toBeGreaterThanOrEqual(216);
    expect(Object.keys(seed.categories).length).toBeGreaterThanOrEqual(17);

    const owner = seed.users.find((u) => u.email === 'aaiforgot2010@gmail.com');
    expect(owner).toBeDefined();
    expect(owner?.role).toBe('admin');

    // Verify featured brief mosque #1 (مسجد النور العزيزية صيانة مكيف سبليت 1400 / 3200)
    const featuredNeed = seed.needs.find((n) => n.id === 'n001');
    expect(featuredNeed?.title).toBe('صيانة مكيف سبليت');
    expect(featuredNeed?.cost).toBe(3200);
    expect(getNeedRaisedAmount('n001', seed.contributions)).toBe(1400);
  });
});

describe('AMMAR Unified Store Coupled Lifecycle', () => {
  beforeEach(async () => {
    await useAmmarStore.getState().resetDemoData();
  });

  it('couples Manager Create -> Admin Approve -> Donor Cash + In-Kind -> Manager Receipt + Complete -> Persistence', async () => {
    const store = useAmmarStore;

    // 1. Manager creates a new need
    store.getState().switchRole('manager', 'manager');
    const created = store.getState().saveNeed({
      mosqueId: 'm01',
      title: 'مبرد مياه مزدوج للساحة',
      description: 'تأمين مبرد مياه إضافي عند المدخل الشرقي.',
      category: 'مياه',
      zone: 'water',
      quantity: 2,
      cost: 1000,
      priority: 'high',
    });
    expect(created.need.reviewStatus).toBe('pending');
    expect(created.need.published).toBe(false);

    // 2. Super Admin sees it pending and approves it
    store.getState().switchRole('admin', 'admin');
    expect(store.getState().needs.some((n) => n.id === created.need.id && n.reviewStatus === 'pending')).toBe(true);
    store.getState().moderateNeed(created.need.id, 'approved');
    const approvedNeed = store.getState().needs.find((n) => n.id === created.need.id);
    expect(approvedNeed?.reviewStatus).toBe('approved');
    expect(approvedNeed?.published).toBe(true);

    // 3. Donor simulates failure first (balance untouched), then contributes 1000 SAR
    store.getState().switchRole('donor', 'donor');
    const initialWallet = store.getState().users.find((u) => u.id === 'donor')!.walletBalance;

    const failedSim = store.getState().submitContribution({
      needId: created.need.id,
      amount: 500,
      simulateFailure: true,
    });
    expect(failedSim.ok).toBe(false);
    expect(store.getState().users.find((u) => u.id === 'donor')!.walletBalance).toBe(initialWallet);

    const successCash = store.getState().submitContribution({
      needId: created.need.id,
      amount: 1000,
      anonymous: true,
      giftTo: 'عن الوالدين',
      recurringMonthly: true,
    });
    expect(successCash.ok).toBe(true);
    expect(successCash.contribution?.donorDisplayName).toBe('فاعل خير');
    expect(store.getState().users.find((u) => u.id === 'donor')!.walletBalance).toBe(initialWallet - 1000);

    // Need should auto-transition to 'funded'
    expect(store.getState().needs.find((n) => n.id === created.need.id)?.executionStage).toBe('funded');

    // 4. Donor also creates an in-kind reservation & extends it
    const rsv = store.getState().createReservation({
      needId: created.need.id,
      quantity: 1,
      deliveryMethod: 'self_dropoff',
    });
    expect(rsv.ok).toBe(true);
    expect(rsv.reservation?.code).toMatch(/^RSV-2026-/);

    store.getState().extendReservation(rsv.reservation!.id);
    expect(store.getState().reservations.find((r) => r.id === rsv.reservation!.id)?.status).toBe('extended');

    // 5. Manager confirms receipt & marks execution completed
    store.getState().switchRole('manager', 'manager');
    store.getState().confirmReservationReceipt(rsv.reservation!.id, {
      thankYouNote: 'تم الاستلام والتوثيق.',
    });
    expect(store.getState().reservations.find((r) => r.id === rsv.reservation!.id)?.status).toBe('received');

    store.getState().advanceNeedExecution(created.need.id, 'completed');
    const finalNeed = store.getState().needs.find((n) => n.id === created.need.id);
    expect(finalNeed?.executionStage).toBe('completed');
    expect(finalNeed?.timeline.some((t) => t.stage === 'completed')).toBe(true);

    // Verify Mosque Stats, Achievements, Notifications & Backup Export/Import
    const mStats = getMosqueStats('m01', store.getState().needs, store.getState().contributions);
    expect(mStats.totalRaised).toBeGreaterThan(1000);

    const achievements = computeUserAchievements(
      'donor',
      store.getState().contributions,
      store.getState().reservations,
      store.getState().needs,
    );
    expect(achievements.find((a) => a.id === 'impact-witness')?.unlocked).toBe(true);

    const backup = store.getState().exportBackup();
    const importRes = store.getState().importBackup(backup);
    expect(importRes.ok).toBe(true);
  });
});

describe('Arabic Smart Search & Geo Math', () => {
  it('normalizes Arabic text and matches synonyms + minor typos', () => {
    expect(normalizeArabic('مَكّةُ المُكرَّمَة')).toBe('مكه المكرمه');
    expect(scoreArabicMatch('تبريد', ['صيانة مكيف سبليت'])).toBeGreaterThan(15);
    expect(scoreArabicMatch('مكيفا', ['صيانة مكيفات'])).toBeGreaterThan(12);
  });

  it('computes accurate Haversine straight-line and approximate road distances', () => {
    const makkah = { lat: 21.4225, lng: 39.8262 };
    const jeddah = { lat: 21.5433, lng: 39.1728 };
    const direct = haversineDistanceKm(makkah, jeddah);
    expect(direct).toBeGreaterThan(60);
    expect(direct).toBeLessThan(80);
    const est = estimateDistances(makkah, jeddah);
    expect(est!.approxRoadKm).toBeGreaterThan(est!.directKm);
  });
});
