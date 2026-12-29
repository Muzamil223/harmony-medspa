"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { CalendarPlus, Check } from "lucide-react";
import { trackEventRsvp } from "@/lib/analytics";
import { captureAttribution } from "@/lib/analytics/attribution";
import {
  NMG_CONSENT_VERSION, NMG_ENDS_AT, NMG_GOOGLE_CALENDAR_URL, NMG_MAX_PARTY, NMG_NAME, NMG_OFFER_CODE, NMG_SOURCE, NMG_UTM_CAMPAIGN,
} from "@/lib/events/nourishMoveGlow";
import { submitEventRsvp } from "@/lib/submitLead";
import styles from "./Nourish.module.css";

const TOPICS = [
  { value: "Nutrition", label: "Nutrition" },
  { value: "Medical Weight Loss", label: "Medical weight management" },
  { value: "Hormone Optimization", label: "Hormone health" },
] as const;

type Field = "" | "name" | "email" | "phone";

/** US mobile to E.164: 10 digits, or 11 starting with 1. */
function toE164(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return "";
}
const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

/** Printed-flyer QR (`?qr=1`) with no campaign tags: credit it through the shared attribution store. */
function tagQrVisit() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("qr") !== "1" || [...params.keys()].some((name) => /^utm_/i.test(name))) return;
  params.set("utm_source", "event_flyer");
  params.set("utm_medium", "qr");
  params.set("utm_campaign", NMG_UTM_CAMPAIGN);
  window.history.replaceState(window.history.state, "", `${window.location.pathname}?${params.toString()}${window.location.hash}`);
  captureAttribution();
}

const subscribeClock = (onChange: () => void) => { const id = window.setInterval(onChange, 60_000); return () => window.clearInterval(id); };
const hasEnded = () => Date.now() >= Date.parse(NMG_ENDS_AT);

