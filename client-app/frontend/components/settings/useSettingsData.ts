"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * What a Settings section reads when it opens: the data, whether it failed,
 * a way to read it again, and a setter for what a save hands back.
 */
export function useSettingsData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      setData(await load());
    } catch {
      setFailed(true);
    }
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, setData, failed, reload };
}
