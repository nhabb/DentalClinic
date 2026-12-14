"use client";

import { useEffect, useState } from "react";
import { fetchSignupStatus } from "@/lib/api/signup";

// One read per page load, shared by every button and the sign-up page.
let status: Promise<boolean> | null = null;

/**
 * Whether clinics may start a free trial by themselves (a platform admin
 * opens it in the console). Null while asking; an answer that fails reads as
 * closed, so the website never offers a trial the API would refuse.
 */
export function useSignupsOpen(): boolean | null {
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    status ??= fetchSignupStatus()
      .then((s) => s.open === true)
      .catch(() => {
        status = null;
        return false;
      });
    status.then((value) => alive && setOpen(value));
    return () => {
      alive = false;
    };
  }, []);
  return open;
}
