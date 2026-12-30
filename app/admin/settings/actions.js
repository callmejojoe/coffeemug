"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { deleteUnusedImages, settingsImageUrls } from "@/lib/cloudinary";
import { MAX_SLIDES, SOCIAL_PLATFORMS } from "@/lib/constants";
import { imageUrlError } from "@/lib/images";
import { requireAdmin } from "@/lib/require-admin";
import { getAllSettings } from "@/lib/settings";
import {
  DEFAULT_THEME,
  THEME_MODES,
  backgroundProblem,
  parseTheme,
} from "@/lib/theme";

const BAD_LINK = "Must be a full link starting with https:// or http://.";

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isWebUrl(value) {
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

// Returns wa.me format (digits with country code), or null if it isn't one.
function parseWhatsappNumber(value) {
  const digits = value.replace(/[\s()+.-]/g, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

export async function saveSettingsAction(payload) {
  await requireAdmin();

  const fieldErrors = {};

  const values = {
    storeName: text(payload?.storeName),
    tagline: text(payload?.tagline),
    bio: text(payload?.bio),
    logoUrl: text(payload?.logoUrl),
    faviconUrl: text(payload?.faviconUrl),
    location: text(payload?.location),
    hours: text(payload?.hours),
    deliveryInfo: text(payload?.deliveryInfo),
    websiteUrl: text(payload?.websiteUrl),
    contactUrl: text(payload?.contactUrl),
    heroLinkLabel: text(payload?.heroLinkLabel),
    heroLinkUrl: text(payload?.heroLinkUrl),
    whatsappNumber: text(payload?.whatsappNumber),
    socials: {},
    slides: [],
    theme: parseTheme(payload?.theme),
  };

  if (!values.storeName) fieldErrors.storeName = "Store name is required.";

  for (const key of ["logoUrl", "faviconUrl"]) {
    const error = values[key] && imageUrlError(values[key]);
    if (error) fieldErrors[key] = error;
  }

  for (const key of ["websiteUrl", "contactUrl", "heroLinkUrl"]) {
    if (values[key] && !isWebUrl(values[key])) fieldErrors[key] = BAD_LINK;
  }
  if (Boolean(values.heroLinkLabel) !== Boolean(values.heroLinkUrl)) {
    fieldErrors.heroLinkUrl ??=
      "The homepage button needs both a label and a link.";
  }

  if (values.whatsappNumber) {
    const number = parseWhatsappNumber(values.whatsappNumber);
    if (number) {
      values.whatsappNumber = number;
    } else {
      fieldErrors.whatsappNumber =
        "Use the full number with country code, e.g. 2348012345678 (not 0801...).";
    }
  }

  const { theme } = values;
  for (const mode of THEME_MODES) {
    const problem = backgroundProblem(theme[mode].background, mode);
    if (!problem) continue;
    if (theme.visitorToggle || theme.mode === mode) {
      fieldErrors[`${mode}Background`] = problem;
    } else {
      // Not on show, so don't hold up saving over it.
      theme[mode] = DEFAULT_THEME[mode];
    }
  }

  for (const { id } of SOCIAL_PLATFORMS) {
    const url = text(payload?.socials?.[id]);
    if (!url) continue;
    if (!isWebUrl(url)) fieldErrors[id] = BAD_LINK;
    values.socials[id] = url;
  }

  for (const slide of Array.isArray(payload?.slides) ? payload.slides : []) {
    const url = text(slide?.url);
    if (!url) continue;
    const error = imageUrlError(url);
    if (error) fieldErrors.slides = `Slide ${values.slides.length + 1}: ${error}`;
    values.slides.push({
      url,
      alt: text(slide.alt),
      label: text(slide.label),
      caption: text(slide.caption),
    });
  }
  if (values.slides.length > MAX_SLIDES) {
    fieldErrors.slides = `Use at most ${MAX_SLIDES} slides.`;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    const previous = await getAllSettings();
    await db
      .insert(settings)
      .values({ id: 1, ...values })
      .onConflictDoUpdate({
        target: settings.id,
        set: { ...values, updatedAt: new Date() },
      });
    after(() => deleteUnusedImages(settingsImageUrls(previous)));
  } catch (error) {
    console.error("Could not save settings", error);
    return { ok: false, error: "Could not save settings. Try again." };
  }

  updateTag("settings");
  return { ok: true, settings: values };
}
