import type { Locale } from "@/lib/i18n/locale-routes";
import type { PagePath } from "./paths";

/** The short name of each search page, per language: for menus, footers and breadcrumbs. */
export const PAGE_LABELS: Record<Locale, Record<PagePath, string>> = {
  en: {
    "/features/appointments": "Appointments",
    "/features/dental-chart": "Dental chart",
    "/features/billing": "Quotes & billing",
    "/features/whatsapp-reminders": "WhatsApp reminders",
    "/features/lab-cases": "Lab cases",
    "/features/rooms": "Rooms & patient flow",
    "/features/branches-and-roles": "Branches & roles",
    "/dental-software-lebanon": "Dental software in Lebanon",
    "/compare/excel": "Basmaflow vs Excel",
  },
  ar: {
    "/features/appointments": "المواعيد",
    "/features/dental-chart": "مخطط الأسنان",
    "/features/billing": "عروض الأسعار والفواتير",
    "/features/whatsapp-reminders": "تذكيرات واتساب",
    "/features/lab-cases": "طلبات المختبر",
    "/features/rooms": "الغرف ومسار المرضى",
    "/features/branches-and-roles": "الفروع والصلاحيات",
    "/dental-software-lebanon": "برنامج عيادات الأسنان في لبنان",
    "/compare/excel": "Basmaflow مقابل إكسل",
  },
  fr: {
    "/features/appointments": "Rendez-vous",
    "/features/dental-chart": "Schéma dentaire",
    "/features/billing": "Devis et facturation",
    "/features/whatsapp-reminders": "Rappels WhatsApp",
    "/features/lab-cases": "Cas de laboratoire",
    "/features/rooms": "Salles et flux patients",
    "/features/branches-and-roles": "Sites et rôles",
    "/dental-software-lebanon": "Logiciel dentaire au Liban",
    "/compare/excel": "Basmaflow ou Excel",
  },
};
