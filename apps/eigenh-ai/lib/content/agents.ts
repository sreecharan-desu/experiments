export type AgentPage = {
  slug: string;
  title: string;
  meta: string;
  eyebrow: string;
  h1: string;
  dek: string;
  planned?: boolean;
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
  workflowTitle: string;
  workflowAria: string;
  workflowSteps: string[];
  howTitle: string;
  howDek: string;
  how: { n: string; title: string; body: string }[];
  handlesTitle: string;
  handlesDek: string;
  handles: { title: string; body: string }[];
  controlTitle: string;
  controlDek: string;
  controlNote: string;
  control: { title: string; body: string }[];
  measureTitle: string;
  measureDek: string;
  measure: { title: string; body: string }[];
  measureNote: string;
  faqs: { q: string; a: string }[];
};

export const appointmentPage: AgentPage = {
  slug: "appointment-agent",
  title: "AI Appointment Agent",
  meta: "EigenH AI helps healthcare practices answer patient calls and handle appointment requests within office-approved scheduling and escalation rules.",
  eyebrow: "AI Appointment Agent",
  h1: "Turn more patient calls into scheduled visits",
  dek: "Answer appointment calls at any hour and move each request forward using the providers, operatories, visit types, hours, and handoff rules your office approves.",
  primary: { href: "/book-demo", label: "Book a demo" },
  secondary: { href: "/agents/appointment-agent/analytics", label: "See how it's measured" },
  workflowTitle: "Appointment agent workflow",
  workflowAria:
    "Appointment agent workflow: an incoming call is answered at any hour. If the patient is on file, their preferences are recalled from memory. The agent greets the patient, understands the request, checks office-approved providers and rules, and offers available times. Requests that fit the rules are booked; anything that needs a person goes to the front desk with context. Either way the outcome is confirmed, noted, and written back to memory.",
  workflowSteps: [
    "Incoming call — any hour",
    "Patient on file? new patient / on file",
    "Recall preferences",
    "Greet the patient",
    "Understand the request",
    "Check providers & rules — office-approved",
    "Offer available times",
    "Fits the rules? yes / needs a person",
    "Book the visit",
    "Front desk takes over — with context",
    "Confirmed & noted",
  ],
  howTitle: "How it works in your office",
  howDek:
    "The workflow in the diagram above is the workflow your practice gets — every step follows rules your team approves, and every call ends with a recorded outcome.",
  how: [
    { n: "01", title: "Your team sets the rules", body: "The practice defines which requests the agent can complete, which times it may offer, and when staff must take over." },
    { n: "02", title: "The agent answers the patient", body: "It greets the caller, understands the request, and lets patients correct themselves or change direction mid-conversation." },
    { n: "03", title: "The schedule is checked", body: "The agent works from the scheduling source and connection approved for the deployment, confirmed and labelled during evaluation." },
    { n: "04", title: "Staff receive the outcome", body: "The team sees whether a visit was scheduled, moved, cancelled, or sent for review — with the context needed to continue." },
  ],
  handlesTitle: "What the Appointment Agent handles",
  handlesDek: "Complex scheduling is exactly that — complex. The agent manages the moving parts so a call never stalls on them.",
  handles: [
    { title: "New and existing patients", body: "Appointment requests answered at any hour, including after-hours and overflow calls." },
    { title: "Reschedules and cancellations", body: "Changes handled within the timing rules the office approves." },
    { title: "Office rules built in", body: "Hours, providers, operatories, and visit types shape every time the agent offers." },
    { title: "Approved answers", body: "Common administrative questions answered the way the office wants them answered." },
    { title: "Confirmed outcomes", body: "Every request ends with a confirmation and a recorded next step." },
    { title: "Handoffs with context", body: "Urgent, complex, or out-of-policy calls go to staff with the full picture." },
  ],
  controlTitle: "Keep staff in control",
  controlDek:
    "The Appointment Agent does not diagnose, recommend treatment, or make clinical decisions. It follows administrative rules your office approves — and everything else goes to a person.",
  controlNote: "Your team refines the scheduling rules as the office learns which requests the agent should complete and which ones need a person.",
  control: [
    { title: "Pain and urgent requests", body: "Never triaged by the agent. Routed straight to the practice's chosen escalation path with the caller's context." },
    { title: "Unusual insurance questions", body: "Questions outside the approved answers are handed to staff instead of guessed at." },
    { title: "Anything outside the workflow", body: "A request that doesn't fit the office-approved rules stops with a person, not a workaround." },
    { title: "Staff have the final say", body: "Your team can take over any conversation — the agent hands off with the full picture." },
  ],
  measureTitle: "Measure what happens after the phone rings",
  measureDek: "Owners and office managers can review every call's paper trail without assembling reports by hand.",
  measure: [
    { title: "Calls answered", body: "Every answered call, broken down by time of day and reason." },
    { title: "Requests completed", body: "Appointment requests completed by the agent or handed to staff." },
    { title: "Reschedules and cancellations", body: "Changes made within the timing rules the office approves." },
    { title: "After-hours demand", body: "What comes in while the office is closed — and at peak hours." },
    { title: "Incomplete requests", body: "Requests that could not be completed, with the reason recorded." },
    { title: "Handoffs to staff", body: "Which conversations went to a person, and why." },
  ],
  measureNote:
    "These are operational records, not promised revenue results. They give the practice a consistent way to see where patient opportunities move forward and where the workflow still needs work.",
  faqs: [
    { q: "Does it work when the office is closed?", a: "The agent is designed to answer after-hours and overflow calls. The actions it can complete depend on the schedule connection and rules approved for the practice." },
    { q: "Can it handle every type of appointment?", a: "The practice chooses the visit types and scheduling conditions the agent may handle. Requests outside those conditions go to staff with the reason and patient context." },
    { q: "What happens when a patient needs urgent help?", a: "The practice defines the escalation message and destination. The agent does not provide emergency or clinical triage." },
  ],
};

