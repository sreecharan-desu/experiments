export type AnalyticsPage = {
  title: string;
  meta: string;
  eyebrow: string;
  h1: string;
  dek: string;
  aboutHref: string;
  aboutLabel: string;
  rows: { label: string; trend: string; value: string; caption: string }[];
  disclaimer: string;
  howTitle: string;
  howDek: string;
  how: { n: string; title: string; body: string }[];
  reviewTitle: string;
  reviewDek: string;
  review: { title: string; body: string }[];
  honestTitle: string;
  honestDek: string;
  honest: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
};

export const appointmentAnalytics: AnalyticsPage = {
  title: "AI Appointment Agent Analytics",
  meta: "How EigenH AI measures the AI Appointment Agent: calls answered, visits booked, reschedules, after-hours capture, missed-call recovery, and staff handoffs.",
  eyebrow: "Appointment Agent Analytics",
  h1: "How the Appointment Agent is measured",
  dek: "Every answered call becomes an operational record — intent, action, outcome, and next step — so the practice can see what was booked, moved, recovered, and handed to staff.",
  aboutHref: "/agents/appointment-agent",
  aboutLabel: "About the Appointment Agent",
  rows: [
    { label: "Calls answered", trend: "trending up · +9% vs July", value: "1,284", caption: "Every call, by time of day and reason." },
    { label: "Visits booked", trend: "trending up · +7% vs July", value: "306", caption: "Requests that entered the schedule." },
    { label: "Reschedules handled", trend: "trending up · +4% vs July", value: "118", caption: "Changes made within office rules." },
    { label: "Cancellations backfilled", trend: "trending up · +5% vs July", value: "41", caption: "Freed slots offered and refilled." },
    { label: "After-hours requests captured", trend: "trending up · +15% vs July", value: "168", caption: "Demand that used to go to voicemail." },
    { label: "Missed calls recovered", trend: "trending up · +6% vs July", value: "74", caption: "Returned and worked to a status." },
    { label: "Requests outside office rules", trend: "steady by design · Routed to staff", value: "23", caption: "Held for a person, never guessed." },
    { label: "Handoffs to staff", trend: "steady by design · By design", value: "141", caption: "Routed to a person, with context." },
  ],
  disclaimer:
    "Illustrative sample values, not live practice data. EigenH AI reports operational records for your practice — it does not promise these numbers, and revenue impact stays yours to model.",
  howTitle: "How a call becomes a record",
  howDek: "Thirty answered calls may produce scheduled visits, reschedules, questions for staff, or no completed action. The board above separates those outcomes because every conversation is recorded in four parts.",
  how: [
    { n: "01", title: "Intent", body: "Why the patient called: a new appointment, a change, a cancellation, or something only the office can answer." },
    { n: "02", title: "Action", body: "What the agent did within the approved scheduling rules — a completed appointment or change, or information captured for staff." },
    { n: "03", title: "Outcome", body: "Scheduled, moved, cancelled, backfilled, or needs review. Clear labels keep activity from being confused with progress." },
    { n: "04", title: "Next step", body: "If the request is not complete, the team knows which patient needs attention and why." },
  ],
  reviewTitle: "What the practice can review",
  reviewDek: "The exact fields depend on the approved workflow and product configuration — these are the views the appointment record is built around.",
  review: [
    { title: "Call volume and timing", body: "Answered calls by hour, day, and reason for calling." },
    { title: "Scheduling outcomes", body: "Requests that became visits, and the ones that stopped short." },
    { title: "Cancellations and backfill", body: "Freed slots, and whether they were offered and refilled." },
    { title: "After-hours demand", body: "Requests that arrived while the office was closed." },
    { title: "Missed-call recovery", body: "Missed calls returned and worked to a status." },
    { title: "Open requests", body: "Calls that still need a person, with the reason attached." },
  ],
  honestTitle: "These numbers stay honest",
  honestDek: "The board reports operational records of calls and schedule changes — not demand forecasts, and never revenue claims. Website analytics carry no patient information.",
  honest: [
    { title: "No revenue promises", body: "Outcome records, never recovered-revenue estimates presented as fact." },
    { title: "No PII in marketing analytics", body: "No patient data, health details, phone numbers, insurance IDs, or free text — ever." },
    { title: "Handoffs are not failures", body: "Routing a complex request to staff is designed behaviour, so it is reported steady — never as a number to push down." },
    { title: "Configuration decides the fields", body: "Available views, search, and scope depend on the approved workflow and permissions." },
  ],
  faqs: [
    { q: "Are these the numbers my practice would see?", a: "The board shows illustrative sample values. Your dashboard reports your own operational records — calls, appointments, changes, and handoffs — for the workflow your office approves." },
    { q: "Does it calculate recovered revenue?", a: "No. It reports call and appointment outcomes. A practice may apply its own financial assumptions, but EigenH AI does not present unsupported estimates as realized revenue." },
    { q: "Can staff review an individual call?", a: "Available review and search fields depend on the product configuration and user permissions. We confirm the approved view during implementation." },
  ],
};

