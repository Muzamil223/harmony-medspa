"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { trackLead } from "@/lib/analytics";
import { PHONE_DISPLAY } from "@/lib/constants";
import { HOLIDAY_HOURS_TEXT, HOLIDAY_REPLY_NOTE } from "@/lib/data/holidayHours";
import { formatUsPhoneE164, submitLeadPayload, submitXmasRequest } from "@/lib/submitLead";
import { choiceProblem, describeChoice, lineKey, requestItem, type XmasLine } from "@/lib/xmas/request";
import styles from "./Xmas.module.css";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Props = {
  lines: XmasLine[];
  preview: boolean;
  /** The choice fields for a single special. */
  children?: ReactNode;
  /** Dec 26–31: every line goes out in one request and staff get one row per special. */
  together?: boolean;
  onRemove?: (key: string) => void;
  onSent?: (message: string) => void;
};

export default function XmasRequestForm({ lines, preview, children, together = false, onRemove, onSent }: Props) {
  const [first, setFirst] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [member, setMember] = useState<"no" | "yes">("no");
  const [emailConsent, setEmailConsent] = useState(false);
  const [smsConsent, setSmsConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const busy = useRef(false);
  const isMember = member === "yes";
  const only = together ? null : lines[0].offer;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || honeypot || status === "done" || !lines.length) return;
    setError("");
    if (preview) return setError("Preview only: requests are switched off on review links.");
    if (!first.trim()) return setError("Please enter your first name.");
    if (!EMAIL.test(email.trim())) return setError("Please enter a valid email address.");
    if (formatUsPhoneE164(phone).length !== 12) return setError("Please enter a 10-digit US mobile number.");
    const problem = lines.map((l) => choiceProblem(l.offer, l.choice)).find(Boolean);
    if (problem) return setError(problem);
    busy.current = true;
    setStatus("sending");
    const items = lines.map((l) => requestItem(l, isMember));
    const contact = {
      Name: first.trim(),
      Email: email.trim(),
      Phone: formatUsPhoneE164(phone),
      Source: "12 Days of Christmas",
      Status: "New",
      "SMS Consent": smsConsent,
      "Email Consent": emailConsent,
      "SMS Sent Status": smsConsent ? "Pending" : "Not Requested",
      "Email Sent Status": "Pending",
      "Page URL": window.location.href,
      "Landing URL": "/christmas",
      "Lead Created At": new Date().toISOString(),
    };
    try {
      const response = together
        ? await submitXmasRequest({
            // Make routes on the first code, saves one row per item, and names the days and count in its messages.
            ...contact, "Offer Code": items[0]["Offer Code"], Items: items, "Special Count": items.length,
            Days: [...new Set(items.map((i) => i.Day))].join(", "), Message: items.map((i) => i.Message).join("\n"),
          })
        : await submitLeadPayload({ ...contact, "Offer Code": items[0]["Offer Code"], "Treatment Interest": items[0]["Treatment Interest"], Message: items[0].Message });
      // One request is one lead for Google Ads and GA4, however many specials it holds.
      try { trackLead(response, { form: "xmas", day: [...new Set(items.map((i) => i.Day))].join(",") }); } catch { /* The request has already been saved. */ }
      if (onSent) { setStatus("idle"); onSent(lines[0].offer.successMessage); } else setStatus("done");
    } catch {
      setStatus("idle");
      setError(`Sorry, we couldn't send your request. Please try again, or call ${PHONE_DISPLAY}.`);
    } finally {
      busy.current = false;
    }
  }

  if (status === "done") return <div className={styles.ok} role="status"><strong>{lines[0].offer.successMessage}</strong></div>;

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-label={only ? `Request Day ${only.day}: ${only.title}` : "Request your chosen specials"}>
      {only ? <h3 className={styles.h3}>Request this offer</h3> : (
        <ul className={styles.lines}>
          {lines.map((l) => {
            const { option, price } = describeChoice(l, isMember);
            return (
              <li key={lineKey(l)}>
                <span><strong>Day {l.offer.day}: {l.offer.title}</strong>{option !== l.offer.title ? <span className={styles.lineOption}>{option}</span> : null}</span>
                <span className={styles.linePrice}>{price}</span>
                <button type="button" className={styles.remove} aria-label={`Remove Day ${l.offer.day}: ${l.offer.title}, ${option}`} disabled={status === "sending"} onClick={() => onRemove?.(lineKey(l))}>Remove</button>
              </li>
            );
          })}
        </ul>
      )}
      <div className={styles.hp} aria-hidden="true">
        <label htmlFor="xmas-website">Leave this blank</label>
        <input id="xmas-website" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>
      <div className={styles.field}><label className={styles.label} htmlFor="xmas-first">First name</label>
        <input id="xmas-first" className={styles.input} autoComplete="given-name" maxLength={60} value={first} onChange={(e) => setFirst(e.target.value)} /></div>
      <div className={styles.field}><label className={styles.label} htmlFor="xmas-email">Email</label>
        <input id="xmas-email" className={styles.input} type="email" autoComplete="email" inputMode="email" maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div className={styles.field}><label className={styles.label} htmlFor="xmas-phone">Mobile phone</label>
        <input id="xmas-phone" className={styles.input} type="tel" autoComplete="tel" inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
      <div className={styles.field}><label className={styles.label} htmlFor="xmas-member">Membership</label>
        <select id="xmas-member" className={styles.input} value={member} onChange={(e) => setMember(e.target.value as "no" | "yes")}>
          <option value="no">I’m not a member yet</option><option value="yes">I’m a Harmony member</option>
        </select></div>
      {children}
      {only ? <p className={styles.note}>Price shown for you: <strong>{describeChoice(lines[0], isMember).price}</strong></p>
        : <p className={styles.note}>{isMember ? "Member" : "Nonmember"} prices are shown above.</p>}
      <label className={styles.chk}><input type="checkbox" checked={emailConsent} onChange={(e) => setEmailConsent(e.target.checked)} /> <span>Email me Harmony promotions. Optional.</span></label>
      <label className={styles.chk}><input type="checkbox" checked={smsConsent} onChange={(e) => setSmsConsent(e.target.checked)} /> <span>Text me Harmony promotions. Optional. Msg &amp; data rates may apply. Reply STOP to opt out.</span></label>
      <div className={styles.err} role="alert" aria-live="polite">{error}</div>
      <button className={styles.btn} type="submit" disabled={status === "sending"}>{status === "sending" ? "Sending…" : lines.length > 1 ? `Send my request (${lines.length} specials)` : "Send my request"}</button>
      <p className={styles.note}>This is a request, not a purchase. Our team will confirm price, availability and eligibility{only?.closedNotice ? `. ${only.closedNotice}` : " during office hours."}</p>
      <p className={styles.note}><strong>Holiday hours:</strong> {HOLIDAY_HOURS_TEXT}. Regular hours Mon–Fri 9 AM–5 PM.{together ? ` ${HOLIDAY_REPLY_NOTE}` : ""}</p>
    </form>
  );
}