export const followUpPage: AgentPage = {
  slug: "follow-up-agent",
  title: "AI Follow-up and Recall Agent",
  meta: "EigenH AI helps healthcare practices work missed calls, patient recall, and approved follow-up while keeping outcomes and staff handoffs visible.",
  eyebrow: "AI Follow-up Agent",
  h1: "Bring patients back without building another staff queue",
  dek: "Work missed calls, recall, and approved patient follow-up with a clear status for every attempt and a staff handoff when the conversation needs judgment.",
  primary: { href: "/book-demo", label: "Book a demo" },
  secondary: { href: "/agents/follow-up-agent/analytics", label: "See how it's measured" },
  workflowTitle: "Follow-up agent workflow",
  workflowAria:
    "Follow-up agent workflow: a missed call or due recall starts the flow. Patient context is recalled from memory, outreach happens on channels the office approves, and when a patient responds the visit is rebooked. Patients who still need attention are surfaced to staff.",
  workflowSteps: [
    "Missed call or recall due",
    "Recall patient context",
    "Reach out — approved channels",
    "Patient responds? yes / not yet",
    "Visit rebooked",
    "Staff sees who needs attention",
  ],
  howTitle: "How a follow-up queue runs",
  howDek: "The workflow in the diagram above, in practice: every attempt follows a contact policy your team approves, and every patient ends with a clear status.",
  how: [
    { n: "01", title: "Start with an approved list", body: "The practice defines which patients belong in the workflow and confirms the source of the list." },
    { n: "02", title: "Set the contact policy", body: "Your team approves the timing, number of attempts, channel, and message. Consent requirements stay part of the setup." },
    { n: "03", title: "Work each patient to a status", body: "The agent records whether the patient scheduled, asked for a callback, declined, opted out, or did not respond." },
    { n: "04", title: "Exceptions reach staff", body: "Questions about care, benefits, balances, or complaints move to the practice with the context already captured." },
  ],
  handlesTitle: "What the Follow-up Agent handles",
  handlesDek: "A reminder sent is not the same as a patient reached. The agent works the queue so your team works the exceptions.",
  handles: [
    { title: "Missed-call recovery", body: "Missed calls become a worked outreach queue instead of a sticky note." },
    { title: "Hygiene and preventive recall", body: "Due and overdue recall worked on the practice's schedule." },
    { title: "Unscheduled care follow-up", body: "Approved follow-up for unscheduled or incomplete treatment." },
    { title: "Confirmations and reschedules", body: "Appointment confirmation and rescheduling prompts within office rules." },
    { title: "Responses and callbacks", body: "Patient replies, opt-outs, and callback requests recorded as they land." },
    { title: "Handoffs with context", body: "Questions outside the workflow go to staff with the conversation so far." },
  ],
  controlTitle: "A smaller, clearer staff worklist",
  controlDek:
    "The Follow-up Agent does not give clinical advice, and it does not remove human follow-up — it reserves staff time for the conversations where a person makes the difference.",
  controlNote: "Front-desk teams shouldn't have to read every transcript or replay every call. They see who responded, what changed, and what still needs action.",
  control: [
    { title: "Clinical questions", body: "Recorded and routed by the practice's handoff rule — never answered by the agent." },
    { title: "Declines and opt-outs", body: "Recorded, then outreach stops or changes according to the approved policy and applicable requirements." },
    { title: "Complaints and sensitive issues", body: "Moved to the practice with the context already captured." },
    { title: "The practice sets the policy", body: "Audience, timing, channel, message, attempt limits, and stop conditions are all yours to approve." },
  ],
  measureTitle: "Measure progress without inflated ROI claims",
  measureDek: "A practice can track the workflow itself — and apply its own financial assumptions.",
  measure: [
    { title: "Patients in each workflow", body: "Who was added to each approved outreach queue." },
    { title: "Attempts and responses", body: "Contact attempts made and each patient's response status." },
    { title: "Visits scheduled", body: "Appointments scheduled or rescheduled from follow-up." },
    { title: "Callbacks and open questions", body: "Callback requests and unresolved questions awaiting staff." },
    { title: "Opt-outs and stopped outreach", body: "Where outreach ended, with the stop reason recorded." },
    { title: "Staff time on exceptions", body: "Where human attention actually went." },
  ],
  measureNote: "Revenue impact depends on the practice, the patient mix, and completed care. EigenH AI reports workflow outcomes so the practice can apply its own financial assumptions.",
  faqs: [
    { q: "Can we choose which patients receive follow-up?", a: "Yes. The practice controls the source list, eligibility rules, timing, and stop conditions for each workflow." },
    { q: "What happens if a patient asks a clinical question?", a: "The agent records the question and follows the practice's handoff rule. It does not give clinical advice." },
    { q: "Does the agent keep contacting someone who says no?", a: "No. The workflow records declines and opt-outs, then stops or changes outreach according to the practice's approved policy and applicable requirements." },
  ],
};

