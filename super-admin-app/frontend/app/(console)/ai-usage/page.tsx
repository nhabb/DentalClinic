"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { PageHeader } from "@/components/console/PageHeader";
import { Section } from "@/components/console/Section";
import { StatStrip } from "@/components/console/StatStrip";
import { DataTable, type Column } from "@/components/console/DataTable";
import { ErrorNote } from "@/components/console/ErrorNote";
import { ActiveBadge, RoleBadge } from "@/components/console/StatusBadge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { useApi } from "@/lib/useApi";
import { formatDate, formatNumber, timeAgo } from "@/lib/format";
import type { AccountUsage, AccountUsageDetail, ClinicUsage, ClinicUsageDetail, QuestionUsage, UsageOverview } from "@/lib/types";

const WINDOWS = [7, 30, 90] as const;
type Days = (typeof WINDOWS)[number];

/** Dollars with enough decimals to show sub-cent usage without rounding it to zero. */
const money = (usd: number) => (usd < 1 ? `$${usd.toFixed(4)}` : `$${usd.toFixed(2)}`);

const tokens = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : n >= 10_000 ? `${(n / 1_000).toFixed(1)}k` : formatNumber(n));

/**
 * OpenAI spend of the clinic AI assistant: per clinic, then per account of
 * the clinic you pick. Costs are estimates from list prices per model.
 */
