export type UserRole = "PARTICIPANT" | "CORE_TEAM" | "ADMIN";
export type AuthProvider = "LOCAL" | "GOOGLE" | "BOTH";
export type CoreTeamStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface FeaturedProject {
  id: string;
  title: string;
  description?: string | null;
  liveUrl?: string | null;
  repoUrl?: string | null;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  authProvider: AuthProvider;
  department: string | null;
  collegeYear: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  headline?: string | null;
  bio?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  instagramUrl?: string | null;
  youtubeUrl?: string | null;
  websiteUrl?: string | null;
  techStack?: string | null;
  featuredProjects?: FeaturedProject[];
  githubConnected?: boolean;
  githubUsername?: string | null;
  githubRepos?: number | null;
  githubCommits?: number | null;
  githubContributions?: number | null;
  totalXp?: number;
  level?: number;
  levelName?: string;
  levelTagline?: string;
  levelMinXp?: number;
  nextLevelXp?: number | null;
  nextLevel?: number | null;
  nextLevelName?: string | null;
  eventsAttendedCount?: number;
  badgesCount?: number;
  coreTeamDomain?: string | null;
  coreTeamStatus?: CoreTeamStatus | null;
}

export interface CoreTeamRegisterPayload {
  fullName: string;
  domain: string;
  email: string;
  password: string;
}

export interface CoreTeamRequestItem {
  id: string;
  fullName: string;
  email: string;
  domain: string | null;
  status: CoreTeamStatus;
  createdAt: string;
}

export type QrPositionOption = "bottom-right" | "bottom-left" | "bottom-center" | "top-right";

export interface CertificateItem {
  id: string;
  certificateCode: string;
  certificateType: string;
  eventId: string;
  userId: string;
  recipientName: string;
  recipientDepartment?: string | null;
  recipientYear?: string | null;
  eventTitle: string;
  eventCategory?: string | null;
  coreTeamDomain?: string | null;
  eventDate: string;
  templateImage?: string | null;
  nameX: number;
  nameY: number;
  nameColor: string;
  fontScale: number;
  qrPosition: QrPositionOption | string;
  issuedAt: string;
}

export interface IssueCertificatesPayload {
  certificateType?: string;
  templateImage?: string | null;
  nameX?: number;
  nameY?: number;
  nameColor?: string;
  fontScale?: number;
  qrPosition?: QrPositionOption;
  userIds?: string[];
}

export interface IssueCertificatesResponse {
  issuedCount: number;
  attendedCount: number;
  certificates: CertificateItem[];
}

export interface CertificateVerificationItem {
  valid: boolean;
  certificateCode: string;
  certificateType: string;
  recipientName: string;
  recipientDepartment?: string | null;
  recipientYear?: string | null;
  eventTitle: string;
  eventCategory?: string | null;
  coreTeamDomain?: string | null;
  eventDate: string;
  issuedAt: string;
  issuer: string;
}

export interface UserNotificationItem {
  id: string;
  title: string;
  message: string;
  linkRoute?: string | null;
  eventId?: string | null;
  certificateCode?: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  unreadCount: number;
  items: UserNotificationItem[];
}

export interface LeaderboardEntry {
  userId: string;
  rank: number;
  fullName: string;
  avatarUrl: string | null;
  department: string | null;
  collegeYear: string | null;
  headline: string | null;
  xp: number;
  totalXp: number;
  level: number;
  levelName: string;
  isCurrentUser: boolean;
}

export interface LeaderboardResponse {
  period: "month" | "year" | "all";
  currentUserId: string;
  currentUserRank: number | null;
  currentUserXp: number;
  totalParticipants: number;
  entries: LeaderboardEntry[];
}

export interface EventAnnouncementItem {
  id: string;
  message: string;
  createdAt: string;
}

export interface EventParticipantItem {
  serialNo: number;
  userId: string;
  fullName: string;
  email: string;
  department: string | null;
  collegeYear: string | null;
  githubUsername: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  registeredAt: string;
  attended: boolean;
}