export const insurancePage: AgentPage = {
  slug: "insurance-agent",
  title: "AI Insurance Agent",
  meta: "EigenH AI's insurance agent handles eligibility preparation, coverage follow-up, and staff review before patient visits.",
  eyebrow: "AI Insurance Agent",
  h1: "Prepare coverage questions before they reach the front desk",
  dek: "Collects insurance details, checks eligibility through approved connections, and sends exceptions to staff before the visit.",
  primary: { href: "/contact", label: "Discuss your insurance workflow" },
  secondary: { href: "/agents/insurance-agent/analytics", label: "See how it's measured" },
  workflowTitle: "Insurance agent workflow",
  workflowAria:
    "Insurance agent workflow: a visit on the schedule starts the flow. Coverage details are gathered and assembled into a verification worksheet. Clear coverage becomes a summary ready for the front desk; anything missing or uncertain goes to staff, who complete it with the carrier.",
  workflowSteps: [
    "Visit on the schedule",
    "Gather coverage details",
    "Assemble verification worksheet",
    "Coverage clear? yes / uncertain",
    "Summary ready for the front desk",
    "Staff completes with the carrier",
  ],
  howTitle: "The workflow",
  howDek: "Verification preparation starts from the schedule the practice already keeps — and uncertainty is never hidden behind a green check.",
  how: [
    { n: "01", title: "Start from the upcoming schedule", body: "The agent identifies visits that need insurance preparation based on rules the practice approves." },
    { n: "02", title: "Complete the available checks", body: "It requests missing details from patients and uses the approved connections available in that deployment." },
    { n: "03", title: "Separate clear from exception", body: "Staff see which visits have a completed status and which ones need review, grouped by reason." },
    { n: "04", title: "The decision stays with the practice", body: "Interpretation, estimates, and the payer follow-up that requires judgment stay with staff." },
  ],
  handlesTitle: "What the agent handles",
  handlesDek: "Which checks run in a given deployment depends on the connections available to that practice — every named connection carries its own availability label.",
  handles: [
    { title: "Missing details requested", body: "Patients are asked for the insurance information the visit still needs." },
    { title: "Eligibility checks", body: "Benefit and eligibility information gathered through approved connections." },
    { title: "Status on every visit", body: "Each upcoming visit carries its verification status." },
    { title: "Inconsistencies flagged", body: "Missing, conflicting, or time-sensitive information is identified early." },
    { title: "Exceptions with reasons", body: "Staff receive exceptions with the source and the reason attached." },
    { title: "A reviewable record", body: "The workflow leaves a trail the practice can audit." },
  ],
  controlTitle: "The final decision stays with the practice",
  controlDek: "Eligibility information is not a guarantee of payment. The Insurance Agent prepares verification work — interpretation, patient estimates, and payer follow-up that requires judgment stay with staff.",
  controlNote: "The agent being live does not mean every connection behind it is — scope is confirmed during evaluation.",
  control: [
    { title: "Carrier contact is the staff path", body: "The agent assembles the verification worksheet; reaching the carrier is done by people." },
    { title: "Interpretation and estimates", body: "What coverage means for a patient's bill is a human call." },
    { title: "No hidden uncertainty", body: "An unclear result is shown as an exception — never rounded up to a green check." },
    { title: "Connections stay labelled", body: "Each named connection is labelled available, pilot, planned, or custom, and that label is what governs." },
  ],
  measureTitle: "What the practice sees",
  measureDek: "Earlier visibility, fewer surprises at check-in.",
  measure: [
    { title: "Visits reviewed early", body: "Reviewed before the appointment date, not at the desk." },
    { title: "Information still missing", body: "What the patient still needs to provide." },
    { title: "Checks completed", body: "Eligibility checks completed, with their source." },
    { title: "Exceptions by reason", body: "Grouped so staff can work them in batches." },
    { title: "Handoffs and status", body: "Work handed to staff and where it stands." },
  ],
  measureNote: "These are operational records, not promised results. Eligibility and benefit information can change and does not guarantee coverage or reimbursement.",
  faqs: [
    { q: "Is the Insurance Agent available?", a: "Yes. Which eligibility checks run for your practice depends on the connections available to it, so we confirm scope during evaluation. Tell us which payers and clearinghouses matter most to your office." },
    { q: "Does it guarantee benefits or payment?", a: "No. Eligibility and benefit information can change and does not guarantee coverage or reimbursement. The practice remains responsible for interpretation and patient estimates." },
    { q: "Which insurance connections does it support?", a: "No connection is claimed on this page. Each named connection is labelled available, pilot, planned, or custom, and that label is what governs — the agent being available does not mean every connection behind it is." },
  ],
};

