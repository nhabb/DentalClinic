"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/PageHeader";
import { Section } from "@/components/console/Section";
import { ErrorNote } from "@/components/console/ErrorNote";
import { InviteLinkCard } from "@/components/console/InviteLinkCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/FormField";
import { ApiError, post } from "@/lib/api";
import { slugify } from "@/lib/format";
import type { OnboardResult } from "@/lib/types";
import { PhoneField } from "@/components/ui/PhoneField";

interface FormState {
  name: string;
  slug: string;
  slugTouched: boolean;
  email: string;
  phone: string;
  currency: string;
  timezone: string;
  branchName: string;
  branchCity: string;
  branchAddress: string;
  branchPhone: string;
  ownerFirst: string;
  ownerLast: string;
  ownerEmail: string;
  ownerPhone: string;
  free: boolean;
}

const initial: FormState = {
  name: "",
  slug: "",
  slugTouched: false,
  email: "",
  phone: "",
  currency: "USD",
  timezone: "Asia/Beirut",
  branchName: "Main Branch",
  branchCity: "",
  branchAddress: "",
  branchPhone: "",
  ownerFirst: "",
  ownerLast: "",
  ownerEmail: "",
  ownerPhone: "",
  free: false,
};

/** One page, three sections: the clinic, its first branch, its first admin. */
export default function OnboardClinicPage() {
  const [form, setForm] = useState<FormState>(initial);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<OnboardResult | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setName = (name: string) => setForm((f) => ({ ...f, name, slug: f.slugTouched ? f.slug : slugify(name) }));

  const hasOwner = form.ownerEmail.trim() !== "" || form.ownerFirst.trim() !== "" || form.ownerLast.trim() !== "";
  const orNull = (v: string) => (v.trim() ? v.trim() : undefined);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const created = await post<OnboardResult>("/organizations", {
        name: form.name.trim(),
        slug: form.slug.trim(),
        email: orNull(form.email),
        phone: orNull(form.phone),
        currency: form.currency,
        timezone: form.timezone,
        default_branch: {
          name: form.branchName.trim() || "Main Branch",
          city: orNull(form.branchCity),
          address: orNull(form.branchAddress),
          phone: orNull(form.branchPhone),
        },
        ...(hasOwner
          ? {
              owner: {
                first_name: form.ownerFirst.trim(),
                last_name: form.ownerLast.trim(),
                email: form.ownerEmail.trim(),
                phone: orNull(form.ownerPhone),
              },
            }
          : {}),
        ...(form.free ? { free: true } : {}),
      });
      setResult(created);
      toast.success(`${created.name} is onboarded`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the platform API");
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <>
        <PageHeader eyebrow={<Link href="/organizations" className="hover:text-ink-900">Clinics</Link>} title="Clinic onboarded" />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-2xl space-y-5">
            <div>
              <h2 className="text-[15px] font-semibold text-ink-900">{result.name} is ready.</h2>
              <dl className="mt-3 divide-y divide-ink-100 border-y border-ink-200 text-sm">
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-500">Slug</dt>
                  <dd className="font-mono text-[13px] text-ink-900">{result.slug}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-500">Default branch</dt>
                  <dd className="text-ink-900">{result.branches[0]?.name ?? "—"}</dd>
                </div>
              </dl>
              <p className="mt-3 text-[13px] text-ink-500">
                Staff sign in at the clinic app. Visitors reach the clinic through its subdomain, or the{" "}
                <code className="font-mono text-ink-700">X-Organization: {result.slug}</code> header.
              </p>
            </div>
            {result.invite && result.owner && (
              <InviteLinkCard
                invite={result.invite}
                recipient={`${result.owner.first_name} ${result.owner.last_name} (${result.owner.email})`}
                emailed={result.emailed}
              />
            )}
            <div className="flex flex-wrap gap-2">
              <Link href={`/organizations/${result.id}`}>
                <Button>Open clinic</Button>
              </Link>
              <Button
                variant="outline"
                onClick={() => {
                  setResult(null);
                  setForm(initial);
                }}
              >
                Onboard another
              </Button>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/organizations" className="hover:text-ink-900">Clinics</Link>}
        title="Onboard a clinic"
        subtitle="The clinic, its first branch and, if you like, its first administrator."
      />
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <form onSubmit={submit} className="max-w-3xl space-y-10">
          {error && <ErrorNote message={error} />}

          <Section title="Clinic">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Clinic name" required className="sm:col-span-2">
                <Input required value={form.name} onChange={(e) => setName(e.target.value)} placeholder="Smile Center" />
              </FormField>
              <FormField label="Slug" required hint="Lowercase letters, digits and dashes. Used in the clinic's addresses.">
                <Input
                  required
                  pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                  value={form.slug}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value, slugTouched: true }))}
                  placeholder="smile-center"
                />
              </FormField>
              <FormField label="Contact email">
                <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="contact@clinic.com" />
              </FormField>
              <FormField label="Phone">
                <PhoneField value={form.phone} onChange={(v) => set("phone", v)} />
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Currency">
                  <Input value={form.currency} maxLength={3} onChange={(e) => set("currency", e.target.value.toUpperCase())} />
                </FormField>
                <FormField label="Timezone">
                  <Input value={form.timezone} onChange={(e) => set("timezone", e.target.value)} />
                </FormField>
              </div>
              <label className="flex items-start gap-3 sm:col-span-2">
                <input type="checkbox" checked={form.free} onChange={(e) => set("free", e.target.checked)} className="mt-0.5 size-4" />
                <span>
                  <span className="block text-sm font-medium text-ink-900">Free clinic</span>
                  <span className="block text-xs text-ink-500">
                    Not charged: no trial, never due or overdue. You can change this later on its Subscription tab.
                  </span>
                </span>
              </label>
            </div>
          </Section>

          <Section title="First branch" description="New slots, stock and invoices land here by default.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Branch name" required>
                <Input required value={form.branchName} onChange={(e) => set("branchName", e.target.value)} />
              </FormField>
              <FormField label="City">
                <Input value={form.branchCity} onChange={(e) => set("branchCity", e.target.value)} placeholder="Beirut" />
              </FormField>
              <FormField label="Address" className="sm:col-span-2">
                <Input value={form.branchAddress} onChange={(e) => set("branchAddress", e.target.value)} placeholder="Hamra Street, Beirut" />
              </FormField>
              <FormField label="Branch phone">
                <Input value={form.branchPhone} onChange={(e) => set("branchPhone", e.target.value)} />
              </FormField>
            </div>
          </Section>

          <Section title="First administrator" description="Optional. They get an email with a link to set a password.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="First name" required={hasOwner}>
                <Input required={hasOwner} value={form.ownerFirst} onChange={(e) => set("ownerFirst", e.target.value)} />
              </FormField>
              <FormField label="Last name" required={hasOwner}>
                <Input required={hasOwner} value={form.ownerLast} onChange={(e) => set("ownerLast", e.target.value)} />
              </FormField>
              <FormField label="Email" required={hasOwner}>
                <Input type="email" required={hasOwner} value={form.ownerEmail} onChange={(e) => set("ownerEmail", e.target.value)} />
              </FormField>
              <FormField label="Phone">
                <Input value={form.ownerPhone} onChange={(e) => set("ownerPhone", e.target.value)} />
              </FormField>
            </div>
          </Section>

          <div className="flex items-center gap-2 border-t border-ink-200 pt-5">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create clinic"}
            </Button>
            <Link href="/organizations">
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </main>
    </>
  );
}
