"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchConsultations,
  fetchHelpingDoctors,
  fetchLabCases,
  type Consultation,
  type HelpingDoctor,
  type LabCase,
} from "@/lib/api/work-case";

/** Who helped with one piece of chart work, and its lab cases. */
export interface WorkCase {
  helpers: HelpingDoctor[];
  outside: Consultation[];
  lab: LabCase[];
}

const NONE: WorkCase = { helpers: [], outside: [], lab: [] };

/** Which of the three lists the signed-in role may read. */
export interface WorkCaseAccess {
  helpers: boolean;
  outside: boolean;
  lab: boolean;
}

/**
 * One patient's team and lab cases, read once for the whole chart and grouped
 * by chart record. A list the role may not read is simply empty, and a list
 * that fails to load does not take the other two down with it.
 */
export function useWorkCases(patientId: number | null, access: WorkCaseAccess) {
  const [all, setAll] = useState<WorkCase>(NONE);
  // The patient whose lists are on screen: a slow answer for the previous
  // patient must not land on the next one's chart.
  const current = useRef<number | null>(null);
  const { helpers, outside, lab } = access;

  const reload = useCallback(async () => {
    current.current = patientId;
    if (patientId == null) {
      setAll(NONE);
      return;
    }
    const [h, o, l] = await Promise.all([
      helpers ? fetchHelpingDoctors(patientId).catch(() => []) : [],
      outside ? fetchConsultations(patientId).catch(() => []) : [],
      lab ? fetchLabCases(patientId).catch(() => []) : [],
    ]);
    if (current.current === patientId) setAll({ helpers: h, outside: o, lab: l });
  }, [patientId, helpers, outside, lab]);

  useEffect(() => {
    setAll(NONE);
    void reload();
  }, [reload]);

  const forRecord = useCallback(
    (recordId: number): WorkCase => {
      const id = String(recordId);
      return {
        helpers: all.helpers.filter((x) => x.record_id === id),
        outside: all.outside.filter((x) => String(x.record_id) === id),
        lab: all.lab.filter((x) => String(x.record_id) === id),
      };
    },
    [all],
  );

  return { forRecord, reload };
}
