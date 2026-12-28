"use client";

import { useRef, useState } from "react";
import type { CalendarView, DoorView, OfferView } from "@/lib/xmas/types";
import { availableBundles, choiceProblem, firstChoice, lineKey, money, money2, type XmasChoice, type XmasLine } from "@/lib/xmas/request";
import XmasRequestForm from "./XmasRequestForm";
import styles from "./Xmas.module.css";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function doorLabel(door: DoorView) {
  if (door.state === "today") return "Open today";
  if (door.state === "past") return "Ended";
  if (door.state === "open") return door.title ?? "Open";
  return `Opens Dec ${door.date}`;
}

const scrollTo = (el: HTMLElement | null, block: ScrollLogicalPosition) =>
  window.requestAnimationFrame(() => el?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block }));

export default function XmasCalendar({ view }: { view: CalendarView }) {
  const extended = view.phase === "extended";
  const [selected, setSelected] = useState<number | null>(view.openDay);
  // Dec 26–31: specials picked so far, sent together with one form.
  const [lines, setLines] = useState<XmasLine[]>([]);
  const [sent, setSent] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const request = useRef<HTMLDivElement>(null);
  const door = selected ? view.doors[selected - 1] : null;
  const openOffer = extended ? view.offers.find((o) => o.day === selected) : view.offer;

  const choose = (day: number) => {
    setSelected(day);
    scrollTo(panel.current, extended ? "start" : "nearest");
  };
  const add = (line: XmasLine) => {
    setSent("");
    setLines((now) => (now.some((l) => lineKey(l) === lineKey(line)) ? now : [...now, line].sort((a, b) => a.offer.day - b.offer.day)));
  };

  return (
    <>
      <div className={styles.cab} role="group" aria-label={extended ? "The 12 specials, all open" : "Advent calendar, December 14 to 25"} id="xmas-calendar">
        {view.doors.map((d) => {
          const added = lines.some((l) => l.offer.day === d.day);
          return (
            <button key={d.day} type="button" className={`${styles.door} ${styles[d.state]}`} aria-expanded={selected === d.day} aria-controls="xmas-panel"
              aria-label={extended ? `Day ${d.day}: ${d.title}${added ? ", added to your request" : ""}` : `Day ${d.day}, December ${d.date}, ${doorLabel(d)}`} onClick={() => choose(d.day)}>
              <span className={styles.tag}>
                <span className={styles.n}>{d.day}</span>
                {extended ? null : <span className={styles.d}>Dec {d.date} · {d.weekday.slice(0, 3)}</span>}
              </span>
              <span className={styles.s}>{doorLabel(d)}</span>
              {added ? <span className={styles.added}>Added</span> : null}
            </button>
          );
        })}
      </div>
      <div id="xmas-panel" ref={panel} className={styles.panel} aria-live="polite">
        {!door ? (
          extended
            ? <><h2 className={styles.h2}>Open any day to see its special</h2><p>All 12 are available through December 31. Add as many as you like, then send one request.</p></>
            : <><h2 className={styles.h2}>The first gift opens December 14</h2><p>Tap a drawer to see when it opens. Join the list below to get a reminder each morning.</p></>
        ) : door.state === "locked" ? (
          <><h2 className={styles.h2}>Day {door.day} opens December {door.date}</h2><p>This gift is a surprise until 12:00 AM ET that day.</p></>
        ) : door.state === "past" ? (
          <><p className={styles.note}>Day {door.day} · {door.weekday}, December {door.date}</p><h2 className={styles.h2}>{door.title}</h2>
            <p><strong>This offer ended December {door.date} at 11:59 PM ET.</strong></p></>
        ) : openOffer ? (
          <OfferPanel key={openOffer.day} offer={openOffer} preview={view.preview} lines={lines}
            onAdd={extended ? add : undefined} onReview={() => scrollTo(request.current, "start")} />
        ) : null}
      </div>

      {extended ? (
        <div ref={request} id="xmas-request" className={styles.request}>
          <h2 className={styles.h2}>Your request</h2>
          {sent ? <div className={styles.ok} role="status"><strong>{sent}</strong></div> : null}
          {!lines.length && !sent ? <p>Nothing added yet. Open a day above and choose “Add to my request”.</p> : null}
          {/* Stays mounted while empty so contact details survive removing a special or sending a second request. */}
          <div hidden={!lines.length}>
            <XmasRequestForm lines={lines} preview={view.preview} together
              onRemove={(key) => setLines((now) => now.filter((l) => lineKey(l) !== key))}
              onSent={(message) => { setLines([]); setSent(message); scrollTo(request.current, "start"); }} />
          </div>
        </div>
      ) : null}
    </>
  );
}