export interface UpdateCommunityEventPayload {
  eventDate?: string;
  eventTime?: string;
  duration?: string;
  eventMode?: string;
  location?: string;
  registrationDeadline?: string;
  clearRegistrationDeadline?: boolean;
  participantLimit?: number;
  clearParticipantLimit?: boolean;
  registrationClosed?: boolean;
  speakers?: Array<{ name: string; role: string }>;
}

export interface CommunityEventItem {
  id: string;
  title: string;
  description: string | null;
  category: string;
  eventDate: string;
  eventTime?: string | null;
  duration?: string | null;
  eventMode?: string | null;
  location: string | null;
  coverImage?: string | null;
  googleFormUrl?: string | null;
  registrationDeadline?: string | null;
  participantLimit?: number | null;
  registeredCount?: number;
  eventAttendedCount?: number;
  registrationClosed?: boolean;
  keyPoints?: string[];
  speakers?: Array<{ name: string; role: string }>;
  announcements?: EventAnnouncementItem[];
  xpReward: number;
  status: string;
  coreTeamDomain?: string | null;
  createdAt?: string | null;
  registered: boolean;
  attended: boolean;
  attendedAt: string | null;
}

export interface CreateCommunityEventPayload {
  title: string;
  description: string;
  category: string;
  eventDate: string;
  eventTime?: string;
  duration?: string;
  eventMode?: string;
  location?: string;
  coverImage?: string;
  googleFormUrl?: string;
  registrationDeadline?: string;
  participantLimit?: number;
  keyPoints?: string[];
  speakers?: Array<{ name: string; role: string }>;
  xpReward: number;
  status?: string;
}

export interface EventsResponse {
  upcomingCount: number;
  attendedCount: number;
  events: CommunityEventItem[];
}

export interface RegistrationPointItem {
  date: string;
  label: string;
  count: number;
  cumulative: number;
}

export interface TopEventStatItem {
  eventId: string;
  title: string;
  category: string;
  registeredCount: number;
  attendedCount: number;
}

export interface TopStudentStatItem {
  userId: string;
  fullName: string;
  department: string | null;
  collegeYear: string | null;
  registeredEventsCount: number;
  attendedEventsCount: number;
}

export interface DomainInsightsResponse {
  domain: string;
  totalRegistrations: number;
  totalAttended: number;
  registrationTimeline: RegistrationPointItem[];
  topEvents: TopEventStatItem[];
  topStudents: TopStudentStatItem[];
}

export interface AchievementBadgeItem {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  category: string;
  xpReward: number;
  imageUrl?: string | null;
  coreTeamDomain?: string | null;
  earned: boolean;
  awardedAt: string | null;
}

export interface XpTransactionItem {
  id: string;
  sourceType: "GITHUB_OAUTH" | "SOCIAL_LINK" | "EVENT_ATTENDANCE" | "BADGE";
  description: string;
  amount: number;
  createdAt: string;
}

export interface AchievementsResponse {
  totalXp: number;
  level: number;
  levelName: string;
  levelTagline: string;
  levelMinXp: number;
  nextLevelXp: number | null;
  nextLevel: number | null;
  nextLevelName: string | null;
  earnedBadgesCount: number;
  totalBadgesCount: number;
  eventsAttendedCount: number;
  certificatesCount: number;
  badges: AchievementBadgeItem[];
  transactions: XpTransactionItem[];
}

export interface UpdateProfilePayload {
  fullName: string;
  department: string | null;
  collegeYear: string | null;
  headline: string | null;
  bio: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  instagramUrl: string | null;
  youtubeUrl: string | null;
  websiteUrl: string | null;
  techStack: string | null;
  featuredProjects?: FeaturedProject[];
  avatarUrl?: string | null;
  removeAvatar?: boolean;
}

export interface AuthResponse {
  message: string;
  requiresVerification: boolean;
  user: AuthUser | null;
}

