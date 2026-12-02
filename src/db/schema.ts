export type UserRole = 'visitor' | 'donor' | 'manager' | 'admin';

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'normal';

export type ReviewStatus = 'approved' | 'pending' | 'rejected';

export type ExecutionStage =
  | 'open'
  | 'funded'
  | 'purchased'
  | 'received'
  | 'installed'
  | 'completed';

export type MosqueZoneId =
  | 'dome'
  | 'minaret'
  | 'entrance'
  | 'windows'
  | 'court'
  | 'men'
  | 'women'
  | 'wudu'
  | 'ac'
  | 'water'
  | 'carpet'
  | 'books'
  | 'lights'
  | 'speaker';

export type LightingPreset = 'morning' | 'day' | 'sunset' | 'night';

export type QualityTier = 'auto' | 'high' | 'balanced' | 'low' | '2d';

export interface Mosque {
  id: string;
  name: string;
  city: string;
  region: string;
  district: string;
  lat: number;
  lng: number;
  imageKey: string;
  beforeImageKey: string;
  afterImageKey: string;
  capacity: number;
  builtYearHijri: number;
  facilities: string[];
  description: string;
  hasWomenSection: boolean;
  hasParking: boolean;
  wuduStations: number;
  active: boolean;
  isIllustrative: boolean;
}

export interface ImpactTimelineEntry {
  stage: ExecutionStage | 'submitted' | 'approved' | 'contributed';
  label: string;
  note: string;
  actor: string;
  at: string;
  photo?: string;
}

export interface Need {
  id: string;
  mosqueId: string;
  title: string;
  description: string;
  category: string;
  zone: MosqueZoneId;
  quantity: number;
  unitLabel: string;
  cost: number;
  priority: PriorityLevel;
  reviewStatus: ReviewStatus;
  published: boolean;
  executionStage: ExecutionStage;
  photo?: string;
  afterPhoto?: string;
  createdAt: string;
  updatedAt: string;
  seasonal?: boolean;
  timeline: ImpactTimelineEntry[];
}

export interface Contribution {
  id: string;
  receiptNo: string;
  userId: string;
  donorDisplayName: string;
  needId: string;
  mosqueId: string;
  amount: number;
  kind: 'cash' | 'wallet';
  anonymous: boolean;
  giftTo: string;
  recurringMonthly: boolean;
  createdAt: string;
  status: 'succeeded' | 'failed';
}

export interface InKindReservation {
  id: string;
  code: string;
  qrPayload: string;
  needId: string;
  mosqueId: string;
  userId: string;
  donorName: string;
  quantity: number;
  estimatedValue: number;
  deliveryMethod: 'self_dropoff' | 'mosque_pickup' | 'courier_demo';
  status: 'active' | 'extended' | 'received' | 'cancelled' | 'expired';
  expiresAt: string;
  createdAt: string;
  receivedAt?: string;
  proofPhoto?: string;
  receiptProofNo?: string;
  thankYouNote?: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  city: string;
  mosqueId?: string;
  walletBalance: number;
  openingBalance: number;
  active: boolean;
  avatarColor: string;
}

export interface NotificationItem {
  id: string;
  userId: string | 'all';
  targetRole?: UserRole;
  title: string;
  body: string;
  category: 'contribution' | 'reservation' | 'moderation' | 'execution' | 'system' | 'thankyou';
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  action: string;
  summary: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  mosqueId?: string;
  needId?: string;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  mosqueId: string;
  title: string;
  category: string;
  quantity: number;
  minThreshold: number;
  unit: string;
  updatedAt: string;
}

export interface MaintenanceTask {
  id: string;
  mosqueId: string;
  zone: MosqueZoneId;
  title: string;
  dueDate: string;
  frequency: 'monthly' | 'quarterly' | 'seasonal' | 'once';
  status: 'open' | 'in_progress' | 'done';
  notes: string;
  createdAt: string;
}

export interface MosqueReview {
  id: string;
  mosqueId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface InternalMessage {
  id: string;
  mosqueId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  subject: string;
  body: string;
  reply?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface DraftNeed {
  id: string;
  mosqueId: string;
  title: string;
  description: string;
  category: string;
  zone: MosqueZoneId;
  quantity: number;
  cost: number;
  priority: PriorityLevel;
  photo?: string;
  updatedAt: string;
}

export interface RecurringPledge {
  id: string;
  userId: string;
  needId: string;
  mosqueId: string;
  amount: number;
  cadence: 'monthly';
  active: boolean;
  nextChargeAt: string;
  createdAt: string;
}

export interface UserProfilePrefs {
  favorites: string[];
  savedNeeds: string[];
  viewedMosques: string[];
  compareMosques: string[];
}

export interface AppSettings {
  theme: 'light' | 'dark';
  quality: QualityTier;
  motion: boolean;
  elderlyMode: boolean;
  season: 'standard' | 'ramadan';
  accent: string;
  fontScale: number;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  enable3D: boolean;
  enableMaps: boolean;
  enableInKind: boolean;
  enableDemoFailureTest: boolean;
  manualLocation: {
    lat: number;
    lng: number;
    label: string;
    source: 'gps' | 'manual';
  } | null;
}

export interface AmmarDatabaseSnapshot {
  schemaVersion: number;
  revision: number;
  activeRole: UserRole;
  activeUserId: string;
  users: UserAccount[];
  mosques: Mosque[];
  needs: Need[];
  contributions: Contribution[];
  reservations: InKindReservation[];
  notifications: NotificationItem[];
  events: AuditEvent[];
  inventory: InventoryItem[];
  maintenance: MaintenanceTask[];
  reviews: MosqueReview[];
  messages: InternalMessage[];
  recurring: RecurringPledge[];
  categories: Record<string, string[]>;
  drafts: Record<string, DraftNeed>;
  profiles: Record<string, UserProfilePrefs>;
  settings: AppSettings;
}
