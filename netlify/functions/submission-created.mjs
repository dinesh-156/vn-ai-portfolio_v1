// Triggered by Netlify Forms whenever a verified submission is captured
// for the "discovery-call" form. Sends an owner notification and a client
// confirmation via Resend's REST API. No nodemailer / SMTP plumbing needed.
//
// Required environment variables (set in Netlify UI → Site settings → Environment):
//   RESEND_API_KEY  — Resend API key (free tier, 100 emails/day)
//   OWNER_EMAIL     — the address that receives owner notifications
//   FROM_EMAIL      — sender identity, e.g. "Vinnesh Narrula <hello@aifinancemastery.com>"
//                     (falls back to "Discovery Call <onboarding@resend.dev>" until
//                     a domain is verified in Resend)
//
// If any required env var is missing, the function exits cleanly without
// throwing — the submission is still stored in Netlify.

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export default async (req) => {
  let body;
  try {
    body = await req.json();
  } catch {
    return new Response("invalid json", { status: 400 });
  }

  const payload = body?.payload;
  if (!payload || payload.form_name !== "discovery-call") {
    return new Response("ignored");
  }

  const data = payload.data || {};
  const apiKey = process.env.RESEND_API_KEY;
  const ownerEmail = process.env.OWNER_EMAIL;
  const fromEmail =
    process.env.FROM_EMAIL || "Discovery Call <onboarding@resend.dev>";

  if (!apiKey || !ownerEmail) {
    console.warn(
      "[submission-created] Skipping email dispatch — set RESEND_API_KEY and OWNER_EMAIL in site env vars."
    );
    return new Response("email-skipped");
  }

  const details = buildDetails(data, payload.site_url);

  await Promise.all([
    sendOwnerEmail({ apiKey, fromEmail, ownerEmail, details }),
    data.email ? sendClientEmail({ apiKey, fromEmail, details }) : Promise.resolve(),
  ]).catch((err) => {
    console.error("[submission-created] email dispatch failed", err);
  });

  return new Response("ok");
};

function buildDetails(data, siteUrl) {
  const name = (data.name || "").trim();
  const email = (data.email || "").trim();
  const phone = (data.phone || "").trim();
  const company = (data.company || "").trim();
  const role = (data.role || "").trim();
  const date = (data.preferred_date || "").trim();
  const time = (data.preferred_time || "").trim();
  const timezone = (data.timezone || "Australia/Melbourne").trim();
  const topic = (data.topic || "General Chat").trim();
  const notes = (data.notes || "").trim();

  const prettyDate = formatPrettyDate(date);
  const prettyTime = formatPrettyTime(time);
  const { ics, googleCalUrl } = buildCalendar({ name, email, date, time, topic, notes });

  return {
    name,
    email,
    phone,
    company,
    role,
    date,
    time,
    timezone,
    topic,
    notes,
    siteUrl: siteUrl || "https://aifinancemastery.com",
    prettyDate,
    prettyTime,
    icsAttachment: ics
      ? {
          filename: "discovery-call.ics",
          content: Buffer.from(ics, "utf8").toString("base64"),
        }
      : null,
    googleCalUrl,
  };
}

function formatPrettyDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-AU", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatPrettyTime(timeStr) {
  if (!timeStr) return "—";
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr || 0);
  if (Number.isNaN(h)) return timeStr;
  const suffix = h >= 12 ? "PM" : "AM";
  const hr = ((h + 11) % 12) + 1;
  return `${hr}:${String(m).padStart(2, "0")} ${suffix} AEST/AEDT`;
}

