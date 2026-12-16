"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FaCog, FaPaperPlane, FaWhatsapp } from "react-icons/fa";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { AdminPageHeader, type HeaderAction } from "@/components/ui/AdminPageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { useSignOut } from "@/lib/auth/useSignOut";
import { runNow, type RunResult } from "@/lib/api/whatsapp";
import { errorText } from "@/lib/api/request";
import { useWhatsApp } from "@/components/whatsapp/useWhatsApp";
import { RemindersTab } from "@/components/whatsapp/RemindersTab";
import { MessagesTable } from "@/components/whatsapp/MessagesTable";

/*
 * WhatsApp reminders, on one page: what goes out and in which words
 * (Reminders) and every message with its fate (Messages), under one line
 * saying the state of the clinic's number (connected in Settings). The
 * address bar can land on a tab: ?tab=reminders|messages (an old
 * ?tab=connection goes to Settings), plus ?status=failed for the log. Read in
 * an effect, never in a lazy initial state: the page is server-rendered first.
 */

type Tab = "reminders" | "messages";
const TABS: Tab[] = ["reminders", "messages"];
/** Where the WhatsApp number is connected (Settings, Messaging). */
const MESSAGING_SETTINGS = "/admin/settings/whatsapp";
const NOTE_DOT = { leaf: "bg-leaf-500", honey: "bg-honey-500", brick: "bg-brick-500", neutral: "bg-ink-300" } as const;

