"use client";

import { LegalPage } from "@/components/legal/LegalPage";

/** Privacy Policy: the text is in the translations under `privacyPolicy`. */
export default function PrivacyPolicyPage() {
  return <LegalPage namespace="privacyPolicy" sections={10} path="/privacy-policy" />;
}