export const followUpAnalytics: AnalyticsPage = {
  title: "AI Follow-up Agent Analytics",
  meta: "How EigenH AI measures the AI Follow-up Agent: recall outreach reached, responses recorded, visits booked and completed, opt-outs, and staff handoffs.",
  eyebrow: "Follow-up Agent Analytics",
  h1: "How the Follow-up Agent is measured",
  dek: "Every patient in an approved outreach list is worked to a recorded status — reached, responded, booked, completed, opted out, or with staff — so recall never disappears into a call log.",
  aboutHref: "/agents/follow-up-agent",
  aboutLabel: "About the Follow-up Agent",
  rows: [
    { label: "Patients due for recall reached", trend: "trending up · +8% vs July", value: "212", caption: "Approved outreach that connected." },
    { label: "Responses recorded", trend: "trending up · +6% vs July", value: "154", caption: "Scheduled, declined, callback, or no response." },
    { label: "Recall visits booked", trend: "trending up · +10% vs July", value: "118", caption: "Outreach that entered the schedule." },
    { label: "Recall visits completed", trend: "trending up · +12% vs July", value: "92", caption: "Outreach that ended in a visit." },
    { label: "Opt-outs respected", trend: "steady by design · By request", value: "9", caption: "Recorded and excluded from the workflow." },
    { label: "Handoffs to staff", trend: "steady by design · By design", value: "26", caption: "Questions that needed judgment." },
  ],
  disclaimer:
    "Illustrative sample values, not live practice data. EigenH AI reports operational records for your practice — it does not promise these numbers, and revenue impact stays yours to model.",
  howTitle: "How a follow-up queue is measured",
  howDek: "A recall list is only useful if every name on it ends somewhere. The board above works because each patient in the workflow moves through four recorded stages.",
  how: [
    { n: "01", title: "The approved list", body: "Which patients entered the workflow, from the source the practice confirmed." },
    { n: "02", title: "Attempts within policy", body: "Each contact attempt — timing, channel, and count — recorded against the approved contact policy." },
    { n: "03", title: "A status per patient", body: "Scheduled, declined, callback requested, opted out, or no response. Nobody sits in an untracked middle." },
    { n: "04", title: "Exceptions with staff", body: "Questions about care, benefits, or balances become staff tasks, and the record shows where each one stands." },
  ],
  reviewTitle: "What the practice can review",
  reviewDek: "The exact fields depend on the approved workflow and product configuration — these are the views the follow-up record is built around.",
  review: [
    { title: "List progress", body: "How much of each approved list has been worked, and what remains." },
    { title: "Response breakdown", body: "Scheduled, declined, callbacks, and no-response — separated, not summed." },
    { title: "Booked and completed visits", body: "Outreach that entered the schedule, and outreach that ended in care." },
    { title: "Attempt history", body: "Every attempt within the contact policy, patient by patient." },
    { title: "Opt-outs and stops", body: "Who asked not to be contacted, recorded and honoured." },
    { title: "Open staff tasks", body: "Exceptions handed to the team, with the reason attached." },
  ],
  honestTitle: "These numbers stay honest",
  honestDek: "Reached is not booked, and booked is not completed — the board never conflates them. Attempt limits and opt-outs are part of the record, and website analytics carry no patient information.",
  honest: [
    { title: "No revenue promises", body: "Outcome records, never recovered-revenue estimates presented as fact." },
    { title: "No PII in marketing analytics", body: "No patient data, health details, phone numbers, insurance IDs, or free text — ever." },
    { title: "Stages stay separate", body: "Reached, responded, booked, and completed are four different numbers, reported as four." },
    { title: "Opt-outs count as outcomes", body: "A patient who declines is a completed record, not a failure to hide." },
  ],
  faqs: [
    { q: "Are these the numbers my practice would see?", a: "The board shows illustrative sample values. Your dashboard reports your own outreach records — attempts, responses, scheduled visits, and handoffs — for the lists your office approves." },
    { q: "Does it measure how many patients came back?", a: "It records recall visits booked and completed from the approved workflow. What that is worth financially stays yours to model — EigenH AI does not present revenue estimates as results." },
    { q: "Can we see why outreach stopped for a patient?", a: "Yes — every stop has a recorded reason: completed, declined, opted out, attempt limit reached, or handed to staff. Available fields depend on configuration and permissions." },
  ],
};

