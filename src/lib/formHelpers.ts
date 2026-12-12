import type { SiteSetting } from "@/types";

/** Converts null/undefined to "" so controlled inputs never receive null. */
export function toInputString(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val);
}

/** Trims string; returns undefined when empty/null/undefined (omit in payload). */
export function toOptionalString(val: unknown): string | undefined {
  if (val === null || val === undefined) return undefined;
  const trimmed = String(val).trim();
  return trimmed === "" ? undefined : trimmed;
}

/** Trims string; returns null when empty/null (clears nullable DB column). */
export function toNullableString(val: unknown): string | null | undefined {
  if (val === undefined) return undefined;
  if (val === null) return null;
  const trimmed = String(val).trim();
  return trimmed === "" ? null : trimmed;
}

/** Parses optional integer; returns undefined if empty/invalid. */
export function toOptionalInt(val: unknown): number | undefined {
  if (val === null || val === undefined || val === "") return undefined;
  const n = Number(String(val).trim());
  return Number.isFinite(n) ? Math.trunc(n) : undefined;
}

/** Parses nullable integer; returns null if empty/null. */
export function toNullableInt(val: unknown): number | null | undefined {
  if (val === undefined) return undefined;
  if (val === null || val === "") return null;
  const n = Number(String(val).trim());
  return Number.isFinite(n) ? Math.trunc(n) : undefined;
}

/** Converts ISO date/Date to YYYY-MM-DD for <input type="date"> or "". */
export function toDateInputValue(
  val: string | Date | null | undefined,
): string {
  if (!val) return "";
  const d = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export interface SiteSettingFormValues {
  shopName: string;
  shopNameEn: string;
  tagline: string;
  taglineEn: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  addressEn: string;
  facebookUrl: string;
  youtubeUrl: string;
  bkashNumber: string;
  bkashAccountType: "Personal" | "Merchant" | "Agent";
  bkashInstructions: string;
  bkashInstructionsEn: string;
  codNote: string;
  codNoteEn: string;
  announcementText: string;
  announcementTextEn: string;
  announcementActive: boolean;
  footerText: string;
  footerTextEn: string;
  freeDeliveryThreshold: string;
  lowStockThreshold: string;
  giftWrapEnabled: boolean;
  giftWrapFee: string;
  giftWrapLabelBn: string;
  giftWrapLabelEn: string;
}

export function siteSettingToFormValues(
  s?: Partial<SiteSetting> | null,
): SiteSettingFormValues {
  return {
    shopName: toInputString(s?.shopName ?? "Mishtibag"),
    shopNameEn: toInputString(s?.shopNameEn),
    tagline: toInputString(s?.tagline),
    taglineEn: toInputString(s?.taglineEn),
    phone: toInputString(s?.phone),
    whatsapp: toInputString(s?.whatsapp),
    email: toInputString(s?.email),
    address: toInputString(s?.address),
    addressEn: toInputString(s?.addressEn),
    facebookUrl: toInputString(s?.facebookUrl),
    youtubeUrl: toInputString(s?.youtubeUrl),
    bkashNumber: toInputString(s?.bkashNumber),
    bkashAccountType:
      s?.bkashAccountType === "Merchant" || s?.bkashAccountType === "Agent"
        ? s.bkashAccountType
        : "Personal",
    bkashInstructions: toInputString(s?.bkashInstructions),
    bkashInstructionsEn: toInputString(s?.bkashInstructionsEn),
    codNote: toInputString(s?.codNote),
    codNoteEn: toInputString(s?.codNoteEn),
    announcementText: toInputString(s?.announcementText),
    announcementTextEn: toInputString(s?.announcementTextEn),
    announcementActive: Boolean(s?.announcementActive ?? true),
    footerText: toInputString(s?.footerText),
    footerTextEn: toInputString(s?.footerTextEn),
    freeDeliveryThreshold: String(s?.freeDeliveryThreshold ?? 0),
    lowStockThreshold: String(s?.lowStockThreshold ?? 10),
    giftWrapEnabled: Boolean(s?.giftWrapEnabled ?? false),
    giftWrapFee: String(s?.giftWrapFee ?? 50),
    giftWrapLabelBn: toInputString(s?.giftWrapLabelBn ?? "গিফট র‍্যাপিং"),
    giftWrapLabelEn: toInputString(s?.giftWrapLabelEn ?? "Gift Wrapping"),
  };
}

export function siteSettingToApiPayload(
  form: SiteSettingFormValues,
): Partial<SiteSetting> {
  return {
    shopName: toOptionalString(form.shopName) ?? "Mishtibag",
    shopNameEn: toNullableString(form.shopNameEn),
    tagline: form.tagline.trim(),
    taglineEn: toNullableString(form.taglineEn),
    phone: form.phone.trim(),
    whatsapp: form.whatsapp.trim(),
    email: form.email.trim(),
    address: form.address.trim(),
    addressEn: toNullableString(form.addressEn),
    facebookUrl: form.facebookUrl.trim(),
    youtubeUrl: form.youtubeUrl.trim(),
    bkashNumber: form.bkashNumber.trim(),
    bkashAccountType: form.bkashAccountType,
    bkashInstructions: form.bkashInstructions.trim(),
    bkashInstructionsEn: toNullableString(form.bkashInstructionsEn),
    codNote: form.codNote.trim(),
    codNoteEn: toNullableString(form.codNoteEn),
    announcementText: form.announcementText.trim(),
    announcementTextEn: toNullableString(form.announcementTextEn),
    announcementActive: form.announcementActive,
    footerText: form.footerText.trim(),
    footerTextEn: toNullableString(form.footerTextEn),
    freeDeliveryThreshold: toOptionalInt(form.freeDeliveryThreshold) ?? 0,
    lowStockThreshold: Math.max(1, toOptionalInt(form.lowStockThreshold) ?? 10),
    giftWrapEnabled: form.giftWrapEnabled,
    giftWrapFee: Math.max(0, toOptionalInt(form.giftWrapFee) ?? 50),
    giftWrapLabelBn: toOptionalString(form.giftWrapLabelBn) ?? "গিফট র‍্যাপিং",
    giftWrapLabelEn: toOptionalString(form.giftWrapLabelEn) ?? "Gift Wrapping",
  };
}