export const reputationPage: AgentPage = {
  slug: "reputation-agent",
  title: "Planned AI Reputation Agent",
  meta: "Explore EigenH AI's planned reputation agent for patient feedback, staff follow-up, and approved review requests after care.",
  eyebrow: "AI Reputation Agent",
  h1: "Ask for feedback while the patient experience is still fresh",
  dek: "A planned agent for collecting patient feedback, routing concerns to the practice, and supporting approved review requests after care.",
  planned: true,
  primary: { href: "/contact", label: "Discuss your feedback workflow" },
  secondary: { href: "/analytics", label: "See how it's measured" },
  workflowTitle: "Reputation agent workflow",
  workflowAria:
    "Reputation agent workflow: after a visit is complete, the patient is asked for feedback. A positive experience becomes a review request; a concern is routed to the practice instead of the public.",
  workflowSteps: [
    "Visit complete",
    "Ask for feedback — How was the visit?",
    "great / a concern",
    "Review request sent",
    "Routed to the practice",
  ],
  howTitle: "The intended workflow",
  howDek: "This page describes the roadmap, not a generally available product. The workflow the practice would approve looks like this.",
  how: [
    { n: "01", title: "Define the eligible visit", body: "The practice would decide which completed visits enter the workflow and when the patient hears from the office." },
    { n: "02", title: "Ask for feedback", body: "The approved message and channel, with a clear next step and no pressure on the patient." },
    { n: "03", title: "Route concerns to a person", body: "A low score, complaint, or callback request would become a staff task with the available context." },
    { n: "04", title: "Track the outcome", body: "The team would see who responded, which concerns need action, and which approved review requests were sent." },
  ],
  handlesTitle: "What the planned agent is intended to handle",
  handlesDek: "Feedback is most useful when the practice can act on it — the design goal is response, not rating.",
  handles: [
    { title: "Approved feedback requests", body: "Sent after eligible visits, on the practice's schedule." },
    { title: "A structured satisfaction signal", body: "A recorded patient response, not a guess about sentiment." },
    { title: "Concerns to staff first", body: "Complaints and callback requests routed to the practice, not the public." },
    { title: "Policy-gated review requests", body: "A public review request only where the practice's policy allows it." },
    { title: "Follow-up status", body: "The state of each post-visit conversation, visible to the team." },
    { title: "Opt-outs respected", body: "Patients who decline are recorded and excluded from the workflow." },
  ],
  controlTitle: "Protect the relationship before chasing a rating",
  controlDek: "The planned agent is not a tool for filtering out criticism or manufacturing positive reviews. Patients choose whether and what to post — the agent would support an approved request and track the workflow.",
  controlNote: "The exact workflow and availability will be confirmed before launch.",
  control: [
    { title: "No review gating", body: "Criticism is routed to staff to act on — never suppressed to protect a score." },
    { title: "Staff hear concerns first", body: "A concern would become a staff task before any review request goes out." },
    { title: "The practice's policy governs", body: "Review policy, patient consent, and platform rules stay the practice's responsibility." },
    { title: "Patients decide", body: "No posting on a patient's behalf, and an opt-out stops the workflow." },
  ],
  measureTitle: "What a practice should be able to measure",
  measureDek: "The intended records, once the agent ships:",
  measure: [
    { title: "Visits in the workflow", body: "Eligible visits added after care." },
    { title: "Requests delivered", body: "Feedback requests delivered and answered." },
    { title: "Concerns raised", body: "Concerns sent to staff for follow-up." },
    { title: "Staff response status", body: "Where each concern stands." },
    { title: "Review requests sent", body: "Approved public review requests, and no others." },
    { title: "Opt-outs", body: "Patients who asked not to be contacted." },
  ],
  measureNote: "Intended reporting for a planned capability — recorded workflow outcomes, not promised ratings or review volumes.",
  faqs: [
    { q: "Is the Reputation Agent available?", a: "It is planned. Contact us if post-visit feedback and review follow-up are a priority for your practice." },
    { q: "Will it post reviews for patients?", a: "No. Patients choose whether and what to post. The planned agent would support an approved request and track the workflow." },
    { q: "Can staff see concerns before a review request?", a: "That is part of the intended design. The exact workflow and availability will be confirmed before launch." },
  ],
};