export const insuranceAnalytics: AnalyticsPage = {
  title: "AI Insurance Agent Analytics",
  meta: "How EigenH AI measures the AI Insurance Agent: visits reviewed early, eligibility checked, details collected, and exceptions sent to staff.",
  eyebrow: "Insurance Agent Analytics",
  h1: "How the Insurance Agent is measured",
  dek: "Verification preparation is measured by what is ready before the visit — checks completed, details collected, and exceptions with staff — never by hiding uncertainty behind a green check.",
  aboutHref: "/agents/insurance-agent",
  aboutLabel: "About the Insurance Agent",
  rows: [
    { label: "Visits reviewed early", trend: "trending up · +11% vs July", value: "342", caption: "Reviewed before the appointment date." },
    { label: "Eligibility checks completed", trend: "trending up · +8% vs July", value: "259", caption: "Through approved connections, with source." },
    { label: "Missing details collected", trend: "trending up · +9% vs July", value: "87", caption: "Requested from patients and recorded." },
    { label: "Cleared before the visit", trend: "trending up · +12% vs July", value: "236", caption: "A completed status ahead of check-in." },
    { label: "Exceptions sent to staff", trend: "steady by design · By design", value: "48", caption: "Grouped by reason, never hidden." },
    { label: "Awaiting a practice decision", trend: "steady by design · Worked daily", value: "19", caption: "Still open, visible to the team." },
  ],
  disclaimer:
    "Illustrative sample values, not live practice data. EigenH AI reports operational records for your practice — it does not promise these numbers, and eligibility information never guarantees coverage or payment.",
  howTitle: "How verification work becomes a record",
  howDek: "The measure of insurance preparation is what the front desk finds on the morning of the visit. Every upcoming appointment in the workflow carries a recorded state.",
  how: [
    { n: "01", title: "Entered the workflow", body: "Which upcoming visits need insurance preparation, based on rules the practice approves." },
    { n: "02", title: "Checks and requests", body: "Eligibility checks run through approved connections; missing details requested from patients — each with its source recorded." },
    { n: "03", title: "Clear or exception", body: "Every visit ends the preparation window as cleared or as an exception with a reason. Unclear never rounds up to cleared." },
    { n: "04", title: "Staff take the exceptions", body: "Interpretation, estimates, and payer follow-up that needs judgment go to people — and the record shows where each item stands." },
  ],
  reviewTitle: "What the practice can review",
  reviewDek: "The exact fields depend on the approved workflow and the connections available to the deployment — these are the views the verification record is built around.",
  review: [
    { title: "Preparation lead time", body: "How far ahead of the visit each review happened." },
    { title: "Checks by source", body: "Which eligibility checks completed, through which approved connection." },
    { title: "Outstanding patient details", body: "What each visit still needs from the patient." },
    { title: "Exceptions by reason", body: "Grouped so staff can work them in batches." },
    { title: "Handoff status", body: "What went to staff, and where it stands." },
    { title: "An auditable trail", body: "Every status change, reviewable after the fact." },
  ],
  honestTitle: "These numbers stay honest",
  honestDek: "Eligibility information is not a guarantee of payment, and a high cleared count is not a promise about any patient's bill. Uncertainty is reported as an exception — never absorbed to make the board look better.",
  honest: [
    { title: "No hidden uncertainty", body: "An unclear result counts as an exception, never rounded up to cleared." },
    { title: "Interpretation stays human", body: "What coverage means for a bill is a staff decision, and the record reflects who made it." },
    { title: "Connections stay labelled", body: "Checks are only counted through connections labelled for that deployment — available, pilot, planned, or custom." },
    { title: "No PII in marketing analytics", body: "No patient data, health details, phone numbers, insurance IDs, or free text — ever." },
  ],
  faqs: [
    { q: "Are these the numbers my practice would see?", a: "The board shows illustrative sample values. Your dashboard reports your own verification records — reviews, checks, exceptions, and handoffs — for the connections available to your deployment." },
    { q: "Does a high cleared count guarantee payment?", a: "No. Eligibility and benefit information can change and does not guarantee coverage or reimbursement. Cleared means the preparation work completed — interpretation and estimates stay with the practice." },
    { q: "Why are exceptions reported as steady rather than shrinking?", a: "Sending uncertain coverage to staff is the design, not a defect. The useful measure is that exceptions arrive early and grouped by reason — not that the number goes down." },
  ],
};