function buildCalendar({ name, email, date, time, topic, notes }) {
  const title = `Discovery Call — Vinnesh Narrula & ${name || "Guest"}`;
  const description = [
    "30-minute discovery call.",
    "",
    `Topic: ${topic}`,
    `Requested by: ${name}${email ? ` (${email})` : ""}`,
    notes ? `Notes: ${notes}` : "",
    "",
    "A final confirmation with the meeting link will follow by email.",
  ]
    .filter(Boolean)
    .join("\n");

  const pad = (n) => String(n).padStart(2, "0");
  const toStamp = (dateStr, timeStr) => {
    const [y, m, d] = dateStr.split("-");
    const [hh, mm] = timeStr.split(":");
    return `${y}${m}${d}T${hh}${mm}00`;
  };
  const addMinutes = (timeStr, mins) => {
    const [h, m] = timeStr.split(":").map(Number);
    const total = h * 60 + m + mins;
    return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
  };

  if (!date || !/^\d{2}:\d{2}$/.test(time)) {
    return { ics: "", googleCalUrl: "" };
  }

  const start = toStamp(date, time);
  const end = toStamp(date, addMinutes(time, 30));
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2)}@vn-ai-portfolio`;
  const esc = (s) =>
    String(s)
      .replace(/\\/g, "\\\\")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;")
      .replace(/\n/g, "\\n");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Vinnesh Narrula//Discovery Call//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, "").slice(0, 15)}Z`,
    `DTSTART;TZID=Australia/Melbourne:${start}`,
    `DTEND;TZID=Australia/Melbourne:${end}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(description)}`,
    "STATUS:TENTATIVE",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    details: description,
    dates: `${start}/${end}`,
    ctz: "Australia/Melbourne",
  });
  const googleCalUrl = `https://calendar.google.com/calendar/render?${params.toString()}`;

  return { ics, googleCalUrl };
}

