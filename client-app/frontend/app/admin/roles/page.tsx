import { redirect } from "next/navigation";

/** Roles & access moved into Settings (2026-12-14); old links and bookmarks land there. */
export default function RolesPage() {
  redirect("/admin/settings/roles");
}
