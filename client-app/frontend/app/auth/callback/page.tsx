"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/lib/i18n";
import { ChooseClinic, isChooseClinic, type AccountChoice } from "@/components/auth/ChooseClinic";
import { supabase } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { homeFor, rememberUser } from "@/lib/auth/session";


type Provisioned = { redirect: string; userId: string; isNew: boolean } | { choose: AccountChoice[] };

async function provisionAndPersist(supabaseToken: string, accountId?: string): Promise<Provisioned> {
  // The Supabase token proves the Google sign-in; the API answers with our
  // own session cookie, or first asks which clinic when the address has
  // accounts in several.
  const res = await apiFetch("/api/auth/provision", {
    method: "POST",
    headers: { Authorization: `Bearer ${supabaseToken}` },
    ...(accountId ? { body: JSON.stringify({ account_id: accountId }) } : {}),
  });

  if (!res.ok) {
    // 404 no_account: Google signs in existing accounts only; it creates none.
    const body = await res.json().catch(() => null);
    throw new Error(body?.code === "no_account" ? "no_account" : "Provision failed");
  }

  const answer = await res.json();
  if (isChooseClinic(answer)) return { choose: answer.accounts };
  const { user, is_new_user } = answer;
  const role = rememberUser(user);

  return {
    redirect: homeFor(role),
    userId: user.id.toString(),
    isNew: !!is_new_user,
  };
}


export default function AuthCallbackPage() {
  const router = useRouter();
  const { t } = useTranslation();
  /** The address has accounts in several clinics: which one to open. */
  const [choice, setChoice] = useState<AccountChoice[] | null>(null);
  const [busy, setBusy] = useState(false);

  /** Opens the account (or asks which); Supabase is signed out only once our session exists. */
  const finish = async (accessToken: string, accountId?: string) => {
    try {
      const done = await provisionAndPersist(accessToken, accountId);
      if ("choose" in done) {
        setChoice(done.choose);
        return;
      }
      // The API's cookie is the session now. Supabase's own, with its
      // refresh token, would otherwise stay in this browser's storage.
      await supabase.auth.signOut().catch(() => {});
      router.replace(done.isNew ? "/complete-profile" : done.redirect);
    } catch (err) {
      // The API could not turn the Google sign-in into an account. Say so
      // instead of landing on a dashboard that cannot load anything.
      await supabase.auth.signOut().catch(() => {});
      const noAccount = err instanceof Error && err.message === "no_account";
      router.replace(noAccount ? "/login?reason=no_account" : "/login?reason=google");
    }
  };

  useEffect(() => {
    const handle = async () => {
      let accessToken: string | null = null;

      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        accessToken = session.access_token;
      } else {
        const code = new URLSearchParams(window.location.search).get("code");
        if (code) {
          const { data } = await supabase.auth.exchangeCodeForSession(code);
          accessToken = data.session?.access_token ?? null;
        }
      }

      if (!accessToken) {
        router.replace("/login");
        return;
      }

      await finish(accessToken);
    };

    handle();
  }, [router]);

  /**
   * Opens the clinic chosen with Supabase's current token: the one read on
   * arrival may have expired while the person chose, and Supabase refreshes it.
   */
  const choose = async (accountId: string) => {
    setBusy(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.replace("/login?reason=google");
      return;
    }
    await finish(session.access_token, accountId);
  };

  /** Leaving without choosing: the Supabase session must not stay in this browser either. */
  const cancel = async () => {
    setBusy(true);
    await supabase.auth.signOut().catch(() => {});
    router.replace("/login");
  };

  if (choice) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <h1 className="text-lg font-semibold text-ink-950">{t("auth.chooseClinicTitle")}</h1>
          <ChooseClinic accounts={choice} busy={busy} onChoose={(id) => void choose(id)} />
          <button
            type="button"
            disabled={busy}
            onClick={() => void cancel()}
            className="mt-3 text-sm font-medium text-brand-700 underline-offset-4 hover:underline disabled:opacity-60"
          >
            {t("auth.useAnotherAccount")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <span className="w-8 h-8 border-4 border-brand/30 border-t-brand rounded-full animate-spin" />
    </div>
  );
}
