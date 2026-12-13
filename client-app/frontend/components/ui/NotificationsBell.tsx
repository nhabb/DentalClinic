"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { apiFetch } from "@/lib/api/client";
import { safeStorage } from "@/lib/browser-compat";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Shape of backend/src/shared/notifications (Prisma `notifications` table) —
// not the aspirational camelCase contract in lib/api/types.ts, which this
// endpoint doesn't actually match yet.
interface Notification {
  id: number | string;
  user_id: number | string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

const POLL_MS = 60_000;

/**
 * Bell trigger + alerts feed, mounted in AdminPageHeader so it's present on
 * every admin page: a small, fast popover rather than a dedicated page.
 *
 * The notifications endpoints (backend/src/shared/notifications) take
 * `user_id` as a required query param rather than reading it from the JWT,
 * and use PATCH rather than PUT for the two write routes — this matches
 * that actual controller, not the older contract sketch in
 * lib/api/endpoints.ts / lib/api/types.ts.
 */
export function NotificationsBell() {
  const { t } = useTranslation();
  const [userId, setUserId] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<Notification[] | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const loadedOnce = useRef(false);

  useEffect(() => {
    setUserId(safeStorage.getItem("userId"));
  }, []);

  const loadUnreadCount = useCallback(async (uid: string) => {
    try {
      const res = await apiFetch(`/api/notifications/unread-count?user_id=${uid}`);
      if (!res.ok) return;
      const data = await res.json();
      setUnreadCount(Number(data?.count ?? 0));
    } catch {
      // Silent — the bell just shows no badge if the endpoint is unreachable.
    }
  }, []);

  const loadList = useCallback(async (uid: string) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/notifications?user_id=${uid}&limit=20`);
      if (res.ok) {
        const body = await res.json();
        setItems(Array.isArray(body?.data) ? body.data : []);
      } else {
        setItems([]);
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    loadUnreadCount(userId);
    const interval = setInterval(() => loadUnreadCount(userId), POLL_MS);
    const onFocus = () => loadUnreadCount(userId);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [userId, loadUnreadCount]);

  useEffect(() => {
    if (open && userId && !loadedOnce.current) {
      loadedOnce.current = true;
      loadList(userId);
    }
  }, [open, userId, loadList]);

  const markRead = async (id: Notification["id"]) => {
    if (!userId) return;
    setItems((prev) => prev?.map((n) => (n.id === id ? { ...n, is_read: true } : n)) ?? prev);
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await apiFetch(`/api/notifications/${id}/read?user_id=${userId}`, { method: "PATCH" });
    } catch {}
  };

  const markAllRead = async () => {
    if (!userId) return;
    setItems((prev) => prev?.map((n) => ({ ...n, is_read: true })) ?? prev);
    setUnreadCount(0);
    try {
      await apiFetch(`/api/notifications/read-all?user_id=${userId}`, { method: "PATCH" });
    } catch {}
  };

  if (!userId) return null;

  const title = t("notifications.notifications");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={unreadCount > 0 ? `${title}, ${unreadCount} ${t("notifications.unread").toLowerCase()}` : title}
          title={title}
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
        >
          <Bell aria-hidden className="size-[18px]" />
          {unreadCount > 0 && (
            <span
              aria-hidden
              className="absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-semibold leading-none text-white tabular-nums"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={8} className="w-[360px] max-w-[90vw] p-0">
        <div className="flex items-center justify-between gap-3 border-b border-ink-200 px-4 py-2.5">
          <h3 className="text-sm font-semibold text-ink-900">{title}</h3>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="text-xs font-medium text-brand-700 hover:text-brand-800 hover:underline"
            >
              {t("notifications.markAllAsRead")}
            </button>
          )}
        </div>

        <div className="max-h-[70vh] overflow-y-auto">
          {loading && !items && <LoadingSpinner label={title} className="h-40" />}

          {items && items.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-ink-500">{t("notifications.noNotifications")}</p>
          )}

          {items && items.length > 0 && (
            <ul className="divide-y divide-ink-100">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => !n.is_read && markRead(n.id)}
                    className="flex w-full items-start gap-2.5 px-4 py-3 text-start transition-colors hover:bg-ink-50"
                  >
                    {/* Unread is the one state worth marking. */}
                    <span
                      aria-hidden
                      className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.is_read ? "bg-transparent" : "bg-brand-600")}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-sm", n.is_read ? "text-ink-700" : "font-medium text-ink-900")}>
                        {n.title}
                      </span>
                      <span className="mt-0.5 block line-clamp-2 text-[13px] text-ink-500">{n.message}</span>
                      <span className="mt-1 block text-xs text-ink-400">
                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
