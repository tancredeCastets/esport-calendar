// ─── Export iCal (.ics) ───────────────────────────

export function exportIcal(matches) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Esport Calendar//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const m of matches) {
    if (!m.date) continue;

    const start   = toIcalDate(m.date);
    const end     = toIcalDate(m.end || addHour(m.date));
    const summary = [m.myTeam, m.team ? `vs ${m.team}` : null]
      .filter(Boolean)
      .join(" ") || m.game || "Match";
    const description = [m.game, m.tournament].filter(Boolean).join(" · ");

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${m.id}@esport-calendar`);
    lines.push(`DTSTAMP:${toIcalDate(new Date().toISOString())}`);
    lines.push(`DTSTART:${start}`);
    lines.push(`DTEND:${end}`);
    lines.push(`SUMMARY:${esc(summary)}`);
    if (description) lines.push(`DESCRIPTION:${esc(description)}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a   = document.createElement("a");
  a.href     = url;
  a.download = "esport-calendar.ics";
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Helpers ──────────────────────────────────────

function toIcalDate(iso) {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

function addHour(iso) {
  const d = new Date(iso);
  d.setHours(d.getHours() + 1);
  return d.toISOString();
}

function esc(str) {
  return String(str)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}