export const paymentPage: AgentPage = {
  slug: "payment-agent",
  title: "Planned AI Payment Agent",
  meta: "Explore EigenH AI's planned payment agent for balance reminders, patient follow-up, and staff review of questions and disputes.",
  eyebrow: "AI Payment Agent",
  h1: "Move patient balances forward with a clear next step",
  dek: "A planned agent for approved balance reminders, payment follow-up, and staff handoff when a patient has a question or dispute.",
  planned: true,
  primary: { href: "/contact", label: "Discuss your payment workflow" },
  secondary: { href: "/analytics", label: "See how it's measured" },
  workflowTitle: "Payment agent workflow",
  workflowAria:
    "Payment agent workflow: an identified balance triggers an office-approved reminder. Straightforward payments are recorded; questions and disputes are handed to staff.",
  workflowSteps: [
    "Balance identified",
    "Send approved reminder",
    "Question or dispute? no / yes",
    "Payment recorded",
    "Handed to staff",
  ],
  howTitle: "The intended workflow",
  howDek: "Product direction, not a generally available capability — the shape of the workflow the practice would approve:",
  how: [
    { n: "01", title: "Start with an approved balance list", body: "The practice would choose which accounts enter the workflow and confirm the amount and contact details come from the appropriate system." },
    { n: "02", title: "Send a clear reminder", body: "An approved message with the next action — and a route to the practice when something looks wrong." },
    { n: "03", title: "Record the response", body: "Payment intent, a question, a dispute, a callback request, and no response are each a distinct status." },
    { n: "04", title: "Staff get the right exceptions", body: "Sensitive or complex situations would go to the team with the available context." },
  ],
  handlesTitle: "What the planned agent is intended to handle",
  handlesDek: "Persistence for the routine follow-up; people for the judgment calls.",
  handles: [
    { title: "Approved balance reminders", body: "Sent on the practice's schedule, within attempt limits." },
    { title: "An approved payment path", body: "Patients directed to the payment destination the practice chooses." },
    { title: "Responses recorded", body: "Replies and promised next steps captured as statuses." },
    { title: "Outreach that stops", body: "Payment, policy, or an opt-out would end the workflow." },
    { title: "Questions routed to staff", body: "Billing questions, disputes, and hardship requests go to people." },
    { title: "Status per balance", body: "The state of each follow-up, visible to the team." },
  ],
  controlTitle: "Judgment stays with authorized staff",
  controlDek: "The planned agent would not negotiate, make financial judgments, or continue outreach outside the approved policy. Disputes, payment plans, and hardship situations belong with people.",
  controlNote: "Context travels with the handoff: a changed appointment or an insurance exception may explain why a balance needs staff review.",
  control: [
    { title: "Disputes and payment plans", body: "Practice policy and human judgment — routed to authorized staff, never decided by the agent." },
    { title: "Hardship situations", body: "Handled by the team, with the available context carried into the handoff." },
    { title: "Policy-bounded outreach", body: "Message, timing, attempt limits, and stop conditions would all be practice-approved." },
    { title: "No unannounced payment rails", body: "The final payment path and supported connections have not been announced — any named capability will be labelled before launch." },
  ],
  measureTitle: "What a practice should be able to measure",
  measureDek: "The intended records, once the agent ships:",
  measure: [
    { title: "Balances in the workflow", body: "Accounts added to an approved follow-up queue." },
    { title: "Reminders delivered", body: "Reminders sent and their delivery status." },
    { title: "Responses and promises", body: "Patient responses and promised actions." },
    { title: "Questions and disputes", body: "What went to staff, and why." },
    { title: "Outreach stopped", body: "Stopped for payment, policy, or opt-out." },
    { title: "Accounts needing a decision", body: "Balances still waiting on the practice." },
  ],
  measureNote: "Intended reporting for a planned capability — workflow outcomes, not collection results or revenue promises.",
  faqs: [
    { q: "Is the Payment Agent available?", a: "It is planned. Contact us if patient balance follow-up is a major source of administrative work for your practice." },
    { q: "Will it process payments?", a: "The final payment path and supported connections have not been announced. Any named payment capability will be labelled before launch." },
    { q: "Can it handle disputes or payment plans?", a: "Those situations need practice policy and human judgment. The planned agent would route them to authorized staff rather than make the decision." },
  ],
};
