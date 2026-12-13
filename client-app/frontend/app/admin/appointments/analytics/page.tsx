import { redirect } from "next/navigation";

/** This report is a section of the dashboard now, with the others. */
export default function Page() {
  redirect("/admin#appointments");
}
