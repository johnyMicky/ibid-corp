import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isCountryCode } from "@/lib/countries";
import { toE164 } from "@/lib/phone";

// The caller's own client profile, resolved by their signed-in email. The
// service role is used exactly as the rest of the dashboard does, so a profile
// an administrator created for an invited client is still readable by its owner.
const ownProfile = async (context) => {
  const db = context.getBase44().asServiceRole;
  const rows = await db.entities.ClientProfile.filter({ user_email: context.user.email });
  return { db, profile: rows[0] || null };
};

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { profile } = await ownProfile(context);
    return profile;
  });

// Used by the Google onboarding step: stores the residence country (ISO code)
// and the phone number in E.164, and nothing else on the record.
export const completeMyProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      country: z.string().length(2),
      phone: z.string().min(4).max(32),
      full_name: z.string().max(120).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const country = data.country.toUpperCase();
    if (!isCountryCode(country)) {
      throw Object.assign(new Error("Invalid country"), { status: 400 });
    }
    const phone = toE164(data.phone, country);
    if (!phone) {
      throw Object.assign(new Error("Invalid phone number"), { status: 400 });
    }

    const { db, profile } = await ownProfile(context);
    const fullName = profile?.full_name || data.full_name || context.user.full_name || "";

    if (!profile) {
      return db.entities.ClientProfile.create({
        user_email: context.user.email,
        full_name: fullName,
        country,
        phone,
        role: "client",
      });
    }

    return db.entities.ClientProfile.update(profile.id, { country, phone, full_name: fullName });
  });