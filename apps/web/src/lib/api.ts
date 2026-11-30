export type AppUser = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  status?: 'active' | 'suspended';
  createdAt: number;
  lastLoginAt?: number | null;
  learningAnalyticsConsent?: boolean;
  learningAnalyticsConsentAt?: number | null;
  learningAnalyticsConsentPolicyVersion?: string | null;
  learningAnalyticsRevokedAt?: number | null;
};

export type ApiVideo = {
  id: string;
  title: string;
  creator: string;
  category: string;
  description: string;
  youtubeId: string;
  tags: string[];
};

export type ApiModule = {
  id: string;
  title: string;
  description: string;
  topic: string;
  file: string;
  fileSize: string;
  pages: number;
  level: 'Dasar' | 'Menengah' | 'Lanjutan';
  badge?: string;
  readingTime: string;
  outcomes?: string;
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !(typeof Blob !== 'undefined' && options.body instanceof Blob) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(path, { ...options, headers, credentials: 'same-origin' });
  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new ApiError(payload.error || `Permintaan gagal (${response.status}).`, response.status);
  return payload as T;
}

export const authApi = {
  me: () => apiRequest<{ user: AppUser }>('/api/auth/me'),
  login: (email: string, password: string) => apiRequest<{ user: AppUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string) => apiRequest<{ user: AppUser }>('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  logout: () => apiRequest<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
};

export type CommunityReply = {
  id: string;
  author: string;
  authorId?: string | null;
  body: string;
  createdAt: number;
  isExpert?: boolean;
};

export type CommunityThread = {
  id: string;
  title: string;
  body: string;
  category: string;
  author: string;
  authorId?: string | null;
  createdAt: number;
  votes: number;
  liked: boolean;
  replies: CommunityReply[];
  solved: boolean;
  tags: string[];
  isDemo?: boolean;
};

export type CommunityEvent = {
  id: string;
  title: string;
  summary: string;
  description: string;
  category: 'Webinar' | 'Pelatihan' | 'Workshop' | 'Seminar';
  mode: 'Online' | 'Offline';
  speaker: string;
  location: string;
  startAt: number;
  endAt: number;
  capacity: number | null;
  registrationUrl: string;
  status: 'published' | 'draft' | 'cancelled';
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
};

export type AdminOverview = {
  users: number;
  participantUsers: number;
  newUsers7d: number;
  videos: number;
  modules: number;
  events: number;
  threads: number;
  demoThreads: number;
  replies: number;
  solvedThreads: number;
  openThreads: number;
  unansweredThreads: number;
  solvedRate: number;
  generatedAt: number;
  recentUsers: Array<{ id: string; name: string; email: string; role: 'admin' | 'user'; createdAt: number }>;
  recentThreads: Array<{ id: string; title: string; author: string; createdAt: number; replies: number; solved: boolean; isDemo?: boolean }>;
};

export type AdminLearningSummary = {
  xp: number;
  modulesTotal: number;
  modulesCompleted: number;
  activitiesCompleted: number;
  lastSeenAt: number | null;
};

export type AdminManagedUser = AppUser & {
  learningSummary?: AdminLearningSummary | null;
};

export type LearningSnapshot = {
  userId: string;
  schemaVersion?: number;
  sourceType?: 'client-reported' | 'server-verified';
  receivedAt?: number;
  xp: number;
  modulesTotal: number;
  modulesCompleted: number;
  activitiesCompleted: number;
  activitiesInProgress: number;
  phaseProgress: Array<{ phase: 'A' | 'B' | 'C'; totalModules: number; completedModules: number; completionRate: number }>;
  moduleProgress: Array<{ id: string; title: string; phase: 'A' | 'B' | 'C'; completed: boolean; started?: boolean; totalActivities: number; completedActivities: number; accessCount?: number }>;
  skillMastery: Array<{ id: string; name: string; group: string; level: number; evidenceCount: number }>; 
  lastProgressAt: number;
  lastSeenAt: number;
  updatedAt: number;
};

export type AdminLearningAnalytics = {
  sourceType: 'client-reported' | 'server-verified';
  interpretation: string;
  latestReceivedAt: number;
  totalLearners: number;
  trackedLearners: number;
  activeLearners7d: number;
  activeLearners30d: number;
  learnersWithProgress: number;
  averageModuleCompletion: number;
  totalModulesCompleted: number;
  phases: Array<{ phase: 'A' | 'B' | 'C'; learners: number; totalModules: number; completedModules: number; averageCompletion: number }>;
  topModules: Array<{ id: string; title: string; phase: 'A' | 'B' | 'C'; learners: number; completed: number; totalViews: number; completionRate: number }>;
  activeDays: Array<{ date: string; activeLearners: number }>;
  recentLearners: Array<{ id: string; name: string; lastSeenAt: number | null; modulesCompleted: number; modulesTotal: number }>;
  skillMastery: Array<{ id: string; name: string; group: string; averageLevel: number; learners: number }>;
  generatedAt: number;
};

