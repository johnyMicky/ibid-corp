import { base44 } from "@/api/base44Client";

/**
 * The client profile that backs a dashboard: created on first successful
 * registration or first Google sign-in, then reused. `role` is "client" by
 * default — public sign-up can never produce an agent or an administrator.
 */
export async function ensureClientProfile(user, details = {}) {
  if (!user?.email) return null;

  const country = details.country || "";
  const phone = details.phone || "";
  const existing = await base44.entities.ClientProfile.filter({ user_email: user.email });

  if (existing.length > 0) {
    const profile = existing[0];
    // Only ever fills a missing value: a profile that already has them is left alone.
    const patch = {};
    if (country && !profile.country) patch.country = country;
    if (phone && !profile.phone) patch.phone = phone;
    if (Object.keys(patch).length === 0) return profile;
    return base44.entities.ClientProfile.update(profile.id, patch).catch(() => profile);
  }

  return base44.entities.ClientProfile.create({
    user_email: user.email,
    full_name: details.full_name || user.full_name || "",
    role: user.role === "admin" ? "admin" : "client",
    ...(country ? { country } : {}),
    ...(phone ? { phone } : {}),
  });
}