export default function AiUsagePage() {
  const [days, setDays] = useState<Days>(30);
  const [selected, setSelected] = useState<ClinicUsage | null>(null);
  const [account, setAccount] = useState<AccountUsage | null>(null);

  const overview = useApi<UsageOverview>(`/ai-usage?days=${days}`);
  const detail = useApi<ClinicUsageDetail>(selected ? `/ai-usage/organizations/${selected.organization.id}?days=${days}` : null);
  const questions = useApi<AccountUsageDetail>(account ? `/ai-usage/accounts/${account.user.id}?days=${days}` : null);

  const pickClinic = (c: ClinicUsage) => {
    setSelected(c);
    setAccount(null);
  };

  const clinicColumns: Column<ClinicUsage>[] = [
    {
      key: "clinic",
      header: "Clinic",
      render: (c) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium text-ink-900">{c.organization.name}</span>
          <span className="block truncate text-xs text-ink-500">{c.organization.slug}</span>
        </span>
      ),
    },
    { key: "status", header: "Status", render: (c) => <ActiveBadge active={c.organization.is_active} /> },
    {
      key: "accounts",
      header: "Accounts",
      align: "end",
      render: (c) => (
        <span title={`${c.accounts.staff} staff of ${c.accounts.total} accounts`}>
          {formatNumber(c.accounts.total)} <span className="text-ink-400">({c.accounts.staff} staff)</span>
        </span>
      ),
    },
    { key: "ai_users", header: "Using AI", align: "end", render: (c) => formatNumber(c.accounts.ai_users) },
    { key: "questions", header: "Questions", align: "end", render: (c) => formatNumber(c.questions) },
    { key: "in", header: "Tokens in", align: "end", render: (c) => tokens(c.prompt_tokens) },
    { key: "out", header: "Tokens out", align: "end", render: (c) => tokens(c.completion_tokens) },
    { key: "cost", header: "Est. cost", align: "end", render: (c) => <span className="font-medium text-ink-900">{money(c.estimated_cost_usd)}</span> },
    { key: "last", header: "Last used", align: "end", render: (c) => <span className="text-ink-500">{c.last_used_at ? timeAgo(c.last_used_at) : "Never"}</span> },
  ];

  const accountColumns: Column<AccountUsage>[] = [
    {
      key: "name",
      header: "Account",
      render: (a) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium text-ink-900">
            {a.user.first_name} {a.user.last_name}
          </span>
          <span className="block truncate text-xs text-ink-500">{a.user.email ?? "No email"}</span>
        </span>
      ),
    },
    { key: "role", header: "Role", render: (a) => <RoleBadge role={a.user.role} /> },
    { key: "questions", header: "Questions", align: "end", render: (a) => formatNumber(a.questions) },
    { key: "rounds", header: "Model calls", align: "end", render: (a) => formatNumber(a.rounds) },
    { key: "tools", header: "Tool calls", align: "end", render: (a) => formatNumber(a.tool_calls) },
    { key: "in", header: "Tokens in", align: "end", render: (a) => tokens(a.prompt_tokens) },
    { key: "out", header: "Tokens out", align: "end", render: (a) => tokens(a.completion_tokens) },
    { key: "cost", header: "Est. cost", align: "end", render: (a) => <span className="font-medium text-ink-900">{money(a.estimated_cost_usd)}</span> },
    { key: "last", header: "Last used", align: "end", render: (a) => <span className="text-ink-500">{a.last_used_at ? timeAgo(a.last_used_at) : "Never"}</span> },
  ];

  const questionColumns: Column<QuestionUsage>[] = [
    {
      key: "when",
      header: "Asked",
      render: (q) => (
        <span className="whitespace-nowrap" title={new Date(q.asked_at).toLocaleString()}>
          {formatDate(q.asked_at)} · {new Date(q.asked_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      ),
    },
    { key: "model", header: "Model", render: (q) => <span className="font-mono text-xs text-ink-600">{q.model}</span> },
    { key: "rounds", header: "Model calls", align: "end", render: (q) => formatNumber(q.rounds) },
    { key: "tools", header: "Tool calls", align: "end", render: (q) => formatNumber(q.tool_calls) },
    { key: "in", header: "Tokens in", align: "end", render: (q) => tokens(q.prompt_tokens) },
    { key: "out", header: "Tokens out", align: "end", render: (q) => tokens(q.completion_tokens) },
    { key: "time", header: "Took", align: "end", render: (q) => `${(q.duration_ms / 1000).toFixed(1)}s` },
    { key: "cost", header: "Est. cost", align: "end", render: (q) => <span className="font-medium text-ink-900">{money(q.estimated_cost_usd)}</span> },
  ];

  const totals = overview.data?.totals;

  return (
    <>
      <PageHeader
        title="AI usage"
        subtitle="What the clinic assistant costs. Estimates from OpenAI list prices."
        actions={
          <Tabs
            label="Period"
            variant="pill"
            value={String(days)}
            onChange={(v) => setDays(Number(v) as Days)}
            items={WINDOWS.map((w) => ({ id: String(w), label: `${w} days` }))}
          />
        }
      />

      <main className="flex-1 space-y-8 p-4 sm:p-6 lg:p-8">
        {overview.error && <ErrorNote message={overview.error} />}
        {overview.loading && !overview.data && <LoadingSpinner label="Loading usage" />}

        {totals && (
          <StatStrip
            items={[
              { label: "Questions answered", value: formatNumber(totals.questions), hint: `Last ${days} days` },
              {
                label: "Estimated spend",
                value: money(totals.estimated_cost_usd),
                hint: `${tokens(totals.prompt_tokens)} tokens in · ${tokens(totals.completion_tokens)} out`,
              },
              {
                label: "Clinics using it",
                value: formatNumber(totals.clinics_using),
                hint: `of ${formatNumber(overview.data?.clinics.length ?? 0)} clinics`,
              },
              { label: "Accounts using it", value: formatNumber(totals.accounts_using) },
            ]}
          />
        )}

        {overview.data && (
          <Section title="Per clinic" description="Select a clinic to see its accounts." divider={false}>
            <Card>
              <DataTable
                columns={clinicColumns}
                rows={overview.data.clinics}
                rowKey={(c) => c.organization.id}
                onRowClick={pickClinic}
                empty={<EmptyState title="No clinics yet." />}
              />
            </Card>
          </Section>
        )}

        {selected && (
          <Section
            title={`${selected.organization.name}: per account`}
            description={
              detail.data
                ? `${detail.data.totals.accounts_using} account${detail.data.totals.accounts_using === 1 ? "" : "s"} used the assistant in the last ${days} days · ${money(detail.data.totals.estimated_cost_usd)} estimated.`
                : undefined
            }
            divider={false}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelected(null);
                  setAccount(null);
                }}
              >
                <X /> Close
              </Button>
            }
          >
            {detail.error ? (
              <ErrorNote message={detail.error} />
            ) : (
              <Card>
                {detail.loading && !detail.data ? (
                  <SkeletonRows rows={3} />
                ) : (
                  <DataTable
                    columns={accountColumns}
                    rows={detail.data?.accounts ?? []}
                    rowKey={(a) => a.user.id}
                    onRowClick={(a) => setAccount(a)}
                    empty={<EmptyState title="Nobody at this clinic used the assistant in this period." />}
                  />
                )}
              </Card>
            )}
          </Section>
        )}

        {account && (
          <Section
            title={`${account.user.first_name} ${account.user.last_name}: per question`}
            description={
              questions.data
                ? `${questions.data.questions.length} question${questions.data.questions.length === 1 ? "" : "s"} in the last ${days} days · ${money(questions.data.totals.estimated_cost_usd)} estimated. The question text is not stored.`
                : "The question text is not stored."
            }
            divider={false}
            action={
              <Button variant="ghost" size="sm" onClick={() => setAccount(null)}>
                <X /> Close
              </Button>
            }
          >
            {questions.error ? (
              <ErrorNote message={questions.error} />
            ) : (
              <Card>
                {questions.loading && !questions.data ? (
                  <SkeletonRows rows={3} />
                ) : (
                  <DataTable
                    columns={questionColumns}
                    rows={questions.data?.questions ?? []}
                    rowKey={(q) => q.id}
                    empty={<EmptyState title="No questions in this period." />}
                  />
                )}
              </Card>
            )}
          </Section>
        )}
      </main>
    </>
  );
}
