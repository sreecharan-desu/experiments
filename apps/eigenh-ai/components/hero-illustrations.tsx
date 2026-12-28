"use client";

import { motion } from "framer-motion";

export function CallIllustration() {
  return (
    <svg width="100%" viewBox="0 0 260 168" fill="none" className="overflow-visible">
      <rect x="10" y="10" width="240" height="148" rx="10" fill="white" stroke="#E7E5DD" strokeWidth="1" />
      <rect x="10" y="10" width="240" height="32" rx="10" fill="#F1EFE8" />
      <rect x="10" y="30" width="240" height="12" fill="#F1EFE8" />
      <circle cx="28" cy="26" r="6" fill="#042C53" />
      <circle cx="28" cy="26" r="2" fill="#4FD1A5" />
      <text x="40" y="24" fill="#042C53" fontSize="9" fontWeight="600" fontFamily="system-ui">
        Incoming call
      </text>
      <text x="40" y="34" fill="#7D8187" fontSize="7" fontFamily="system-ui" letterSpacing="0.04em">
        PRACTICE COVERAGE
      </text>
      <rect x="186" y="18" width="50" height="15" rx="7.5" fill="#E8F8F1" />
      <circle cx="196" cy="25.5" r="2" fill="#4FD1A5" />
      <text x="202" y="28.5" fill="#1D9E75" fontSize="7" fontWeight="600" fontFamily="system-ui">
        Live
      </text>

      <text x="22" y="64" fill="#444441" fontSize="8.5" fontWeight="500" fontFamily="system-ui">
        After-hours call answered
      </text>
      <text x="22" y="78" fill="#7D8187" fontSize="7.5" fontFamily="system-ui">
        AI Appointment Agent · No voicemail
      </text>

      {[0.4, 0.75, 1, 0.55, 0.9, 0.45, 0.85, 0.65, 1, 0.5, 0.7].map((h, i) => (
        <motion.rect
          key={i}
          x={22 + i * 17}
          y={98}
          width="7"
          height="26"
          rx="2"
          fill="#185FA5"
          initial={{ scaleY: 0.2, opacity: 0.5 }}
          whileInView={{ scaleY: h, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55, delay: 0.15 + i * 0.04, ease: [0.22, 1, 0.36, 1] }}
          style={{ originY: 1 }}
        />
      ))}

      <rect x="22" y="136" width="64" height="14" rx="7" fill="#042C53" />
      <text x="54" y="146" fill="white" fontSize="7.5" fontWeight="600" fontFamily="system-ui" textAnchor="middle">
        Answered
      </text>
      <text x="238" y="146" fill="#042C53" fontSize="10" fontWeight="600" fontFamily="system-ui" textAnchor="end">
        0:12
      </text>
    </svg>
  );
}

export function ScheduleIllustration() {
  return (
    <svg width="100%" viewBox="0 0 260 168" fill="none" className="overflow-visible">
      <rect x="10" y="10" width="240" height="148" rx="10" fill="white" stroke="#E7E5DD" strokeWidth="1" />
      <rect x="10" y="10" width="240" height="32" rx="10" fill="#F1EFE8" />
      <rect x="10" y="30" width="240" height="12" fill="#F1EFE8" />
      <text x="22" y="30" fill="#042C53" fontSize="9" fontWeight="600" fontFamily="system-ui">
        Written to Open Dental
      </text>

      {["Mon 7", "Tue 8", "Wed 9", "Thu 10", "Fri 11"].map((d, i) => (
        <g key={d}>
          <rect
            x={22 + i * 43}
            y="52"
            width="36"
            height="15"
            rx="7.5"
            fill={i === 2 ? "#042C53" : "#F1EFE8"}
          />
          <text
            x={40 + i * 43}
            y="62.5"
            fill={i === 2 ? "white" : "#7D8187"}
            fontSize="7"
            fontWeight="500"
            fontFamily="system-ui"
            textAnchor="middle"
          >
            {d}
          </text>
        </g>
      ))}

      {[
        { name: "J. Kim", type: "Crown seat", via: false },
        { name: "M. Alvarez", type: "New patient exam", via: true },
        { name: "E. Cohen", type: "Hygiene recall", via: true },
      ].map((row, i) => (
        <motion.g
          key={row.name}
          initial={{ opacity: 0, x: -6 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.25 + i * 0.1, duration: 0.35 }}
        >
          <rect x="22" y={80 + i * 24} width="216" height="20" rx="6" fill="#F1EFE8" />
          <text x="32" y={93 + i * 24} fill="#042C53" fontSize="8" fontWeight="500" fontFamily="system-ui">
            {row.name} · {row.type}
          </text>
          {row.via ? (
            <text x="226" y={93 + i * 24} fill="#185FA5" fontSize="7" fontWeight="500" fontFamily="system-ui" textAnchor="end">
              via Agent
            </text>
          ) : null}
        </motion.g>
      ))}
    </svg>
  );
}

