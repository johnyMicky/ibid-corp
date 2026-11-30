import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { toE164 } from "@/lib/phone";

const LANGUAGE_OPTIONS = [
  "English",
  "French",
  "German",
  "Spanish",
  "Italian",
  "Dutch",
  "Arabic",
  "Mandarin",
  "Other",
];

const AREAS = ["Trace", "Investigation", "Legal service", "Solicitor service", "Not sure yet"];

const CALL_TIMES = [
  "Morning (09:00–12:00)",
  "Afternoon (12:00–17:00)",
  "Evening (17:00–20:00)",
  "Any time",
];

const EMPTY_FORM = {
  full_name: "",
  email: "",
  phone: "",
  country: "",
  language: "",
  area: "",
  amount_lost: "",
  best_time: "",
  message: "",
  consent: false,
};

const inputClass =
  "h-9 w-full rounded-[3px] border border-input bg-white px-2.5 text-[12.5px] text-navy transition-colors placeholder:text-navy/25 focus:border-slate-900/45 focus:outline-none focus:ring-2 focus:ring-slate-900/5";

function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
        {label}
        {required && <span className="text-brand"> *</span>}
      </span>
      {children}
    </label>
  );
}

export function ClaimForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("");

  // Picking the country the client lives in also sets the dialing code; the
  // phone field can still be pointed at another country on its own.
  const setCountry = (code) => {
    setForm((current) => ({ ...current, country: code }));
    setPhoneCountry(code);
  };

  const update = (key) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.full_name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please complete your name, email and a short description of the matter.");
      return;
    }
    if (!form.consent) {
      setError("Please confirm we may contact you about this enquiry.");
      return;
    }

    const phoneValue = form.phone.trim() ? toE164(form.phone, phoneCountry || form.country) : "";
    if (form.phone.trim() && !phoneValue) {
      setError("Enter a valid phone number for the selected country.");
      return;
    }

    setStatus("sending");
    const newReference = `NR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      await base44.entities.Enquiry.create({
        ...form,
        phone: phoneValue,
        reference: newReference,
        status: "new",
        // The public form runs in test mode until onboarding is signed off:
        // every submission is labelled as a demonstration record.
        is_demo: true,
      });
      setReference(newReference);
      setStatus("sent");
    } catch (submitError) {
      setStatus("idle");
      setError("We could not send your enquiry. Please try again in a moment.");
    }
  }

  if (status === "sent") {
    return (
      <div className="rounded-[4px] bg-white p-7 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.55)]">
        <span className="grid h-10 w-10 place-items-center rounded-[3px] bg-brand/10">
          <Check className="h-5 w-5 text-brand" strokeWidth={2.5} />
        </span>
        <h2 className="mt-5 font-heading text-[24px] leading-tight text-navy">Enquiry received</h2>
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-navy/60">
          Your reference is <span className="font-semibold text-navy">{reference}</span>. A case
          agent will review what you have sent and come back within five business days with what we
          can trace and what it would cost.
        </p>
        <p className="mt-4 border-t border-border pt-4 text-[11px] leading-relaxed text-navy/45">
          We never ask for passwords, card PINs, one-time codes or wallet seed phrases. Please do
          not send them.
        </p>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setPhoneCountry("");
            setStatus("idle");
            setReference("");
          }}
          className="mt-5 text-[12px] font-medium text-brand hover:underline"
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <div
      id="claim"
      className="scroll-mt-24 rounded-[4px] bg-white p-6 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.55)] lg:p-7"
    >
      <h2 className="font-heading text-[26px] leading-none text-navy">Start your claim</h2>
      <p className="mt-2 text-[11.5px] leading-relaxed text-navy/55">
        No obligation and no upfront cost. Reviewed by a case agent within five business days.
      </p>

      <form onSubmit={handleSubmit} className="mt-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Full name" required>
            <input
              className={inputClass}
              value={form.full_name}
              onChange={update("full_name")}
              autoComplete="name"
            />
          </Field>
          <Field label="Email" required>
            <input
              className={inputClass}
              type="email"
              value={form.email}
              onChange={update("email")}
              autoComplete="email"
            />
          </Field>
          <Field label="Country you live in">
            <CountrySelect
              value={form.country}
              onChange={setCountry}
              placeholder="Select your country"
              searchPlaceholder="Search country, code or dialing code"
              emptyLabel="No country matches that search."
              compact
            />
          </Field>
          <Field label="Phone number">
            <PhoneInput
              country={phoneCountry || form.country}
              phone={form.phone}
              onCountryChange={setPhoneCountry}
              onPhoneChange={(value) => setForm((current) => ({ ...current, phone: value }))}
              compact
            />
          </Field>
          <Field label="Language you speak">
            <select className={inputClass} value={form.language} onChange={update("language")}>
              <option value="">Select</option>
              {LANGUAGE_OPTIONS.map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Area you need">
            <select className={inputClass} value={form.area} onChange={update("area")}>
              <option value="">Select</option>
              {AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Approximate amount lost">
            <input
              className={inputClass}
              value={form.amount_lost}
              onChange={update("amount_lost")}
              placeholder="e.g. £48,000"
            />
          </Field>
          <Field label="Best time to call">
            <select className={inputClass} value={form.best_time} onChange={update("best_time")}>
              <option value="">Select</option>
              {CALL_TIMES.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-[3px] bg-surface px-3 py-2.5">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[2px] bg-navy text-[8px] font-semibold tracking-[0.06em] text-white">
            UK
          </span>
          <div className="leading-tight">
            <p className="text-[8.5px] font-medium uppercase tracking-[0.14em] text-navy/40">
              Your file will be handled by
            </p>
            <p className="mt-1 text-[11.5px] font-medium text-navy">London, United Kingdom</p>
            <p className="text-[10.5px] text-navy/50">We answer in your language.</p>
          </div>
        </div>

        <div className="mt-3.5">
          <Field label="What are you contacting us regarding?" required>
            <textarea
              className="min-h-[74px] w-full resize-y rounded-[3px] border border-input bg-white px-2.5 py-2 text-[12.5px] leading-relaxed text-navy placeholder:text-navy/25 focus:border-slate-900/45 focus:outline-none focus:ring-2 focus:ring-slate-900/5"
              value={form.message}
              onChange={update("message")}
              placeholder="Which platform, when you invested, and what you have kept."
            />
          </Field>
        </div>

        <label className="mt-3 flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={form.consent}
            onChange={update("consent")}
            className="mt-[2px] h-3.5 w-3.5 shrink-0 cursor-pointer accent-[hsl(var(--brand))]"
          />
          <span className="text-[10px] leading-[1.6] text-navy/50">
            I accept that IBID-CORP may contact me about this enquiry, and keep me informed of
            research updates. We never pass your details to third parties.
          </span>
        </label>

        {error && <p className="mt-3 text-[11px] leading-relaxed text-brand">{error}</p>}

        <button
          type="submit"
          disabled={status === "sending"}
          className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-[3px] bg-brand text-[12.5px] font-medium text-white transition hover:brightness-95 disabled:opacity-60"
        >
          {status === "sending" ? "Sending…" : "Start your claim"}
          {status !== "sending" && <ArrowRight className="h-3.5 w-3.5" />}
        </button>

        <p className="mt-2.5 text-center text-[9.5px] leading-relaxed text-navy/40">
          Never send passwords, card PINs, one-time codes or wallet seed phrases.
        </p>
      </form>
    </div>
  );
}