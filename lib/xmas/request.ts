/**
 * What a visitor picked for one 12 Days special, and the text staff see for it in the dashboard.
 * The Message format is parsed by the dashboard (src/lib/campaigns/december.ts): keep it in step.
 */
import type { OfferView } from "./types";

const cents = (v: number) => Math.round(v * 100) / 100;
/** Whole dollars without decimals, otherwise two decimals. */
export const money = (v: number) => "$" + cents(v).toLocaleString("en-US", { minimumFractionDigits: cents(v) % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const money2 = (v: number) => "$" + cents(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export type XmasChoice = { area: number; option: number; bundle: string; gift: string };
export type XmasLine = { offer: OfferView; choice: XmasChoice };

export const availableBundles = (offer: OfferView) => offer.bundles?.filter((b) => !b.soldOut) ?? [];
export const firstChoice = (offer: OfferView): XmasChoice => ({ area: 0, option: 0, bundle: availableBundles(offer)[0]?.value ?? "", gift: "" });

/** A problem with the choice that stops the request, or "" when it is complete. */
export function choiceProblem(offer: OfferView, choice: XmasChoice): string {
  if (offer.kind === "bundles" && !availableBundles(offer).length) return "Every bundle is sold out. Please call us.";
  if (offer.gifts && !choice.gift) return "Please choose your travel-size gift.";
  return "";
}

export function describeChoice({ offer, choice }: XmasLine, isMember: boolean): { option: string; price: string } {
  if (offer.kind === "areas" && offer.areas) {
    const row = offer.areas[choice.area];
    return { option: row[0], price: money2(isMember ? row[3] : row[2]) };
  }
  if (offer.kind === "bundles" && offer.bundlePrice) {
    const bundle = availableBundles(offer).find((b) => b.value === choice.bundle);
    return { option: bundle ? bundle.label : "none available", price: money(isMember ? offer.bundlePrice.member : offer.bundlePrice.nonmember) };
  }
  if (offer.kind === "vip") return { option: `new VIP Beauty Bank enrollment${choice.gift ? `, gift: ${choice.gift}` : ""}`, price: "from $159/mo" };
  const option = offer.options![choice.option] ?? offer.options![0];
  return { option: option.label, price: money(isMember ? option.member : option.nonmember) };
}

/** Same special with the same option counts once; two areas or two bundles are two lines. */
export const lineKey = (line: XmasLine) => `${line.offer.day}|${describeChoice(line, false).option}`;

/** The per-special fields saved on a Leads row. */
export function requestItem(line: XmasLine, isMember: boolean) {
  const { option, price } = describeChoice(line, isMember);
  const { offer } = line;
  return {
    Day: offer.day,
    "Offer Code": `XMAS26-D${String(offer.day).padStart(2, "0")}`,
    "Treatment Interest": offer.treatmentInterest,
    Message: `Day ${offer.day} ${offer.title} · option: ${option} · member: ${isMember ? "Y" : "N"} · price shown: ${price}`,
  };
}
