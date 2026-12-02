export type UserRole = "PARTICIPANT" | "ADMIN";
export type AuthProvider = "LOCAL" | "GOOGLE" | "BOTH";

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
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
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

