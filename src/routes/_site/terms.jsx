import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/site/PageHeader";

export const Route = createFileRoute("/_site/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — IBID-CORP" },
      { name: "description", content: "The terms that apply to enquiries and client engagements." },
    ],
  }),
  component: TermsPage,
});

const SECTIONS = [
  {
    heading: "What we are",
    body: "IBID-CORP is an independent research practice. We are not a law firm, a regulated financial adviser or a payment institution. We never hold, receive or transfer client funds, and nothing on this site is legal or financial advice.",
  },
  {
    heading: "Enquiries and assessment",
    body: "An enquiry is not an engagement. Every matter begins with a written assessment of what can be evidenced, what it would cost and what we would need from you. No work starts, and no fee is due, before that scope is agreed in writing.",
  },
  {
    heading: "Fees",
    body: "Fees are fixed and agreed in the scope. We do not take a percentage of any recovery, and we do not charge for the initial assessment. Where a matter cannot proceed, we say so and the file closes.",
  },
  {
    heading: "Your responsibilities",
    body: "You confirm that the information and documents you provide are accurate to the best of your knowledge, and that you are entitled to share them. We never ask for bank passwords, card PINs, one-time codes or wallet seed phrases, and you should never send them.",
  },
  {
    heading: "No guarantee of outcome",
    body: "We promise a documented finding, including when the finding is that funds cannot be traced. No recovery, timeline or court outcome is guaranteed by us or by anyone acting with us.",
  },
  {
    heading: "Client accounts",
    body: "Client portal accounts are personal. Access is granted to the named client and to the agent handling the file. Accounts created through public registration are client accounts only and never carry administrative rights.",
  },
];

function TermsPage() {
  return (
    <>
      <PageHeader
        label="Legal"
        title="Terms of Service"
        intro="The basis on which we accept enquiries and carry out research work."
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