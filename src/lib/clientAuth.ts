type ProfileLike = {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  role?: { name?: string | null } | string | null;
  partner?: { approvalStatus?: string | null } | null;
};

type StoredAuth = {
  isAuthenticated: boolean;
  role?: string;
  token?: string;
  user: {
    id: string;
    name: string;
    email: string;
    approvalStatus?: string | null;
  };
};

export type ClientAuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  approvalStatus?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  locationCountryId?: string | null;
  locationIds?: string[];
};

export type SessionLikeUser = {
  id?: string;
  name?: string | null;
  email?: string | null;
  role?: string;
  approvalStatus?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  locationCountryId?: string | null;
  locationIds?: string[];
} | null;

const oneWeekInSeconds = 60 * 60 * 24 * 7;

function getRoleName(role: ProfileLike["role"], fallbackRole?: string) {
  if (typeof role === "string" && role) return role;
  if (role && typeof role === "object" && role.name) return role.name;
  return fallbackRole || "CUSTOMER";
}

export function readStoredAuth(): StoredAuth | null {
  if (typeof window === "undefined") return null;

  try {
    const authData = localStorage.getItem("auth");
    if (!authData) return null;

    const parsed = JSON.parse(authData);
    if (!parsed?.isAuthenticated || !parsed?.user) {
      return null;
    }

    return parsed as StoredAuth;
  } catch {
    return null;
  }
}

export function writeUserCookie(userData: {
  id: string;
  name: string;
  email: string;
  role: string;
  approvalStatus?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  locationCountryId?: string | null;
  locationIds?: string[];
}) {
  if (typeof document === "undefined") return;

  document.cookie = `user=${encodeURIComponent(
    JSON.stringify(userData)
  )}; Path=/; Max-Age=${oneWeekInSeconds}; SameSite=Strict`;
}

export function readUserCookie(): ClientAuthUser | null {
  if (typeof document === "undefined") return null;

  try {
    const match = document.cookie.match(/(?:^|; )user=([^;]+)/);
    if (!match) return null;

    return JSON.parse(decodeURIComponent(match[1])) as ClientAuthUser;
  } catch {
    return null;
  }
}

export function clearClientAuth() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("auth");
  }

  if (typeof document !== "undefined") {
    document.cookie = "user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie = "auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  }
}

export function getStoredAuthUser(): ClientAuthUser | null {
  const stored = readStoredAuth();
  if (!stored?.user?.id) return null;

  const [firstName = "", ...lastNameParts] = (stored.user.name || "").trim().split(/\s+/).filter(Boolean);

  return {
    id: stored.user.id,
    name: stored.user.name,
    email: stored.user.email,
    role: stored.role || "CUSTOMER",
    approvalStatus: stored.user.approvalStatus,
    firstName: firstName || null,
    lastName: lastNameParts.length ? lastNameParts.join(" ") : null,
  };
}

export function getClientAuthUser(options?: {
  sessionUser?: SessionLikeUser;
}): ClientAuthUser | null {
  const sessionUser = options?.sessionUser;
  if (sessionUser?.id) {
    return {
      id: sessionUser.id,
      name:
        sessionUser.name ||
        `${sessionUser.firstName || ""} ${sessionUser.lastName || ""}`.trim() ||
        sessionUser.email ||
        "",
      email: sessionUser.email || "",
      role: sessionUser.role || "CUSTOMER",
      approvalStatus: sessionUser.approvalStatus ?? undefined,
      firstName: sessionUser.firstName ?? undefined,
      lastName: sessionUser.lastName ?? undefined,
      locationCountryId: sessionUser.locationCountryId || undefined,
      locationIds: sessionUser.locationIds,
    };
  }

  const cookieUser = readUserCookie();
  if (cookieUser?.id && cookieUser?.role) {
    return cookieUser;
  }

  return getStoredAuthUser();
}

export function syncLegacyAuthFromProfile(profile: ProfileLike) {
  if (typeof window === "undefined") return null;

  const existingAuth = readStoredAuth();
  const role = getRoleName(profile.role, existingAuth?.role);
  const name =
    `${profile.firstName || ""} ${profile.lastName || ""}`.trim() || profile.email;

  const userData = {
    id: profile.id,
    name,
    email: profile.email,
    role,
    approvalStatus: profile.partner?.approvalStatus || undefined,
    firstName: profile.firstName || undefined,
    lastName: profile.lastName || undefined,
    locationCountryId:
      existingAuth && typeof (existingAuth as any).locationCountryId === "string"
        ? (existingAuth as any).locationCountryId
        : undefined,
    locationIds:
      existingAuth && Array.isArray((existingAuth as any).locationIds)
        ? (existingAuth as any).locationIds
        : undefined,
  };

  const updatedAuth: StoredAuth = {
    isAuthenticated: true,
    role,
    token: existingAuth?.token,
    user: {
      id: userData.id,
      name: userData.name,
      email: userData.email,
      approvalStatus: userData.approvalStatus,
    },
  };

  localStorage.setItem("auth", JSON.stringify(updatedAuth));
  writeUserCookie(userData);

  return updatedAuth;
}