async function sendOwnerEmail({ apiKey, fromEmail, ownerEmail, details }) {
  const subject = `New Discovery Call — ${details.name} · ${details.prettyDate} · ${details.prettyTime}`;
  const rows = [
    ["Name", details.name],
    ["Email", details.email],
    ["Phone", details.phone],
    ["Company", details.company || "—"],
    ["Role", details.role || "—"],
    ["Topic", details.topic],
    ["Date", details.prettyDate],
    ["Time", `${details.prettyTime} (client TZ: ${details.timezone})`],
    ["Notes", details.notes || "—"],
  ];
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;color:#0b1733;max-width:560px;">
      <h2 style="margin:0 0 4px 0;color:#0b1733;">New Discovery Call Request</h2>
      <p style="margin:0 0 20px 0;color:#5a6682;">Submitted via aifinancemastery.com</p>
      <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;border:1px solid #e3e7ef;border-radius:8px;overflow:hidden;">
        ${rows
          .map(
            ([k, v], i) => `
          <tr style="background:${i % 2 === 0 ? "#f6f8fc" : "#ffffff"};">
            <td style="padding:10px 14px;font-weight:600;width:120px;color:#0b1733;border-bottom:1px solid #e3e7ef;">${escapeHtml(k)}</td>
            <td style="padding:10px 14px;color:#1f2a44;border-bottom:1px solid #e3e7ef;">${escapeHtml(v || "—")}</td>
          </tr>`
          )
          .join("")}
      </table>
      ${
        details.googleCalUrl
          ? `<p style="margin:20px 0 0 0;"><a href="${details.googleCalUrl}" style="display:inline-block;background:#c9a24a;color:#0b1733;padding:10px 18px;text-decoration:none;border-radius:6px;font-weight:600;">Add to Google Calendar</a></p>`
          : ""
      }
      <p style="margin:20px 0 0 0;font-size:13px;color:#5a6682;">Reply directly to this email to respond to ${escapeHtml(details.name)}.</p>
    </div>
  `;
  const text = [
    "New Discovery Call Request",
    "Submitted via aifinancemastery.com",
    "",
    ...rows.map(([k, v]) => `${k}: ${v || "—"}`),
    "",
    details.googleCalUrl ? `Add to Google Calendar: ${details.googleCalUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  await sendEmail({
    apiKey,
    from: fromEmail,
    to: ownerEmail,
    replyTo: details.email || undefined,
    subject,
    html,
    text,
    attachments: details.icsAttachment ? [details.icsAttachment] : undefined,
  });
}

async function sendClientEmail({ apiKey, fromEmail, details }) {
  const subject = `Your discovery call request — ${details.prettyDate} at ${details.prettyTime}`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;color:#0b1733;max-width:560px;">
      <h2 style="margin:0 0 4px 0;color:#0b1733;">Thanks, ${escapeHtml(details.name || "there")} —</h2>
      <p style="margin:0 0 18px 0;color:#1f2a44;line-height:1.55;">
        Your discovery call request has been received. Vinnesh will confirm the time by email
        with a final meeting link within a few hours. In the meantime, here's a summary of what
        you booked:
      </p>
      <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;border:1px solid #e3e7ef;border-radius:8px;overflow:hidden;">
        <tr style="background:#f6f8fc;"><td style="padding:10px 14px;font-weight:600;width:120px;color:#0b1733;border-bottom:1px solid #e3e7ef;">Topic</td><td style="padding:10px 14px;color:#1f2a44;border-bottom:1px solid #e3e7ef;">${escapeHtml(details.topic)}</td></tr>
        <tr><td style="padding:10px 14px;font-weight:600;color:#0b1733;border-bottom:1px solid #e3e7ef;">Date</td><td style="padding:10px 14px;color:#1f2a44;border-bottom:1px solid #e3e7ef;">${escapeHtml(details.prettyDate)}</td></tr>
        <tr style="background:#f6f8fc;"><td style="padding:10px 14px;font-weight:600;color:#0b1733;border-bottom:1px solid #e3e7ef;">Time</td><td style="padding:10px 14px;color:#1f2a44;border-bottom:1px solid #e3e7ef;">${escapeHtml(details.prettyTime)}</td></tr>
        <tr><td style="padding:10px 14px;font-weight:600;color:#0b1733;">Duration</td><td style="padding:10px 14px;color:#1f2a44;">30 minutes</td></tr>
      </table>
      ${
        details.googleCalUrl
          ? `<p style="margin:22px 0 0 0;"><a href="${details.googleCalUrl}" style="display:inline-block;background:#c9a24a;color:#0b1733;padding:10px 18px;text-decoration:none;border-radius:6px;font-weight:600;">📅 Add to Google Calendar</a> &nbsp; <span style="color:#5a6682;font-size:13px;">or open the attached .ics file</span></p>`
          : ""
      }
      <p style="margin:22px 0 4px 0;color:#5a6682;font-size:13px;line-height:1.55;">
        If you need to reschedule, reply to this email.
      </p>
      <p style="margin:18px 0 0 0;color:#1f2a44;font-size:14px;">
        — Vinnesh Narrula<br />
        <span style="color:#5a6682;">Finance Director &amp; AI Practitioner · Melbourne, VIC</span>
      </p>
    </div>
  `;
  const text = [
    `Thanks, ${details.name || "there"} —`,
    "",
    "Your discovery call request has been received. Vinnesh will confirm the time by email with a final meeting link within a few hours.",
    "",
    `Topic: ${details.topic}`,
    `Date: ${details.prettyDate}`,
    `Time: ${details.prettyTime}`,
    "Duration: 30 minutes",
    "",
    details.googleCalUrl ? `Add to Google Calendar: ${details.googleCalUrl}` : "",
    "",
    "If you need to reschedule, reply to this email.",
    "",
    "— Vinnesh Narrula",
    "Finance Director & AI Practitioner · Melbourne, VIC",
  ]
    .filter(Boolean)
    .join("\n");

  await sendEmail({
    apiKey,
    from: fromEmail,
    to: details.email,
    subject,
    html,
    text,
    attachments: details.icsAttachment ? [details.icsAttachment] : undefined,
  });
}

async function sendEmail({ apiKey, from, to, replyTo, subject, html, text, attachments }) {
  const res = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: replyTo,
      subject,
      html,
      text,
      attachments,
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend ${res.status}: ${detail}`);
  }
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
