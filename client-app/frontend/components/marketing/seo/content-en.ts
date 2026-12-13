import type { LanguageContent } from "./pages";

/* English. Every claim here is something Basmaflow does today; keep it so. */
export const EN: LanguageContent = {
  chrome: {
    home: "Home",
    features: "Features",
    whatYouCan: "What you can do",
    howItWorks: "How it works",
    sideBySide: "Side by side",
    questions: "Questions",
    related: "More of Basmaflow",
    learnMore: "Learn more",
  },
  pages: {
    "/features/appointments": {
      metaTitle: "Dental appointment scheduling software",
      metaDescription:
        "Book, move and confirm dental appointments on one calendar: day, week and month views, every dentist side by side, drag to reschedule, no double bookings. Free 14-day trial.",
      eyebrow: "Appointments & calendar",
      h1: "A dental appointment calendar with a column for each dentist",
      intro:
        "See every dentist's day side by side, book in a few clicks and move appointments by dragging them. Basmaflow keeps one dentist to one time, records every change and tells the patient on WhatsApp.",
      points: [
        { title: "Day, week and month views", text: "Switch views in one click. The day view gives each dentist their own column, so the front desk sees who is free right now." },
        { title: "Drag to move, drag to lengthen", text: "Move an appointment to another time, day or dentist by dragging it, or stretch it for a longer visit. Basmaflow asks whether it is a correction or a postponement." },
        { title: "No double bookings", text: "A dentist can only be in one appointment at a time. If two people book the same time at the same moment, the second is told before anything is saved." },
        { title: "Confirm, postpone, cancel, no-show", text: "Every appointment shows its status in colour. A postponed visit stays linked to its new time, so it never looks like a lost patient." },
        { title: "Automatic confirmations and reminders", text: "Patients get a booking confirmation and a reminder the day before or the same morning, by WhatsApp or email." },
        { title: "Walk-ins and the rooms board", text: "Check patients in when they arrive and follow them from the waiting room to the chair." },
      ],
      steps: [
        { title: "Add your dentists", text: "Invite your team and set up your branches and rooms in a few minutes." },
        { title: "Book from the calendar", text: "Click an empty time, pick the patient, and the appointment is confirmed." },
        { title: "Let reminders follow up", text: "Confirmations and reminders go out on their own, and you see who received them." },
      ],
      faq: [
        { q: "Can each dentist see only their own schedule?", a: "Yes. Roles decide what each person sees and can do, and the calendar can be filtered to one dentist." },
        { q: "What happens when a patient asks to move their appointment?", a: "Drag it to the new time or use Postpone. The old appointment is kept as postponed and linked to the new one, and the patient is told." },
        { q: "Does it work for several branches?", a: "Yes. Each appointment belongs to a branch, and staff can be limited to their own branch." },
        { q: "Is the calendar available in Arabic?", a: "Yes. The whole calendar works in Arabic, English and French, right to left in Arabic." },
      ],
    },
    "/features/dental-chart": {
      metaTitle: "Dental charting software: an online dental chart",
      metaDescription:
        "Record missing teeth, planned and completed work tooth by tooth on an online dental chart, with the treatment history, X-rays and documents in the patient file. Free 14-day trial.",
      eyebrow: "Dental chart",
      h1: "An online dental chart for planned and completed work, tooth by tooth",
      intro:
        "Mark missing teeth, plan work and record what was done, tooth by tooth. The chart becomes the treatment plan, the quote and the patient's history, without typing anything twice.",
      points: [
        { title: "Tooth by tooth", text: "Click a tooth to record a missing tooth, planned work or completed work. An extraction marks the tooth missing; an implant or a bridge restores it." },
        { title: "The plan is the quote", text: "Planned work on the chart is priced on the quote, so the treatment plan and the estimate can never disagree." },
        { title: "Signed when completed", text: "Marking work done asks for the dentist's own password and is logged with who, when and which tooth." },
        { title: "Team and lab on every treatment", text: "See which dentists helped, which outside specialist was involved and where the lab case stands." },
        { title: "Files in the patient record", text: "X-rays, scans, photos and reports stay in the patient file, opened only by staff whose role allows it." },
        { title: "Your own list of treatments", text: "Rename, add or hide treatments to match how your clinic works; past work keeps the name it was recorded under." },
      ],
      steps: [
        { title: "Open the patient", text: "Find the patient and open their chart, history and files in one place." },
        { title: "Chart and plan", text: "Mark findings and planned work on each tooth." },
        { title: "Record the work, then bill it", text: "Complete the treatment and it is ready to invoice at the quoted price." },
      ],
      faq: [
        { q: "Can I see the teeth in 3D?", a: "Yes. The chart includes a 3D tooth view, and falls back to a flat chart on computers that cannot show 3D." },
        { q: "Can a completed treatment be undone?", a: "Yes. Back to planned reverses it, also signed and logged; it never changes a price or an invoice." },
        { q: "Who can see clinical records?", a: "Only staff whose role includes clinical records. Patients only ever see their own." },
      ],
    },
    "/features/billing": {
      metaTitle: "Dental billing software: quotes, invoices and payments",
      metaDescription:
        "Price treatment plans, give patients a clear quote, issue numbered invoices and record payments in cash, by card, bank transfer or cheque, deposits and refunds. Free 14-day trial.",
      eyebrow: "Quotes, invoices & payments",
      h1: "Quotes, numbered invoices and receipts for dental clinics",
      intro:
        "From the treatment plan to the receipt, every amount comes from one place. Price the plan, give the patient a quote, invoice the work as it is done and take payments, deposits included.",
      points: [
        { title: "Quotes from the treatment plan", text: "Each planned treatment gets its price on the quote. Give it to the patient, print it and record the day they agreed." },
        { title: "Numbered invoices and receipts", text: "Invoices, receipts, refunds and expenses are numbered automatically, per year, with no gaps and no duplicates." },
        { title: "Deposits and instalments", text: "Take money in cash, by card, bank transfer or cheque, before treatment if you like. Pay several invoices with one payment or split one invoice over many visits. Anything not used stays prepaid." },
        { title: "Discounts and VAT", text: "Add a discount with its reason and a VAT rate when you need one; totals are always worked out the same way." },
        { title: "Corrections that leave a trail", text: "Replace or cancel an invoice instead of editing it. Refunds and cancellations are recorded with who did them and why." },
        { title: "Who owes what", text: "See unpaid invoices, how long they have been overdue and who is holding prepaid money, across the whole clinic." },
      ],
      steps: [
        { title: "Price the plan", text: "Set the price of each planned treatment and give the patient the quote." },
        { title: "Invoice the work", text: "Turn completed work into a numbered invoice in a few clicks." },
        { title: "Receive payment", text: "Record the payment; it settles the oldest invoices first and keeps the rest prepaid." },
      ],
      faq: [
        { q: "Can a patient pay before the treatment?", a: "Yes. The payment is kept as prepaid and used automatically when the invoice is issued." },
        { q: "What if an invoice is wrong?", a: "Replace it: the old one is cancelled with its reason, a new number is issued, and money already paid moves to the new invoice." },
        { q: "Which currency does it use?", a: "Each clinic sets its own currency, and every amount is shown in it." },
        { q: "Can I track the clinic's expenses too?", a: "Yes. Supplier bills, repeating costs such as rent, and their payments are recorded on the Expenses page." },
      ],
    },
    "/features/whatsapp-reminders": {
      metaTitle: "WhatsApp appointment reminders for dental clinics",
      metaDescription:
        "Send dental appointment reminders, booking confirmations, unpaid-invoice reminders and check-up recalls on WhatsApp, from your clinic's own number, in Arabic and English. Free 14-day trial.",
      eyebrow: "WhatsApp & email reminders",
      h1: "WhatsApp appointment reminders from your clinic's own number",
      intro:
        "Patients read WhatsApp. Basmaflow sends confirmations and reminders from your clinic's own WhatsApp Business number, in the patient's language, and shows you what was delivered and read.",
      points: [
        { title: "Your clinic's own number", text: "Connect your WhatsApp Business number through Meta's official platform. Messages come from your clinic, not from a shared sender." },
        { title: "The reminders clinics need", text: "Booking confirmations, a reminder the day before or the same morning, unpaid-invoice reminders, check-up recalls and each dentist's day." },
        { title: "Arabic and English wording", text: "Write your own wording or start from ours, with a live preview, then submit it to WhatsApp for approval in one click." },
        { title: "Custom reminders, described in words", text: "Describe a reminder in plain words, such as \"three months after every implant\", and the assistant builds it for you to check." },
        { title: "Delivered, read or failed", text: "Every message is logged with its status; a failed one can be sent again or the number corrected." },
        { title: "Email too", text: "Each reminder can go by WhatsApp, by email or both, and patients can turn either off." },
      ],
      steps: [
        { title: "Connect your number", text: "A guided form takes the three values Meta gives you." },
        { title: "Choose your reminders", text: "Switch on the ones you want and set when they go out." },
        { title: "Watch them go out", text: "Follow every message in the log: sent, delivered, read." },
      ],
      faq: [
        { q: "Do I need the WhatsApp Business Platform?", a: "Yes. Basmaflow uses Meta's official WhatsApp Business Platform with your own number, and the setup guide walks you through it." },
        { q: "Does WhatsApp charge for messages?", a: "Meta may charge for business messages, according to its prices for your country, billed by Meta to your account." },
        { q: "Can patients stop receiving messages?", a: "Yes. Each patient file has a WhatsApp switch and an email switch." },
        { q: "Which languages are supported?", a: "Reminders are written in Arabic and English; patients receive the one that matches their file." },
      ],
    },
    "/features/lab-cases": {
      metaTitle: "Dental lab case tracking software",
      metaDescription:
        "Track every dental lab case from order to fitting: due dates, scans and photos, remakes, and sending the case to the lab by email or WhatsApp. Free 14-day trial.",
      eyebrow: "Lab cases",
      h1: "Dental lab case tracking, from order to fitting",
      intro:
        "Know where each crown, bridge or aligner is. Basmaflow follows lab cases step by step, keeps the scans with the case and sends the lab everything it needs.",
      points: [
        { title: "Ordered, at the lab, back, fitted", text: "Each case moves through clear, dated steps, linked to the patient and to the treatment on the chart." },
        { title: "Due dates from each lab's turnaround", text: "Set each lab's usual turnaround once; new cases get their due date automatically." },
        { title: "Scans, photos and files", text: "Attach STL scans, photos, PDFs and zip files of up to 50 MB, kept privately with the case." },
        { title: "Send to the lab in one step", text: "Send the case by email or WhatsApp with its details and links to its files, naming the patient by initials only." },
        { title: "Remakes tracked", text: "Mark a remake with its reason and link it to the original case." },
        { title: "Lab costs where they belong", text: "What labs charge is recorded with your expenses and hidden from staff without the pricing permission." },
      ],
      steps: [
        { title: "Create the case from the chart", text: "Start a lab case from the treatment it belongs to." },
        { title: "Send it to the lab", text: "By email or WhatsApp, with the files attached as secure links." },
        { title: "Follow it to the fitting", text: "Mark it back from the lab and fitted; every step is dated." },
      ],
      faq: [
        { q: "Does the lab need an account?", a: "No. The lab receives an email or a WhatsApp message with the case details and secure links to the files." },
        { q: "Is the patient's name sent to the lab?", a: "No. The message names the patient by initials and case number only." },
        { q: "Which files can I attach?", a: "STL, PLY, OBJ, 3MF and DICOM scans, photos, PDFs and zip files, up to 50 MB each." },
      ],
    },
    "/features/rooms": {
      metaTitle: "Patient flow and rooms board for dental clinics",
      metaDescription:
        "See who is waiting, who is in which room with which dentist and assistant, and how long each visit takes, on a live rooms board for your dental clinic. Free 14-day trial.",
      eyebrow: "Rooms & patient flow",
      h1: "A live rooms board: who is waiting, and who is in which chair",
      intro:
        "The rooms board follows each patient from check-in to the end of the visit: waiting room, treatment room, X-ray, back to the chair. The whole team sees the same live picture.",
      points: [
        { title: "Check in on arrival", text: "Check in today's appointments in one click, or add a walk-in patient." },
        { title: "A column for each room", text: "Waiting, Room 1, X-ray, Room 2: move a patient to the next room with their dentist and assistant." },
        { title: "Timers that warn you", text: "A card turns amber when someone has waited more than 15 minutes or been in a room more than 30." },
        { title: "No room taken twice", text: "Moving a patient into a busy room tells you who is already in it." },
        { title: "Every visit's timeline", text: "Each move is recorded, so you can see how long every step took." },
        { title: "Today's figures", text: "Waiting, in rooms and done, with the average wait and the average visit for the day." },
      ],
      steps: [
        { title: "Set up your rooms", text: "Add your treatment rooms, X-ray and consultation rooms for each branch." },
        { title: "Check patients in", text: "From today's appointments, or as walk-ins." },
        { title: "Move them room to room", text: "Drag a card to the next room; finish the visit when they leave." },
      ],
      faq: [
        { q: "Does the board update by itself?", a: "Yes. It refreshes every 15 seconds on every screen." },
        { q: "Can each branch have its own rooms?", a: "Yes. Each branch has its own rooms and its own board." },
        { q: "What happens when the visit ends?", a: "Finishing the visit completes the appointment, so the day's figures stay right." },
      ],
    },
    "/features/branches-and-roles": {
      metaTitle: "Multi-branch dental clinic software with staff roles",
      metaDescription:
        "Run several dental clinic branches from one account, with roles and permissions for dentists, assistants and the front desk, and a log of every sensitive action. Free 14-day trial.",
      eyebrow: "Branches, roles & security",
      h1: "Several branches and staff roles in one clinic account",
      intro:
        "Add branches, invite your team and decide exactly what each role can see and do. Sensitive actions ask for a password and are written to an audit log.",
      points: [
        { title: "Several branches", text: "Each branch has its address, opening hours and rooms; one of them is the default." },
        { title: "Roles you can shape", text: "Admin, dentist, secretary and assistant come ready; adjust their permissions or create roles of your own." },
        { title: "Staff limited to their branch", text: "A receptionist can be limited to one branch and see only its appointments and patients." },
        { title: "Prices only for those allowed", text: "Costs and prices stay hidden from roles without the pricing permission." },
        { title: "Signed sensitive actions", text: "Deleting an invoice or cancelling one that has money on it needs an admin's password, and every such action is logged." },
        { title: "Each clinic's data kept apart", text: "Your clinic's data is separated from every other clinic's in the database itself, and every connection is encrypted." },
      ],
      steps: [
        { title: "Add your branches", text: "Name them, set their hours and choose the default." },
        { title: "Invite your team", text: "Each person gets an email to choose their password." },
        { title: "Fine-tune each role", text: "Choose, permission by permission, what each role can see and do." },
      ],
      faq: [
        { q: "Can a dentist work without seeing prices?", a: "Yes. Remove the pricing permission from their role and amounts are hidden from them." },
        { q: "What does the audit log record?", a: "Who did what and when: refunds, cancellations, deletions, completed treatments and changes to roles." },
        { q: "Can staff sign in from anywhere?", a: "Yes. Basmaflow runs in the browser on computers, tablets and phones, and each person sees what their role allows." },
      ],
    },
    "/dental-software-lebanon": {
      metaTitle: "Dental clinic software in Lebanon",
      metaDescription:
        "Basmaflow is dental clinic software built in Lebanon: appointments, dental charts, billing in your currency and WhatsApp reminders, in Arabic, English and French. Free 14-day trial.",
      eyebrow: "Made in Lebanon",
      h1: "Dental clinic software made in Lebanon",
      intro:
        "Basmaflow is made in Lebanon. Reminders go out on WhatsApp, which is where patients read their messages; the front desk works in Arabic, English or French; and quotes and invoices are in the currency you price in.",
      points: [
        { title: "Arabic, English and French", text: "Every screen in all three languages, with proper right-to-left Arabic; each team member picks their own." },
        { title: "Reminders on WhatsApp", text: "Confirmations and reminders go out from your clinic's WhatsApp number, and Lebanese numbers such as 03 123 456 are understood as they are written." },
        { title: "Billing in your currency", text: "Price and invoice in your clinic's currency, with the deposits, instalments and prepaid money Lebanese practices rely on." },
        { title: "Pay your subscription locally", text: "Pay by bank transfer, Whish, OMT or cash; online card payment is coming." },
        { title: "Hosted in the EU", text: "Your data is stored in the European Union, a short distance from Lebanon, and every connection is encrypted." },
        { title: "Support in your language", text: "Our team helps you get set up and answers in Arabic, English or French." },
      ],
      steps: [
        { title: "Start the free trial", text: "Sign up your clinic in two minutes, with no card." },
        { title: "Add your team and treatments", text: "Invite your dentists and staff and adjust the list of treatments." },
        { title: "Connect WhatsApp", text: "Link your clinic's number and switch on the reminders you want." },
      ],
      faq: [
        { q: "Does it work with Lebanese phone numbers?", a: "Yes. Numbers like 03 123 456 or +961 3 123 456 are recognised and sent to WhatsApp correctly." },
        { q: "Can I invoice in US dollars?", a: "Yes. Each clinic sets its own currency." },
        { q: "How do I pay for Basmaflow in Lebanon?", a: "By bank transfer, Whish, OMT or cash. Your clinic's Settings show its plan and how to renew." },
        { q: "Is there a free trial?", a: "Yes. Every new clinic gets 14 days free, with every feature and no card." },
      ],
    },
    "/compare/excel": {
      metaTitle: "Dental clinic software vs Excel and paper",
      metaDescription:
        "Still running your dental clinic on paper, Excel or a notebook? See what changes with dental clinic software: no double bookings, automatic reminders, numbered invoices and a full history.",
      eyebrow: "Basmaflow vs Excel & paper",
      h1: "Moving your dental clinic from paper or Excel",
      intro:
        "Notebooks and spreadsheets work until the clinic gets busy. Then appointments clash, reminders are forgotten and nobody knows who paid what. Here is the difference, side by side.",
      table: {
        head: ["", "Paper or Excel", "Basmaflow"],
        rows: [
          ["Appointments", "Clashes found when the patient arrives", "One dentist, one time: clashes refused when booking"],
          ["Reminders", "Phone calls, when someone remembers", "WhatsApp and email reminders sent on their own"],
          ["Treatment history", "Scattered across files and notebooks", "Tooth by tooth on the patient's chart"],
          ["Quotes and invoices", "Typed by hand; numbers repeated or skipped", "Numbered automatically; every amount from one place"],
          ["Who owes what", "Added up at the end of the month", "Unpaid and overdue, live, for the whole clinic"],
          ["Several people at once", "One file open at a time, copies everywhere", "The whole team at once, each with their own access"],
          ["Who changed what", "Nobody knows", "Sensitive actions logged with the name and the time"],
          ["Away from the clinic", "Only on the clinic computer", "From any browser, on a computer, tablet or phone"],
        ],
      },
      points: [
        { title: "No installation", text: "Basmaflow runs in the browser; there is nothing to install or back up on the clinic computer." },
        { title: "Your team learns it quickly", text: "One screen per job: the calendar books, the chart plans, billing invoices, payments receive money." },
        { title: "Printing still works", text: "Quotes, invoices and receipts print cleanly for patients who want paper." },
      ],
      steps: [
        { title: "Start the free trial", text: "14 days with every feature, no card." },
        { title: "Add patients as they come", text: "Most clinics add today's patients first and the rest as they visit." },
        { title: "Switch on reminders", text: "From the first week, patients get confirmations and reminders on WhatsApp." },
      ],
      faq: [
        { q: "Is it hard to move from Excel?", a: "No. You can start the same day: add patients as they come in, and the calendar and billing take over from there." },
        { q: "Can I still print?", a: "Yes. Quotes, invoices and receipts print with your clinic's details." },
        { q: "What does it cost?", a: "Every clinic starts with a 14-day free trial. Plans are shown on basmaflow.com and in your clinic's Settings." },
      ],
    },
  },
};