export function RecallIllustration() {
  const rows = [
    { label: "Sent", w: 198, pct: "94%" },
    { label: "Replied", w: 168, pct: "80%" },
    { label: "Queued", w: 126, pct: "61%" },
  ];

  return (
    <svg width="100%" viewBox="0 0 260 168" fill="none" className="overflow-visible">
      <rect x="10" y="10" width="240" height="148" rx="10" fill="white" stroke="#E7E5DD" strokeWidth="1" />
      <rect x="10" y="10" width="240" height="32" rx="10" fill="#F1EFE8" />
      <rect x="10" y="30" width="240" height="12" fill="#F1EFE8" />
      <text x="22" y="30" fill="#042C53" fontSize="9" fontWeight="600" fontFamily="system-ui">
        Recall queue
      </text>
      <rect x="186" y="18" width="50" height="15" rx="7.5" fill="#E8F8F1" />
      <circle cx="196" cy="25.5" r="2" fill="#4FD1A5" />
      <text x="202" y="28.5" fill="#1D9E75" fontSize="7" fontWeight="600" fontFamily="system-ui">
        Live
      </text>

      {rows.map((row, i) => (
        <g key={row.label}>
          <text x="22" y={64 + i * 26} fill="#444441" fontSize="8" fontWeight="500" fontFamily="system-ui">
            {row.label}
          </text>
          <text x="238" y={64 + i * 26} fill="#042C53" fontSize="8" fontWeight="600" fontFamily="system-ui" textAnchor="end">
            {row.pct}
          </text>
          <rect x="22" y={68 + i * 26} width="216" height="3.5" rx="1.75" fill="#F1EFE8" />
          <motion.rect
            initial={{ width: 0 }}
            whileInView={{ width: row.w }}
            viewport={{ once: true }}
            transition={{ duration: 0.85, delay: 0.3 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
            x="22"
            y={68 + i * 26}
            height="3.5"
            rx="1.75"
            fill={i === 0 ? "#042C53" : i === 1 ? "#185FA5" : "#85B7EB"}
          />
        </g>
      ))}

      <line x1="22" y1="140" x2="238" y2="140" stroke="#E7E5DD" strokeWidth="1" />
      <text x="22" y="154" fill="#7D8187" fontSize="7" fontWeight="500" fontFamily="system-ui" letterSpacing="0.05em">
        AI FOLLOW-UP AGENT
      </text>
      <text x="238" y="154" fill="#042C53" fontSize="9" fontWeight="600" fontFamily="system-ui" textAnchor="end">
        Bring patients back
      </text>
    </svg>
  );
}

export function CoverageIllustration() {
  return (
    <svg width="100%" viewBox="0 0 260 168" fill="none" className="overflow-visible">
      <rect x="10" y="10" width="240" height="148" rx="10" fill="#042C53" />
      <circle cx="28" cy="26" r="6" fill="#185FA5" />
      <circle cx="28" cy="26" r="2" fill="#4FD1A5" />
      <text x="40" y="24" fill="white" fontSize="9" fontWeight="600" fontFamily="system-ui">
        Eligibility check
      </text>
      <text x="40" y="34" fill="#85B7EB" fontSize="7" fontFamily="system-ui" letterSpacing="0.04em">
        AI INSURANCE AGENT
      </text>

      <g transform="translate(22, 50)">
        {[
          { val: "Active", lab: "Coverage" },
          { val: "Flagged", lab: "Gaps" },
          { val: "Staff", lab: "Review" },
        ].map((m, i) => (
          <g key={m.lab} transform={`translate(${i * 70}, 0)`}>
            <rect width="62" height="40" rx="8" fill={i === 0 ? "white" : "#071A31"} />
            <text
              x="31"
              y="20"
              fill={i === 0 ? "#042C53" : "white"}
              fontSize="9.5"
              fontWeight="600"
              fontFamily="system-ui"
              textAnchor="middle"
            >
              {m.val}
            </text>
            <text
              x="31"
              y="32"
              fill={i === 0 ? "#7D8187" : "#85B7EB"}
              fontSize="7"
              fontFamily="system-ui"
              textAnchor="middle"
            >
              {m.lab}
            </text>
          </g>
        ))}
      </g>

      <motion.g
        initial={{ opacity: 0, y: 6 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.35, duration: 0.35 }}
      >
        <rect x="22" y="104" width="216" height="20" rx="6" fill="#071A31" />
        <text x="32" y="117" fill="#85B7EB" fontSize="7.5" fontFamily="system-ui">
          {"Eligibility prepared for tomorrow's visits"}
        </text>
      </motion.g>
      <motion.g
        initial={{ opacity: 0, y: 6 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.48, duration: 0.35 }}
      >
        <rect x="22" y="128" width="216" height="20" rx="6" fill="#071A31" />
        <text x="32" y="141" fill="#85B7EB" fontSize="7.5" fontFamily="system-ui">
          Gaps flagged for staff
        </text>
        <rect x="178" y="132" width="50" height="12" rx="6" fill="white" />
        <text x="203" y="141" fill="#042C53" fontSize="7" fontWeight="600" fontFamily="system-ui" textAnchor="middle">
          Prepared
        </text>
      </motion.g>
    </svg>
  );
}