export default function NourishRsvpForm() {
  // The static page has no clock, so the browser decides whether RSVPs are still open.
  const ended = useSyncExternalStore(subscribeClock, hasEnded, () => false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [party, setParty] = useState(1);
  const [topics, setTopics] = useState<string[]>([]);
  const [smsConsent, setSmsConsent] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState("");
  const [errField, setErrField] = useState<Field>("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const successRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => { tagQrVisit(); }, []);
  useEffect(() => { if (!done) return;
    successRef.current?.focus({ preventScroll: true });
    // The card shrinks after a long form, so bring the confirmation back into view.
    successRef.current?.scrollIntoView({ block: "center" });
  }, [done]);

  function fail(field: Exclude<Field, "">, message: string) {
    setError(message);
    setErrField(field);
    formRef.current?.querySelector<HTMLInputElement>(`#nmg-${field}`)?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");
    setErrField("");
    const e164 = toE164(phone);
    if (!name.trim()) return fail("name", "Enter your name so we can add you to the guest list.");
    if (!validEmail(email.trim())) return fail("email", "Enter a valid email address. We send your confirmation there.");
    if (phone.trim() && !e164) return fail("phone", "Enter a 10-digit US mobile number.");
    if (smsConsent && !e164) return fail("phone", "Add your mobile number to get text reminders.");

    setSubmitting(true);
    try {
      const response = await submitEventRsvp({
        Name: name.trim(),
        Email: email.trim(),
        Phone: e164,
        Guests: party,
        Message: `${NMG_NAME} RSVP (Jan 15) · attending: ${party}`,
        Source: NMG_SOURCE,
        "Offer Code": NMG_OFFER_CODE,
        "Treatment Interest": topics.join(", "),
        "SMS Consent": smsConsent,
        "Email Consent": emailConsent,
        "Consent Text Version": NMG_CONSENT_VERSION,
        website: honeypot,
      });
      setDone(true);
      try { trackEventRsvp(response, { event_name_id: NMG_OFFER_CODE }); } catch { /* The RSVP is already saved. */ }
    } catch {
      setError("Your RSVP didn’t go through. Try again, or call (941) 923-8990 and we’ll add you to the list.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className={styles.success} ref={successRef} tabIndex={-1} role="status">
        <span className={styles.successMark} aria-hidden="true"><Check size={28} /></span>
        <h2>You’re on the guest list</h2>
        <p>We’ll see {party > 1 ? `your party of ${party}` : "you"} Friday, January 15 at 5 PM. A confirmation is on its way to {email.trim()}.</p>
        <div className={styles.calendarLinks}>
          <a className={styles.outlineBtn} href={NMG_GOOGLE_CALENDAR_URL} target="_blank" rel="noopener noreferrer"><CalendarPlus size={17} aria-hidden="true" /> Add to Google Calendar</a>
          <a className={styles.outlineBtn} href="/events/nourish-move-glow.ics" download><CalendarPlus size={17} aria-hidden="true" /> Add to Apple or Outlook</a>
        </div>
        <p className={styles.fine}>Plans changed? Call <a href="tel:+19419238990">(941) 923-8990</a>.</p>
      </div>
    );
  }

  if (ended) {
    return (
      <div className={styles.success}>
        <h2>This event has ended</h2>
        <p>Thank you to everyone who joined us. To talk about nutrition, hormone health or weight management, call <a href="tel:+19419238990">(941) 923-8990</a>.</p>
      </div>
    );
  }

  const invalid = (field: Field) => ({ "aria-invalid": errField === field || undefined, "aria-describedby": errField === field ? "nmg-error" : undefined });
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate aria-labelledby="nmg-form-title" aria-busy={submitting}>
      <h2 id="nmg-form-title">Save your seat</h2>
      <p className={styles.hint}>The event is free. Tell us who’s coming.</p>

      <div className={styles.field}>
        <label htmlFor="nmg-name">Your name</label>
        <input id="nmg-name" name="name" type="text" autoComplete="name" maxLength={80} required value={name} onChange={(e) => setName(e.target.value)} {...invalid("name")} />
      </div>
      <div className={styles.field}>
        <label htmlFor="nmg-email">Email</label>
        <input id="nmg-email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={120} required value={email} onChange={(e) => setEmail(e.target.value)} {...invalid("email")} />
      </div>
      <div className={styles.pair}>
        <div className={styles.field}>
          <label htmlFor="nmg-phone">Mobile phone <span>{smsConsent ? "(required)" : "(optional)"}</span></label>
          <input id="nmg-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} aria-required={smsConsent} value={phone} onChange={(e) => setPhone(e.target.value)} {...invalid("phone")} />
        </div>
        <div className={styles.field}>
          <label htmlFor="nmg-party">Attending</label>
          <select id="nmg-party" name="party" value={party} onChange={(e) => setParty(Number(e.target.value))}>
            {Array.from({ length: NMG_MAX_PARTY }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n === 1 ? "Just me" : `${n} people`}</option>)}
          </select>
        </div>
      </div>

      <fieldset className={styles.topics}>
        <legend>What would you like to hear about? <span>(optional)</span></legend>
        <div>
          {TOPICS.map((topic) => (
            <label key={topic.value}>
              <input type="checkbox" name="topic" value={topic.value} checked={topics.includes(topic.value)} onChange={() => setTopics((now) => (now.includes(topic.value) ? now.filter((t) => t !== topic.value) : [...now, topic.value]))} />
              <span>{topic.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className={styles.consent}>
        <input type="checkbox" name="smsConsent" checked={smsConsent} onChange={(e) => setSmsConsent(e.target.checked)} />
        <span>Text me reminders for this event (up to 3 messages) and occasional Harmony Med Spa updates. Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help. Consent is not a condition of purchase.</span>
      </label>
      <label className={styles.consent}>
        <input type="checkbox" name="emailConsent" checked={emailConsent} onChange={(e) => setEmailConsent(e.target.checked)} />
        <span>Email me Harmony Med Spa news, specials and event invitations. Unsubscribe anytime.</span>
      </label>

      <div className={styles.hp} aria-hidden="true">
        <label htmlFor="nmg-website">Website</label>
        <input id="nmg-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      <div id="nmg-error" className={styles.error} role="alert">{error}</div>
      <button className={styles.submit} type="submit" disabled={submitting}>{submitting ? "Saving your seat…" : "RSVP for January 15"}</button>
      <p className={styles.fine}>We’ll email your confirmation and event details. Please don’t include medical information. See our <Link href="/privacy-policy">Privacy Policy</Link>.</p>
    </form>
  );
}