function PriceCard({ label, price, regular }: { label: string; price: number; regular?: number }) {
  return (
    <div className={styles.price}>
      <div className={styles.r}>{label}</div>
      <div className={styles.v}>{money(price)}</div>
      {regular ? <><div className={styles.r}>Regular {money(regular)}</div><div className={styles.save}>You save {money2(regular - price)}</div></> : null}
    </div>
  );
}

type PanelProps = {
  offer: OfferView; preview: boolean; lines: XmasLine[]; onReview: () => void;
  /** Set during the extension: the special joins one shared request instead of having its own form. */
  onAdd?: (line: XmasLine) => void;
};

function OfferPanel({ offer, preview, lines, onAdd, onReview }: PanelProps) {
  const [choice, setChoice] = useState<XmasChoice>(() => firstChoice(offer));
  const [error, setError] = useState("");
  const update = (patch: Partial<XmasChoice>) => { setError(""); setChoice((now) => ({ ...now, ...patch })); };
  const area = choice.area;
  const setArea = (n: number) => update({ area: n });
  const areaRow = offer.areas?.[area];
  const line = { offer, choice };
  const added = lines.some((l) => lineKey(l) === lineKey(line));

  return (
    <>
      <p className={styles.note}>Day {offer.day}{onAdd ? " · through December 31" : ` · ${offer.weekday}, December ${offer.date}`}</p>
      <h2 className={styles.h2}>{offer.title}</h2>
      <p>{offer.subtitle}</p>
      {offer.closedNotice ? <p className={styles.notice}>{offer.closedNotice}</p> : null}

      {offer.kind === "areas" && offer.areas && areaRow ? (
        <>
          {offer.featureFirstArea ? (
            <details className={styles.details}>
              <summary>Other treatment areas ({offer.areas.length - 1})</summary>
              <AreaSelect offer={offer} area={area} setArea={setArea} />
            </details>
          ) : <AreaSelect offer={offer} area={area} setArea={setArea} />}
          <div className={styles.prices}>
            <AreaCard label="Nonmember" row={areaRow} price={areaRow[2]} />
            <AreaCard label="Member" row={areaRow} price={areaRow[3]} />
          </div>
          {offer.areaNote ? <p className={styles.note}>{offer.areaNote}</p> : null}
        </>
      ) : null}

      {offer.kind === "fixed" && offer.options ? (
        <>
          <div className={styles.prices}>
            <PriceCard label="Nonmember" price={offer.options[0].nonmember} regular={offer.options[0].regular} />
            <PriceCard label="Member" price={offer.options[0].member} regular={offer.options[0].regular} />
          </div>
          {offer.options.length > 1 ? (
            <details className={styles.details} open={offer.day === 12}>
              <summary>{offer.optionsHeading}</summary>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead><tr><th>Package</th><th className={styles.num}>Regular</th><th className={styles.num}>Nonmember</th><th className={styles.num}>Member</th><th className={styles.num}>Savings</th></tr></thead>
                  <tbody>{offer.options.slice(1).map((o) => (
                    <tr key={o.value}><td>{o.label}</td><td className={styles.num}>{money(o.regular)}</td><td className={styles.num}>{money(o.nonmember)}</td><td className={styles.num}>{money(o.member)}</td>
                      <td className={styles.num}>{money2(o.regular - o.nonmember)} / {money2(o.regular - o.member)}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            </details>
          ) : null}
        </>
      ) : null}

      {offer.kind === "bundles" && offer.bundles && offer.bundlePrice ? (
        <>
          <div className={styles.prices}>
            <PriceCard label="Nonmember" price={offer.bundlePrice.nonmember} />
            <PriceCard label="Member" price={offer.bundlePrice.member} />
          </div>
          <details className={styles.details} open>
            <summary>Choose your bundle</summary>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead><tr><th>Bundle</th><th>Products</th><th className={styles.num}>Retail value</th><th className={styles.num}>Nonmember saves</th><th className={styles.num}>Member saves</th></tr></thead>
                <tbody>{offer.bundles.map((b) => (
                  <tr key={b.value}><td>{b.label}{b.soldOut ? <strong className={styles.soldOut}> Sold out</strong> : null}</td><td>{b.contents}</td>
                    <td className={styles.num}>{money2(b.retail)}</td><td className={styles.num}>{money2(b.retail - offer.bundlePrice!.nonmember)}</td><td className={styles.num}>{money2(b.retail - offer.bundlePrice!.member)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </details>
        </>
      ) : null}

      {offer.kind === "vip" && offer.vipTiers ? (
        <div className={styles.prices}>
          {offer.vipTiers.map((t) => (
            <div key={t.label} className={styles.price}><div className={styles.r}>{t.label}</div><div className={styles.v}>{money(t.monthly)}<small>/mo</small></div></div>
          ))}
        </div>
      ) : null}

      {offer.gifts ? (
        <div className={styles.gifts}>
          <h3 className={styles.h3}>Choose one travel-size gift</h3>
          <div className={styles.giftCols}>
            {offer.gifts.map((g) => (
              <div key={g.brand}><h4>{g.brand}</h4><ul>{g.items.map((item) => <li key={item}>{item}</li>)}</ul></div>
            ))}
          </div>
        </div>
      ) : null}

      <ul className={styles.terms}>
        {offer.notes.map((n) => <li key={n}>{n}</li>)}
        <li>{offer.finePrint}</li>
      </ul>

      {onAdd ? (
        <div className={styles.form}>
          <ChoiceFields offer={offer} choice={choice} update={update} />
          <div className={styles.err} role="alert">{error}</div>
          <div className={styles.addRow}>
            {added
              ? <button type="button" className={styles.btn} onClick={onReview}>Added. Review my request ({lines.length})</button>
              : <button type="button" className={styles.btn} onClick={() => { const problem = choiceProblem(offer, choice); if (problem) setError(problem); else onAdd(line); }}>Add to my request</button>}
          </div>
          <p className={styles.note}>{added ? "Open another day to add more, or review and send your request." : "Adding a special is not a purchase."}</p>
        </div>
      ) : (
        <XmasRequestForm lines={[line]} preview={preview}><ChoiceFields offer={offer} choice={choice} update={update} /></XmasRequestForm>
      )}
    </>
  );
}

function AreaSelect({ offer, area, setArea }: { offer: OfferView; area: number; setArea: (n: number) => void }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor="xmas-area">Treatment area</label>
      <select id="xmas-area" className={styles.input} value={area} onChange={(e) => setArea(Number(e.target.value))}>
        {offer.areas!.map((r, i) => <option key={r[0]} value={i}>{r[0]} · regular {money(r[1])}</option>)}
      </select>
    </div>
  );
}

function AreaCard({ label, row, price }: { label: string; row: [string, number, number, number]; price: number }) {
  return (
    <div className={styles.price}>
      <div className={styles.r}>{label} · {row[0]}</div>
      <div className={styles.v}>{money2(price)}</div>
      <div className={styles.r}>Regular {money2(row[1])}</div>
      <div className={styles.save}>You save {money2(row[1] - price)}</div>
    </div>
  );
}

/** The pick for one special: bundle, package or travel gift. Treatment areas are chosen next to their prices. */
function ChoiceFields({ offer, choice, update }: { offer: OfferView; choice: XmasChoice; update: (patch: Partial<XmasChoice>) => void }) {
  return (
    <>
      {offer.kind === "bundles" ? (
        <div className={styles.field}><label className={styles.label} htmlFor="xmas-bundle">Bundle</label>
          <select id="xmas-bundle" className={styles.input} value={choice.bundle} onChange={(e) => update({ bundle: e.target.value })}>
            {availableBundles(offer).map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select></div>
      ) : null}
      {offer.kind === "fixed" && offer.options && offer.options.length > 1 ? (
        <div className={styles.field}><label className={styles.label} htmlFor="xmas-option">Package</label>
          <select id="xmas-option" className={styles.input} value={choice.option} onChange={(e) => update({ option: Number(e.target.value) })}>
            {offer.options.map((o, i) => <option key={o.value} value={i}>{o.label}</option>)}
          </select></div>
      ) : null}
      {offer.gifts ? (
        <div className={styles.field}><label className={styles.label} htmlFor="xmas-gift">Travel-size gift</label>
          <select id="xmas-gift" className={styles.input} value={choice.gift} onChange={(e) => update({ gift: e.target.value })}>
            <option value="">Choose your gift</option>
            {offer.gifts.map((g) => (
              <optgroup key={g.brand} label={g.brand}>{g.items.map((item) => <option key={item} value={`${g.brand} ${item}`}>{item}</option>)}</optgroup>
            ))}
          </select></div>
      ) : null}
      {offer.kind === "areas" ? <p className={styles.note}>Area: <strong>{offer.areas![choice.area][0]}</strong> (change it above)</p> : null}
    </>
  );
}
