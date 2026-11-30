import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/site/PageHeader";

export const Route = createFileRoute("/_site/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — IBID-CORP" },
      { name: "description", content: "What we collect, why, and how long we keep it." },
    ],
  }),
  component: PrivacyPage,
});

const SECTIONS = [
  {
    heading: "What we collect",
    body: "When you submit an enquiry we collect the name, email address, phone number, country, language, service area, approximate loss and the description you provide. When you register for the client portal we collect your name and email address, and the authentication provider returns a verified email address.",
  },
  {
    heading: "Why we hold it",
    body: "We use enquiry details to assess your matter and reply within five business days. Portal details are used to give you access to your own file. We do not sell data, and we do not pass it to third parties for marketing.",
  },
  {
    heading: "Who can see a file",
    body: "Your file is visible to the agent handling it and to the practice administrators who support that agent. Access is enforced at the database level: a client account can only read records created for it. Administrators never have access to your password.",
  },
  {
    heading: "Authentication",
    body: "Passwords are handled by the platform's authentication service and are never stored or visible to us. Signing in with Google shares your verified name and email address with us; no Google password is ever requested or received.",
  },
  {
    heading: "Retention",
    body: "Enquiry records are kept while a matter is open and for the period required by our professional obligations afterwards. You can ask for an enquiry to be deleted at any time by contacting the practice.",
  },
  {
    heading: "Your rights",
    body: "You may request a copy of the data we hold about you, ask for corrections, or ask for deletion where no legal obligation requires us to keep it. Send the request through the enquiry form on this site and it reaches the same team.",
  },
];

function PrivacyPage() {
  return (
    <>
      <PageHeader
        label="Legal"
        title="Privacy Policy"
        intro="What we collect, why we hold it, and who inside the practice can see it."
      />
      <section className="bg-white py-14 lg:py-16">
        <div className="mx-auto max-w-[760px] px-6 lg:px-10">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-navy/35">
            Last updated 26 November 2026
          </p>
          <div className="mt-8 divide-y divide-border border-t border-border">
            {SECTIONS.map((section) => (
              <div key={section.heading} className="py-6">
                <h2 className="font-heading text-[21px] leading-snug text-navy">{section.heading}</h2>
                <p className="mt-2.5 text-[13px] leading-[1.8] text-navy/60">{section.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}