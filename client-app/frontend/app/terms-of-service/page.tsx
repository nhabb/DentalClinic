"use client";

import { LegalPage } from "@/components/legal/LegalPage";

/** Terms of Service: the text is in the translations under `termsOfService`. */
export default function TermsOfServicePage() {
  return <LegalPage namespace="termsOfService" sections={12} path="/terms-of-service" />;
}
