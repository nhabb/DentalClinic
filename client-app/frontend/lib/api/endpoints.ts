/**
 * API Endpoints Configuration
 *
 * This file contains all API endpoint URLs used by the frontend.
 * Backend developers should implement these endpoints to match this contract.
 *
 * Base URL: same origin; next.config.ts forwards /api/* to the backend
 */

export const API_BASE_URL = "";

/**
 * API Endpoints
 * All paths are relative to API_BASE_URL
 */
export const ENDPOINTS = {
  // ============================================
  // AUTHENTICATION
  // ============================================
  AUTH: {
    /** POST - Patient login with email/password */
    LOGIN: "/api/auth/login",
    /** POST - A clinic signs itself up: its own Basmaflow with a free trial; the owner is emailed a link to set a password (public) */
    SIGNUP: "/api/auth/signup",
    /** POST - { email } send that confirmation link again; same answer whether or not one was sent (public) */
    SIGNUP_RESEND: "/api/auth/signup/resend",
    /** Public: whether clinics may sign up by themselves right now. */
    SIGNUP_STATUS: "/api/auth/signup/status",
    /** GET - Check authentication status / get current user */
    ME: "/api/auth/me",
    /** POST - Patient logout */
    LOGOUT: "/api/auth/logout",
    /** POST - { email } "Forgot password?": emails a 6-digit code; same answer for any address (public) */
    PASSWORD_FORGOT: "/api/auth/password/forgot",
    /** POST - { email, code, password } sets the password with the emailed code and signs in (public) */
    PASSWORD_CODE: "/api/auth/password/code",
    /** POST - { token, password } sets the password from an invite link and signs in; GET /validate?token= checks the link (public) */
    SET_PASSWORD: "/api/auth/set-password",
    /** POST - { current_password } signed in: emails a 6-digit code for changing it (5 wrong in 15 min, then a wait) */
    PASSWORD_CHANGE_CODE: "/api/auth/password/change/code",
    /** POST - { current_password, code, new_password } changes it; other sessions end, this browser gets a new one */
    PASSWORD_CHANGE: "/api/auth/password/change",
    /** POST - ends every session of the signed-in account, this one included */
    LOGOUT_ALL: "/api/auth/logout-all",
    /** GET - the signed-in person's accounts in every clinic (same email and password) and the email; switch by signing in with account_id */
    ACCOUNTS: "/api/auth/accounts",
    /** POST - Complete patient profile after initial login */
    COMPLETE_PROFILE: "/api/auth/complete-profile",
    /** POST - Admin staff login (legacy) */
    ADMIN_LOGIN: "/api/auth/admin/login",
    /** POST - Doctor login with email/password */
    DOCTOR_LOGIN: "/api/auth/doctor/login",
    /** POST - Secretary login with email/password */
    SECRETARY_LOGIN: "/api/auth/secretary/login",
  },

  // ============================================
  // PATIENTS
  // ============================================
  PATIENTS: {
    /** GET - Get current patient profile */
    PROFILE: "/api/patients/profile",
    /** PUT - Update patient profile */
    UPDATE_PROFILE: "/api/patients/profile",
    /** GET - Get patient dashboard data */
    DASHBOARD: "/api/patients/dashboard",
    /** GET - Get all patients (admin) */
    LIST: "/api/patients",
    /** GET - Get patient by ID (admin) */
    GET_BY_ID: (id: string | number) => `/api/patients/${id}`,
    /** GET - Get patient history by ID (admin) */
    HISTORY: (id: string | number) => `/api/patients/${id}/history`,
  },

  // ============================================
  // APPOINTMENTS
  // ============================================
  // ============================================
  // ROOMS AND THE ROOMS BOARD (patients moving room to room)
  // ============================================
  ME: {
    /** GET / PUT - the signed-in person's look: theme and accent (any signed-in user, their own row) */
    PREFERENCES: "/api/me/preferences",
  },
  SUBSCRIPTION: {
    /** GET - the clinic's Basmaflow plan, state, payments and how to pay (clinic:settings) */
    MINE: "/api/subscription",
    /** GET - the plans Basmaflow offers, for the public price list (public) */
    PLANS: "/api/plans",
  },
  ROOMS: {
    /** GET - A branch's rooms (?branch_id=&include_hidden=true) (appointments:read); POST - add one (clinic:settings) */
    LIST: "/api/rooms",
    /** PATCH - rename, kind, hide/show; DELETE - only a room no visit used (clinic:settings) */
    ONE: (id: string | number) => `/api/rooms/${id}`,
    /** PUT - a branch's rooms in a new order { branch_id, ids } (clinic:settings) */
    ORDER: "/api/rooms/order",
  },
  FLOOR: {
    /** GET - today's board for a branch (?branch_id=): rooms, visits, expected appointments, staff (appointments:read) */
    BOARD: "/api/floor",
    /** POST - check in today's appointment { appointment_id } or a walk-in { patient_id, doctor_id, reason? } (appointments:edit) */
    CHECK_IN: "/api/floor/check-in",
    /** POST - { room_id | null, doctor_id?, assistant_id?, force? }; 409 code room_busy (appointments:edit) */
    MOVE: (id: string | number) => `/api/floor/visits/${id}/move`,
    /** POST - finish the visit: today's appointment becomes completed (appointments:edit) */
    FINISH: (id: string | number) => `/api/floor/visits/${id}/finish`,
    /** POST - { note? } left without finishing; the appointment is untouched (appointments:edit) */
    LEAVE: (id: string | number) => `/api/floor/visits/${id}/leave`,
  },

  APPOINTMENTS: {
    /** GET - Get available time slots for a date */
    SLOTS: "/api/appointments/slots",
    /** POST - Book a new appointment */
    CREATE: "/api/appointments",
    /** POST - Staff add an appointment without a free slot: a visit that already happened (completed) or an upcoming one (scheduled) */
    CREATE_DIRECT: "/api/appointments/direct",
    /** POST - Move an upcoming appointment: it becomes postponed, pointing at a new confirmed one at the new time */
    POSTPONE: (id: string | number) => `/api/appointments/${id}/postpone`,
    /** PATCH - Change an upcoming appointment's time, length or doctor in place (no postponed record) */
    RETIME: (id: string | number) => `/api/appointments/${id}/time`,
    /** GET - Get patient's appointments */
    LIST: "/api/appointments",
    /** GET - Get appointment by ID */
    GET_BY_ID: (id: string | number) => `/api/appointments/${id}`,
    /** PUT - Update appointment */
    UPDATE: (id: string | number) => `/api/appointments/${id}`,
    /** DELETE - Cancel appointment */
    CANCEL: (id: string | number) => `/api/appointments/${id}`,
    /** PUT - Reschedule appointment */
    RESCHEDULE: (id: string | number) => `/api/appointments/${id}/reschedule`,
    /** GET - Get today's appointments (admin) */
    TODAY: "/api/appointments/today",
    /** GET - Get all appointments (admin) */
    ALL: "/api/admin/appointments",
  },

  // ============================================
  // DOCTORS
  // ============================================
  DOCTORS: {
    /** GET - Get list of all doctors (public - for patient selection) */
    LIST: "/api/doctors",
    /** GET - Get doctor by ID */
    GET_BY_ID: (id: string | number) => `/api/doctors/${id}`,
    /** GET - Get doctor availability for a date range */
    AVAILABILITY: (id: string | number) => `/api/doctors/${id}/availability`,
    /** GET - Get doctor's profile (for logged-in doctor) */
    PROFILE: "/api/doctors/profile",
    /** PUT - Update doctor's profile */
    UPDATE_PROFILE: "/api/doctors/profile",
    /** GET - Get doctor's patients */
    PATIENTS: (id: string | number) => `/api/doctors/${id}/patients`,
    /** GET - Get doctor's appointments */
    APPOINTMENTS: (id: string | number) => `/api/doctors/${id}/appointments`,
    /** GET - Get doctor's stats/dashboard data */
    STATS: (id: string | number) => `/api/doctors/${id}/stats`,
  },

  // ============================================
  // PROCEDURES
  // ============================================
  PROCEDURES: {
    /** GET - Get list of available procedures */
    LIST: "/api/procedures",
    /** GET - Get procedure by ID */
    GET_BY_ID: (id: string) => `/api/procedures/${id}`,
  },

  // ============================================
  // MEDICAL RECORDS
  // ============================================
  MEDICAL_RECORDS: {
    /** GET - Get patient's medical records */
    LIST: "/api/medical-records",
    /** GET - Get specific record by ID */
    GET_BY_ID: (id: string | number) => `/api/medical-records/${id}`,
    /** GET - Get patient's dental chart */
    DENTAL_CHART: "/api/medical-records/dental-chart",
    /** GET - Get patient's documents */
    DOCUMENTS: "/api/medical-records/documents",
    /** GET - Download document by ID */
    DOWNLOAD_DOCUMENT: (id: string | number) => `/api/medical-records/documents/${id}/download`,
  },

  // ============================================
  // PRESCRIPTIONS
  // ============================================
  PRESCRIPTIONS: {
    /** GET - Get patient's prescriptions */
    LIST: "/api/prescriptions",
    /** GET - Get prescription by ID */
    GET_BY_ID: (id: string | number) => `/api/prescriptions/${id}`,
    /** POST - Request prescription refill */
    REQUEST_REFILL: (id: string | number) => `/api/prescriptions/${id}/refill`,
    /** GET - Get recommended procedures for patient */
    RECOMMENDED_PROCEDURES: "/api/prescriptions/recommended-procedures",
  },

  // ============================================
  // BILLING & PAYMENTS
  // ============================================
  BILLING: {
    /** GET - Get patient's invoices */
    INVOICES: "/api/billing/invoices",
    /** GET - Get invoice by ID */
    INVOICE_BY_ID: (id: string) => `/api/billing/invoices/${id}`,
    /** GET - Get payment history */
    PAYMENTS: "/api/billing/payments",
    /** POST - Make a payment */
    MAKE_PAYMENT: "/api/billing/payments",
    /** GET - Get insurance claims */
    INSURANCE_CLAIMS: "/api/billing/insurance-claims",
    /** GET - Get billing summary */
    SUMMARY: "/api/billing/summary",
    /** GET - Receipts (RT) and refunds (RF); ?patient_id ?kind ?status ?from ?to */
    RECEIPTS: "/api/billing/receipts",
    /** POST - A deposit: a receipt with no invoice (billing:create) */
    NEW_RECEIPT: "/api/billing/receipts",
    /** GET - One receipt with its invoices and refunds */
    RECEIPT_BY_ID: (id: string | number) => `/api/billing/receipts/${id}`,
    /** POST - Refund out of one receipt, never more than it holds (billing:edit) */
    REFUND_RECEIPT: (id: string | number) => `/api/billing/receipts/${id}/refunds`,
    /** POST - Use part of a receipt on one invoice (billing:edit) */
    APPLY_RECEIPT: (id: string | number) => `/api/billing/payments/${id}/allocations`,
    /** POST - Cancel an invoice; its receipts are released, `refund: true` hands the money back (billing:edit) */
    CANCEL_INVOICE: (id: string | number) => `/api/billing/invoices/${id}/void`,
    /** POST - Cancel an invoice and issue a corrected one in its place, paid from the balance; the two point at each other (billing:create + billing:edit) */
    REPLACE_INVOICE: (id: string | number) => `/api/billing/invoices/${id}/replace`,
    /** POST - Receive a payment: a receipt, paid onto the ticked bills (`invoice_ids`) oldest due first, the rest kept prepaid (billing:create) */
    RECEIVE_PAYMENT: (patientId: string | number) => `/api/billing/patients/${patientId}/payments`,
    /** POST - Refund prepaid money, newest receipt first, with a reason (billing:edit) */
    REFUND_PREPAID: (patientId: string | number) => `/api/billing/patients/${patientId}/credit-refunds`,
    /** GET - Who is holding prepaid money: patient, total held, receipts, since; ?page ?search ?with_counts */
    PREPAID: "/api/billing/prepaid",
    /** POST - Use prepaid money on one invoice, oldest receipt first; body { amount? }. A correction, not a desk act (billing:edit) */
    PAY_FROM_BALANCE: (id: string | number) => `/api/billing/invoices/${id}/pay-from-balance`,
  },

  // ============================================
  // QUOTES (the plan, priced)
  // ============================================
  QUOTES: {
    /** GET - Every patient's plan, newest first */
    LIST: "/api/quotes",
    /** GET - One patient's plan with its lines, figures and sent history */
    FOR_PATIENT: (patientId: string | number) => `/api/quotes/patients/${patientId}`,
    /** PATCH - Price one line of the plan; refused once the line is on a bill (billing:create) */
    PRICE_LINE: (quoteId: string | number, recordId: string | number) =>
      `/api/quotes/${quoteId}/lines/${recordId}/price`,
    /** POST - Give the plan to the patient: a dated record of what they were handed (billing:create) */
    SEND: (quoteId: string | number) => `/api/quotes/${quoteId}/send`,
    /** POST - Record that the patient agreed (billing:create) */
    ACCEPT: (quoteId: string | number) => `/api/quotes/${quoteId}/accept`,
    /** PATCH - A note on the plan (billing:create) */
    NOTES: (quoteId: string | number) => `/api/quotes/${quoteId}/notes`,
  },

  // ============================================
  // CLINIC LISTS (Settings -> Lists; wrappers in lib/api/clinic-lists.ts)
  // ============================================
  CLINIC_LISTS: {
    /** GET ?include_hidden (records:read) - the clinic's treatments, in order */
    PROCEDURES: "/api/clinic-lists/procedures",
    /** GET ?include_hidden (lab:read) - what the lab makes */
    LAB_WORK_TYPES: "/api/clinic-lists/lab-work-types",
    /** GET ?include_hidden (lab:read) - lab materials */
    LAB_MATERIALS: "/api/clinic-lists/lab-materials",
    /** POST (clinic:settings) { label, tooth_effect? } - add to procedures | lab-work-types | lab-materials */
    LIST: (list: string) => `/api/clinic-lists/${list}`,
    /** PATCH (clinic:settings) { label?, is_active?, tooth_effect? }; DELETE (clinic:settings) when nothing uses it */
    ITEM: (list: string, id: string | number) => `/api/clinic-lists/${list}/${id}`,
    /** PUT (clinic:settings) { ids } - the new order */
    ORDER: (list: string) => `/api/clinic-lists/${list}/order`,
  },

  // ============================================
  // TEAM & LAB (who did chart work, its lab cases; staff only, no cost)
  // ============================================
  // The chart's "Team & lab" section; wrappers in lib/api/work-case.ts.
  // Lab cost and an outside doctor's fee come back empty without pricing:read.
  WORK_CASE: {
    /** GET (records:read) - the staff who can be listed on work: doctors, then assistants, then the rest, with role names */
    TEAM: "/api/patient-work/team",
    /** GET (records:read) - the clinic doctors and assistants who helped with each of a patient's records */
    HELPERS: (patientId: string | number) => `/api/patient-work/helpers/${patientId}`,
    /** POST (records:edit) { user_id } - list a clinic doctor on a record */
    ADD_HELPER: (recordId: string | number) => `/api/patient-work/records/${recordId}/helpers`,
    /** DELETE (records:edit) - take them off */
    REMOVE_HELPER: (recordId: string | number, userId: string | number) =>
      `/api/patient-work/records/${recordId}/helpers/${userId}`,
    /** GET ?patient_id (specialists:read); POST (specialists:create) - outside doctors, linked by record_id */
    CONSULTATIONS: "/api/consultations",
    /** PATCH (specialists:edit); DELETE (specialists:delete) */
    CONSULTATION: (id: string | number) => `/api/consultations/${id}`,
    /** GET (specialists:read); POST (specialists:create) - the outside doctors the clinic works with */
    SPECIALISTS: "/api/specialists",
    /** GET ?patient_id (lab:read); POST (lab:create) - lab cases, linked by record_id */
    LAB_CASES: "/api/lab-orders",
    /** PATCH (lab:edit) { status } dates the step itself; DELETE (lab:delete), its files too */
    LAB_CASE: (id: string | number) => `/api/lab-orders/${id}`,
    /** POST (lab:edit) { file_name, size_bytes } - a one-time link into the private bucket lab-files */
    LAB_FILE_UPLOAD_URL: (id: string | number) => `/api/lab-orders/${id}/files/upload-url`,
    /** POST (lab:edit) { path, file_name } - keep a finished upload with the case */
    LAB_FILES: (id: string | number) => `/api/lab-orders/${id}/files`,
    /** GET (lab:read) - a download link valid for five minutes */
    LAB_FILE_DOWNLOAD: (id: string | number, fileId: string | number) => `/api/lab-orders/${id}/files/${fileId}/download`,
    /** POST (lab:edit) { note } - the message the lab would receive, and its email / WhatsApp number */
    LAB_SEND_PREVIEW: (id: string | number) => `/api/lab-orders/${id}/send/preview`,
    /** POST (lab:edit) { channel: email|whatsapp, note, mark_sent } - email now, or a wa.me link to open */
    LAB_SEND: (id: string | number) => `/api/lab-orders/${id}/send`,
    /** DELETE (lab:edit) - the row and its bytes */
    LAB_FILE: (id: string | number, fileId: string | number) => `/api/lab-orders/${id}/files/${fileId}`,
    /** GET (lab:read); POST (lab:create) - the labs the clinic works with */
    LABS: "/api/labs",
  },

  // ============================================
  // EXPENSES (what the clinic pays)
  // ============================================
  EXPENSES: {
    /** GET - List (?to_pay ?supplier_id ?category ?status ?search ?from ?to); POST - new expense (EX…) */
    LIST: "/api/expenses",
    BY_ID: (id: string | number) => `/api/expenses/${id}`,
    /** POST - Record a payment on an expense */
    PAYMENTS: (id: string | number) => `/api/expenses/${id}/payments`,
    /** POST (multipart "file") - keep a file with the expense; DELETE /:attachmentId removes it */
    ATTACHMENTS: (id: string | number) => `/api/expenses/${id}/attachments`,
    /** GET / POST; PATCH /:id - suppliers the clinic pays */
    SUPPLIERS: "/api/expense-suppliers",
    /** GET / POST; PATCH /:id - the clinic's own categories */
    CATEGORIES: "/api/expense-categories",
    /** GET / POST; PATCH / DELETE /:id - repeating expenses */
    REMINDERS: "/api/expense-reminders",
  },

  // ============================================
  // NOTIFICATIONS
  // ============================================
  NOTIFICATIONS: {
    /** GET - Get patient's notifications */
    LIST: "/api/notifications",
    /** PUT - Mark notification as read */
    MARK_READ: (id: string | number) => `/api/notifications/${id}/read`,
    /** PUT - Mark all notifications as read */
    MARK_ALL_READ: "/api/notifications/read-all",
    /** GET - Get unread count */
    UNREAD_COUNT: "/api/notifications/unread-count",
  },

  // ============================================
  // ADMIN - DASHBOARD
  // ============================================
  ADMIN: {
    /** GET - Get admin dashboard stats */
    STATS: "/api/admin/stats",
    /** GET - Get revenue data */
    REVENUE: "/api/admin/revenue",
  },

  // ============================================
  // ADMIN - INVENTORY
  // ============================================
  INVENTORY: {
    /** GET - Get all inventory items */
    LIST: "/api/admin/inventory",
    /** GET - Get inventory item by ID */
    GET_BY_ID: (id: string | number) => `/api/admin/inventory/${id}`,
    /** PUT - Update inventory item */
    UPDATE: (id: string | number) => `/api/admin/inventory/${id}`,
    /** POST - Add new inventory item */
    CREATE: "/api/admin/inventory",
    /** GET - Get low stock alerts */
    LOW_STOCK: "/api/admin/inventory/low-stock",
  },

  // ============================================
  // ADMIN - TRANSACTIONS
  // ============================================
  TRANSACTIONS: {
    /** GET - Get all transactions */
    LIST: "/api/admin/transactions",
    /** GET - Get transaction by ID */
    GET_BY_ID: (id: string | number) => `/api/admin/transactions/${id}`,
  },

  // ============================================
  // ADMIN - SETTINGS
  // ============================================
  // The /admin/settings page; wrappers in lib/api/settings.ts.
  WHATSAPP: {
    /** GET (whatsapp:read); PUT (whatsapp:edit) phone_number_id, waba_id, access_token, app_secret, default_country_code, default_language; DELETE (whatsapp:edit) */
    CONNECTION: "/api/whatsapp/connection",
    /** POST (whatsapp:send) { to? } - check with Meta, send hello_world */
    TEST: "/api/whatsapp/connection/test",
    /** GET (whatsapp:read); PUT (whatsapp:edit) from_name, reply_to, own SMTP; DELETE (whatsapp:edit) - the email sender for reminders */
    EMAIL: "/api/whatsapp/email",
    /** POST (whatsapp:send) { to? } - send a test email */
    EMAIL_TEST: "/api/whatsapp/email/test",
    /** GET - every wording with Meta's status */
    TEMPLATES: "/api/whatsapp/templates",
    /** PUT (whatsapp:edit) { body } */
    TEMPLATE: (id: string | number) => `/api/whatsapp/templates/${id}`,
    /** POST (whatsapp:edit) { ids? } - submit drafts to Meta */
    TEMPLATES_SUBMIT: "/api/whatsapp/templates/submit",
    /** POST (whatsapp:edit) - read Meta's verdicts */
    TEMPLATES_REFRESH: "/api/whatsapp/templates/refresh-status",
    /** GET - every rule */
    RULES: "/api/whatsapp/rules",
    /** PUT (whatsapp:edit) { enabled?, at_time?, days_after_due?, repeat_every_days?, months_since_visit?, max_per_run? } */
    RULE: (kind: string) => `/api/whatsapp/rules/${kind}`,
    /** GET ?status ?kind ?search ?from ?to ?page ?limit ?with_counts - the log */
    MESSAGES: "/api/whatsapp/messages",
    /** POST (whatsapp:send) - send what is due now */
    RUN: "/api/whatsapp/run",
    /** POST (whatsapp:send) */
    MESSAGE_RETRY: (id: string | number) => `/api/whatsapp/messages/${id}/retry`,
  },
  SETTINGS: {
    /** GET; PATCH (clinic:settings) - name, legal name, contact, timezone, currency */
    ORGANIZATION: "/api/organizations/me",
    /** GET; PATCH (clinic:settings) - address and opening hours */
    CLINIC_PROFILE: "/api/clinic-profile",
    /** PATCH multipart "file" (clinic:settings) - the clinic logo */
    CLINIC_LOGO: "/api/clinic-profile/logo",
    /** GET ?include_inactive=true; POST (branches:create) */
    BRANCHES: "/api/branches",
    /** PATCH (branches:edit); DELETE (branches:delete, only with no data) */
    BRANCH: (id: string | number) => `/api/branches/${id}`,
    /** PATCH (branches:edit) - make it the default branch */
    BRANCH_DEFAULT: (id: string | number) => `/api/branches/${id}/default`,
  },
} as const;

/**
 * Full URL builder
 * Combines base URL with endpoint path
 */
export const buildUrl = (endpoint: string): string => {
  return `${API_BASE_URL}${endpoint}`;
};
