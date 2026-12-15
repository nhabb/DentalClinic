// Roles & permissions of the signed-in clinic.
//
// Backend contract (NestJS, see client-app/backend/src/shared/authorization):
//   GET    /api/permissions          → PermissionGroup[]   (the catalog, grouped for display)
//   GET    /api/roles                → Role[]
//   POST   /api/roles                → Role                (custom role)
//   PATCH  /api/roles/:key           → Role                (rename / replace permissions)
//   DELETE /api/roles/:key           → { message }        (custom role nobody holds)
//   GET    /api/users                → StaffMember[] (+ patients, filtered out here)
//   PATCH  /api/users/:id/assignment → StaffMember         ({ role } or { is_active })
//   POST   /api/users/staff          → StaffCreated        (account + set-password invite)
//   POST   /api/users/:id/password-setup → StaffInvite     (a fresh set-password link)
//   POST   /api/users/:id/unlock-login → { message }      (sign-in locked by wrong passwords)
//   GET    /api/auth/me              → { id, permissions: string[], ... }

import { apiFetch } from "./client";
import { fetchMe as fetchSharedMe } from "@/lib/permissions";

/** `feature`: the plan feature the permission belongs to (lib/plan.ts); null = in every plan. */
export type Permission = { key: string; label: string; feature?: string | null };
export type PermissionGroup = { key: string; label: string; permissions: Permission[] };

export type Role = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  /** Shipped with every clinic (admin, doctor, secretary, patient); cannot be deleted. */
  is_system: boolean;
  /** The permission set cannot change (admin has everything, patient nothing). */
  locked: boolean;
  permissions: string[];
  users_count: number;
};

export type StaffMember = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  /** Wrong passwords locked sign-in until someone unlocks it (an admin: only Basmaflow). */
  login_blocked_at?: string | null;
  /**
   * A deactivated account that signed in within 30 days still holds a place
   * in the plan's staff accounts, until this moment (ISO); null otherwise.
   */
  seat_held_until?: string | null;
};

export type RoleInput = {
  key?: string;
  name: string;
  description?: string;
  permissions: string[];
};

/** Roles a staff account can hold; patients are accounts, not staff. */
export const PATIENT_ROLE_KEY = "patient";
export const ADMIN_ROLE_KEY = "admin";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await apiFetch(path, init);
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new Error(message || `Request failed (${res.status})`);
  }
  return body as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

export const fetchPermissionCatalog = () => request<PermissionGroup[]>("/api/permissions");

export const fetchRoles = () => request<Role[]>("/api/roles");

export const createRole = (input: RoleInput) => request<Role>("/api/roles", json("POST", input));

export const updateRole = (key: string, input: Partial<RoleInput>) =>
  request<Role>(`/api/roles/${encodeURIComponent(key)}`, json("PATCH", input));

export const deleteRole = (key: string) =>
  request<{ message: string }>(`/api/roles/${encodeURIComponent(key)}`, { method: "DELETE" });

export async function fetchStaff(): Promise<StaffMember[]> {
  const users = await request<StaffMember[]>("/api/users");
  return users.filter((u) => u.role !== PATIENT_ROLE_KEY);
}

export const assignStaffRole = (userId: string, role: string) =>
  request<StaffMember>(`/api/users/${userId}/assignment`, json("PATCH", { role }));

/**
 * Switch a staff account off (it cannot sign in; everything it did stays) or
 * back on. Back on, the answer carries `invite`: the set-password link sent
 * again (null when it could not be sent).
 */
export const setStaffActive = (userId: string, isActive: boolean) =>
  request<StaffMember & { invite?: StaffInvite | null }>(
    `/api/users/${userId}/assignment`,
    json("PATCH", { is_active: isActive }),
  );

export type StaffInput = {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role: string;
};

/**
 * A one-time set-password link; emailed is false when the server has no SMTP, so show the link.
 * `link` is null for an account already in use: its reset only goes to the owner's inbox.
 */
export type StaffInvite = { link: string | null; emailed: boolean; email: string | null; expires_at: string };

/** The new account and its invite. */
export type StaffCreated = { user: StaffMember; invite: StaffInvite };

/** Let an account locked by wrong passwords sign in again (staff:edit; not an admin's). */
export const unlockLogin = (userId: string) =>
  request<{ message: string }>(`/api/users/${userId}/unlock-login`, { method: "POST" });

/** A fresh link for an existing account (the previous one stops working). */
export const issueSetupLink = (userId: string) =>
  request<StaffInvite>(`/api/users/${userId}/password-setup`, { method: "POST" });

export async function createStaff(input: StaffInput): Promise<StaffCreated> {
  const created = await request<StaffCreated>("/api/users/staff", json("POST", input));
  return { ...created, user: { ...created.user, id: String(created.user.id) } };
}

export type Me = { id: string; permissions: string[] };

/** The viewer, from the one shared /auth/me cache (lib/permissions). */
export async function fetchMe(): Promise<Me> {
  const me = await fetchSharedMe();
  if (!me) throw new Error("Could not load your account");
  return { id: String(me.id), permissions: me.permissions };
}
