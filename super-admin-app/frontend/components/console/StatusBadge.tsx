import { Badge } from "@/components/ui/Badge";

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <Badge tone={active ? "leaf" : "brick"} dot>
      {active ? "Active" : "Suspended"}
    </Badge>
  );
}

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  doctor: "Doctor",
  secretary: "Secretary",
  assistant: "Assistant",
  patient: "Patient",
  superadmin: "Platform admin",
};

/** A role is a label, not a status: plain text, sentence case. */
export function RoleBadge({ role }: { role: string }) {
  const label = ROLE_LABEL[role] ?? role.charAt(0).toUpperCase() + role.slice(1).replace(/[_-]/g, " ");
  return <span className="whitespace-nowrap text-ink-700">{label}</span>;
}