export default function WhatsAppPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { can } = usePermissions();
  const canEdit = can("whatsapp:edit");
  const canSend = can("whatsapp:send");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const signOut = useSignOut();

  const { file, loading, failed, reload, setTemplates, setTemplate, setRule, setCustomReminders, reloadTemplates } = useWhatsApp();
  const [tab, setTab] = useState<Tab | null>(null);
  const [running, setRunning] = useState(false);
  const [lastRun, setLastRun] = useState<{ at: Date; result: RunResult } | null>(null);
  const [messagesStatus, setMessagesStatus] = useState<string>("");

  // The tab from the address bar, else Reminders. An old "connection" link goes to Settings, where connecting lives now.
  useEffect(() => {
    if (!file || tab !== null) return;
    const search = new URLSearchParams(window.location.search);
    const wanted = search.get("tab");
    if (wanted === "connection") {
      router.replace(MESSAGING_SETTINGS);
      return;
    }
    setTab(wanted && (TABS as string[]).includes(wanted) ? (wanted as Tab) : "reminders");
    const status = search.get("status");
    if (status) setMessagesStatus(status);
  }, [file, tab]);

  const goTo = (next: Tab, extra?: Record<string, string>) => {
    setTab(next);
    const q = new URLSearchParams({ tab: next, ...(extra ?? {}) });
    router.replace(`/admin/whatsapp?${q.toString()}`);
  };

  const connection = file?.connection ?? null;
  const connected = connection?.status === "connected";

  const sendDueNow = async () => {
    if (!connected) {
      toast.error(t("waPage.connectFirst"));
      return;
    }
    setRunning(true);
    try {
      const result = await runNow();
      setLastRun({ at: new Date(), result });
      if (result.sent === 0 && result.failed === 0) toast.success(t("waPage.nothingToSend"));
      else if (result.failed > 0)
        toast.error(t("waPage.sentSomeFailed").replace("{sent}", String(result.sent)).replace("{failed}", String(result.failed)));
      else toast.success(result.sent === 1 ? t("waPage.sentOne") : t("waPage.sentMany").replace("{count}", String(result.sent)));
    } catch (err) {
      toast.error(errorText(err, t("waPage.sendFailed")));
    } finally {
      setRunning(false);
    }
  };

  // The number's state, said once above the tabs as a plain sentence.
  const connectionNote = useMemo((): { tone: keyof typeof NOTE_DOT; text: string; fix?: boolean } | null => {
    if (!connection) return null;
    if (connection.dry_run)
      return connection.status === "connected"
        ? { tone: "honey", text: t("waPage.testMode") }
        : { tone: "honey", text: t("waPage.testModeNotConnected"), fix: true };
    if (connection.status === "connected")
      return { tone: "leaf", text: t("waPage.sendingFrom").replace("{number}", connection.display_phone ?? connection.phone_number_id ?? "") };
    if (connection.status === "error") return { tone: "brick", text: t("waPage.needsAttention"), fix: true };
    if (connection.status === "unverified") return { tone: "honey", text: t("waPage.savedNotTested"), fix: true };
    return { tone: "neutral", text: t("waPage.notConnected"), fix: true };
  }, [connection, t]);

  const actions: HeaderAction[] = [
    ...(canSend
      ? [
          {
            key: "run",
            label: running ? t("auth.sending") : t("waPage.sendDue"),
            icon: <FaPaperPlane />,
            onClick: () => void sendDueNow(),
          } as HeaderAction,
        ]
      : []),
    { key: "settings", label: t("waPage.connectionSettings"), icon: <FaCog />, href: MESSAGING_SETTINGS },
  ];

  return (
    <div className="min-h-screen bg-background lg:flex">
      <AdminSidebar activePage="whatsapp" sidebarOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} onLogout={signOut} />
      <div className="min-w-0 flex-1">
        <AdminPageHeader
          title={t("nav.reminders")}
          subtitle={t("whatsapp.subtitle")}
          actions={actions}
        />
        <main className="mx-auto max-w-5xl px-4 pb-16 pt-4 sm:px-6">
          {loading || tab === null ? (
            <LoadingSpinner label={t("common.loading")} />
          ) : failed || !file ? (
            <EmptyState
              icon={FaWhatsapp}
              title={t("whatsapp.loadFailed")}
              action={
                <Button variant="outline" onClick={() => void reload()}>
                  {t("common.retry")}
                </Button>
              }
            />
          ) : (
            <div className="space-y-5">
              {connectionNote && (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-600">
                  <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", NOTE_DOT[connectionNote.tone])} />
                  <span>{connectionNote.text}</span>
                  {connectionNote.fix && (
                    <Link href={MESSAGING_SETTINGS} className="font-medium text-brand-700 hover:underline">
                      {t("waPage.connectionSettings")}
                    </Link>
                  )}
                </p>
              )}
              <Tabs
                label={t("waPage.sections")}
                variant="underline"
                value={tab}
                onChange={(v) => goTo(v)}
                items={[
                  { id: "reminders", label: t("whatsapp.tabReminders") },
                  { id: "messages", label: t("whatsapp.tabMessages") },
                ]}
              />
              {tab === "reminders" && (
                <div role="tabpanel" id="panel-reminders" aria-labelledby="tab-reminders">
                  <RemindersTab
                    file={file}
                    canEdit={canEdit}
                    canSend={canSend}
                    running={running}
                    lastRun={lastRun}
                    onRun={() => void sendDueNow()}
                    onTemplates={setTemplates}
                    onTemplate={setTemplate}
                    onRule={setRule}
                    onSeeFailed={() => {
                      setMessagesStatus("failed");
                      goTo("messages", { status: "failed" });
                    }}
                    customReminders={file.customReminders}
                    onCustomReminders={setCustomReminders}
                    onReloadTemplates={() => void reloadTemplates()}
                  />
                </div>
              )}
              {tab === "messages" && (
                <div role="tabpanel" id="panel-messages" aria-labelledby="tab-messages">
                  <MessagesTable
                    enabled
                    connected={connected}
                    anyRuleOn={file.rules.some((r) => r.enabled)}
                    canSend={canSend}
                    status={messagesStatus}
                    onStatus={setMessagesStatus}
                    runKey={lastRun?.at.getTime() ?? 0}
                    onConnect={() => router.push(MESSAGING_SETTINGS)}
                    onReminders={() => goTo("reminders")}
                    onRun={() => void sendDueNow()}
                  />
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