export interface ParticipantRegisterPayload {
  fullName: string;
  email: string;
  department: string;
  collegeYear: string;
  password: string;
  agreedCodeOfConduct: boolean;
}

export interface ParticipantLoginPayload {
  email: string;
  password: string;
  keepSignedIn: boolean;
}

export class AuthApiError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code = "AUTH_ERROR",
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      signal: init?.signal ?? controller.signal,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new AuthApiError(
        "Request timed out waiting for the server. Please try again.",
        408,
        "REQUEST_TIMEOUT"
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }

  if (!res.ok) {
    const message =
      (typeof data.message === "string" && data.message) ||
      `Request failed with status ${res.status}`;
    const code = typeof data.code === "string" ? data.code : "REQUEST_FAILED";
    const fieldErrors =
      data.fieldErrors && typeof data.fieldErrors === "object"
        ? (data.fieldErrors as Record<string, string>)
        : undefined;
    throw new AuthApiError(message, res.status, code, fieldErrors);
  }

  return data as T;
}

export async function registerParticipant(
  payload: ParticipantRegisterPayload
): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/participant/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginParticipant(
  payload: ParticipantLoginPayload
): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/participant/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyParticipantOtp(
  email: string,
  otp: string
): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/participant/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  });
}

export async function verifyParticipantEmail(token: string): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/participant/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export async function resendVerificationEmail(
  email: string
): Promise<{ message: string }> {
  return requestJson<{ message: string }>("/api/auth/participant/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    return await requestJson<AuthUser>("/api/auth/me", {
      method: "GET",
    });
  } catch (err) {
    if (err instanceof AuthApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

export async function logoutUser(): Promise<void> {
  await requestJson<{ message: string }>("/api/auth/logout", {
    method: "POST",
  });
}

export function getGoogleParticipantAuthUrl(): string {
  return "/api/auth/participant/google";
}

export async function updateProfile(
  payload: UpdateProfilePayload
): Promise<AuthUser> {
  return requestJson<AuthUser>("/api/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function uploadAvatar(file: File): Promise<AuthUser> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/profile/avatar", {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }

  if (!res.ok) {
    const message =
      (typeof data.message === "string" && data.message) ||
      `Avatar upload failed with status ${res.status}`;
    const code = typeof data.code === "string" ? data.code : "AVATAR_UPLOAD_FAILED";
    throw new AuthApiError(message, res.status, code);
  }

  return data as unknown as AuthUser;
}

export async function removeProfileAvatar(): Promise<AuthUser> {
  return requestJson<AuthUser>("/api/profile/avatar", {
    method: "DELETE",
  });
}

export function getGitHubConnectUrl(): string {
  return "/api/profile/github/connect";
}

export async function disconnectGitHub(): Promise<AuthUser> {
  return requestJson<AuthUser>("/api/profile/github", {
    method: "DELETE",
  });
}

export async function fetchLeaderboard(
  period: "month" | "year" | "all"
): Promise<LeaderboardResponse> {
  return requestJson<LeaderboardResponse>(
    `/api/leaderboard?period=${encodeURIComponent(period)}`,
    { method: "GET" }
  );
}

export async function fetchEvents(): Promise<EventsResponse> {
  return requestJson<EventsResponse>("/api/events", { method: "GET" });
}

export async function fetchDomainInsights(): Promise<DomainInsightsResponse> {
  return requestJson<DomainInsightsResponse>("/api/events/domain-insights", {
    method: "GET",
  });
}

export async function createCommunityEvent(
  payload: CreateCommunityEventPayload
): Promise<CommunityEventItem> {
  return requestJson<CommunityEventItem>("/api/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteCommunityEvent(
  eventId: string
): Promise<{ deleted: boolean; eventId: string }> {
  return requestJson<{ deleted: boolean; eventId: string }>(
    `/api/events/${encodeURIComponent(eventId)}`,
    { method: "DELETE" }
  );
}

export async function fetchEventParticipants(
  eventId: string
): Promise<EventParticipantItem[]> {
  return requestJson<EventParticipantItem[]>(
    `/api/events/${encodeURIComponent(eventId)}/participants`,
    { method: "GET" }
  );
}

export async function saveEventAttendance(
  eventId: string,
  attendedUserIds: string[]
): Promise<EventParticipantItem[]> {
  return requestJson<EventParticipantItem[]>(
    `/api/events/${encodeURIComponent(eventId)}/attendance`,
    {
      method: "POST",
      body: JSON.stringify({ attendedUserIds }),
    }
  );
}

export async function updateCommunityEvent(
  eventId: string,
  payload: UpdateCommunityEventPayload
): Promise<CommunityEventItem> {
  return requestJson<CommunityEventItem>(
    `/api/events/${encodeURIComponent(eventId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function createEventAnnouncement(
  eventId: string,
  message: string
): Promise<CommunityEventItem> {
  return requestJson<CommunityEventItem>(
    `/api/events/${encodeURIComponent(eventId)}/announcements`,
    {
      method: "POST",
      body: JSON.stringify({ message }),
    }
  );
}

export async function deleteEventAnnouncement(
  eventId: string,
  announcementId: string
): Promise<CommunityEventItem> {
  return requestJson<CommunityEventItem>(
    `/api/events/${encodeURIComponent(eventId)}/announcements/${encodeURIComponent(announcementId)}`,
    { method: "DELETE" }
  );
}

export async function registerForEvent(eventId: string): Promise<{ registered: boolean; eventId: string }> {
  return requestJson<{ registered: boolean; eventId: string }>(
    `/api/events/${encodeURIComponent(eventId)}/register`,
    { method: "POST" }
  );
}

export async function unregisterFromEvent(eventId: string): Promise<{ registered: boolean; eventId: string }> {
  return requestJson<{ registered: boolean; eventId: string }>(
    `/api/events/${encodeURIComponent(eventId)}/register`,
    { method: "DELETE" }
  );
}

export async function fetchAchievements(): Promise<AchievementsResponse> {
  return requestJson<AchievementsResponse>("/api/achievements", { method: "GET" });
}

export async function fetchMyCertificates(): Promise<CertificateItem[]> {
  return requestJson<CertificateItem[]>("/api/certificates/my", { method: "GET" });
}

export async function fetchEventCertificates(
  eventId: string
): Promise<CertificateItem[]> {
  return requestJson<CertificateItem[]>(
    `/api/certificates/event/${encodeURIComponent(eventId)}`,
    { method: "GET" }
  );
}

export async function issueEventCertificates(
  eventId: string,
  payload: IssueCertificatesPayload
): Promise<IssueCertificatesResponse> {
  return requestJson<IssueCertificatesResponse>(
    `/api/certificates/event/${encodeURIComponent(eventId)}/issue`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function verifyCertificateByCode(
  code: string
): Promise<CertificateVerificationItem> {
  return requestJson<CertificateVerificationItem>(
    `/api/certificates/verify/${encodeURIComponent(code.trim())}`,
    { method: "GET" }
  );
}

export async function fetchMyNotifications(): Promise<NotificationsResponse> {
  return requestJson<NotificationsResponse>("/api/notifications/my", {
    method: "GET",
  });
}

export async function markNotificationRead(
  notificationId: string
): Promise<UserNotificationItem> {
  return requestJson<UserNotificationItem>(
    `/api/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: "POST" }
  );
}

export async function markAllNotificationsRead(): Promise<{ markedRead: number }> {
  return requestJson<{ markedRead: number }>("/api/notifications/read-all", {
    method: "POST",
  });
}

export async function loginAdmin(
  payload: ParticipantLoginPayload
): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/admin/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function registerCoreTeam(
  payload: CoreTeamRegisterPayload
): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/core-team/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginCoreTeam(
  payload: ParticipantLoginPayload
): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/core-team/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchCoreTeamRequests(): Promise<CoreTeamRequestItem[]> {
  return requestJson<CoreTeamRequestItem[]>("/api/admin/core-team/requests", {
    method: "GET",
  });
}

export async function approveCoreTeamRequest(
  userId: string
): Promise<CoreTeamRequestItem> {
  return requestJson<CoreTeamRequestItem>(
    `/api/admin/core-team/requests/${encodeURIComponent(userId)}/approve`,
    { method: "POST" }
  );
}

export async function rejectCoreTeamRequest(
  userId: string
): Promise<CoreTeamRequestItem> {
  return requestJson<CoreTeamRequestItem>(
    `/api/admin/core-team/requests/${encodeURIComponent(userId)}/reject`,
    { method: "POST" }
  );
}

export async function deleteCoreTeamMember(
  userId: string
): Promise<{ deleted: boolean; id: string }> {
  return requestJson<{ deleted: boolean; id: string }>(
    `/api/admin/core-team/requests/${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
}

export type AdminStatsPeriod = "month" | "year" | "lifetime";

export interface GrowthSeriesItem {
  labels: string[];
  members: number[];
  registrations: number[];
}

export interface ParticipationBucketItem {
  attended: number;
  registered: number;
  noShow: number;
}

export interface TopContributorItem {
  id: string;
  fullName: string;
  department: string | null;
  xp: number;
}

export interface AdminOverviewStats {
  period: AdminStatsPeriod;
  totalCommunity: number;
  communityGrowthPct: number;
  eventsConducted: number;
  eventsGrowthPct: number;
  totalRegistrations: number;
  registrationsGrowthPct: number;
  certificatesIssued: number;
  certificatesGrowthPct: number;
  thisYearGrowth: GrowthSeriesItem;
  lastYearGrowth: GrowthSeriesItem;
  thisMonthParticipation: ParticipationBucketItem;
  lastMonthParticipation: ParticipationBucketItem;
  topContributors: TopContributorItem[];
}

export async function fetchAdminOverviewStats(
  period: AdminStatsPeriod
): Promise<AdminOverviewStats> {
  return requestJson<AdminOverviewStats>(
    `/api/admin/overview-stats?period=${encodeURIComponent(period)}`,
    { method: "GET" }
  );
}

export interface CoreTeamBadgeItem {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  category: string;
  xpReward: number;
  imageUrl: string | null;
  coreTeamDomain: string;
  createdAt: string;
  awardedCount: number;
  awardedUserIds: string[];
}

export interface CoreTeamStudentOption {
  id: string;
  fullName: string;
  email: string;
  department: string | null;
  year: string | null;
  totalXp: number;
}

export interface AwardBadgeResponse {
  newlyAwardedCount: number;
  totalAwardedCount: number;
  awardedUserIds: string[];
}

export async function fetchCoreTeamBadges(): Promise<CoreTeamBadgeItem[]> {
  return requestJson<CoreTeamBadgeItem[]>("/api/core-team/badges", { method: "GET" });
}

export async function uploadCoreTeamBadge(payload: {
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  category?: string;
  xpReward?: number;
  imageUrl?: string | null;
}): Promise<CoreTeamBadgeItem> {
  return requestJson<CoreTeamBadgeItem>("/api/core-team/badges", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteCoreTeamBadge(badgeId: string): Promise<void> {
  await requestJson<void>(`/api/core-team/badges/${encodeURIComponent(badgeId)}`, {
    method: "DELETE",
  });
}

export async function fetchCoreTeamBadgeStudents(): Promise<CoreTeamStudentOption[]> {
  return requestJson<CoreTeamStudentOption[]>("/api/core-team/badges/students", {
    method: "GET",
  });
}

export async function awardCoreTeamBadge(
  badgeId: string,
  userIds: string[]
): Promise<AwardBadgeResponse> {
  return requestJson<AwardBadgeResponse>(
    `/api/core-team/badges/${encodeURIComponent(badgeId)}/award`,
    {
      method: "POST",
      body: JSON.stringify({ userIds }),
    }
  );
}

