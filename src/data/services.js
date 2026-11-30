import { Waypoints, Fingerprint, Scale, Gavel } from "lucide-react";

export const SERVICES = [
  {
    slug: "trace",
    name: "Trace",
    icon: Waypoints,
    short:
      "We reconstruct where the money went — through bank rails, brokers, exchanges and on-chain transfers — and identify the custody points where value stopped moving.",
    intro:
      "Tracing is the foundation of every file. Before anyone can be approached, served or prosecuted, the movement of money has to be documented to the standard a court will accept.",
    includes: [
      "Bank and correspondent-rail reconstruction from client statements and disclosure",
      "Broker, PSP and exchange account mapping, including nested and pooled accounts",
      "On-chain clustering and wallet attribution for crypto transfers",
      "A custody timeline showing where value stopped moving, and who held it",
    ],
    deliverable:
      "A tracing report with a chronology, exhibit index and loss schedule, written for counsel rather than for us.",
  },
  {
    slug: "investigation",
    name: "Investigation",
    icon: Fingerprint,
    short:
      "We identify who is behind the scheme: corporate layers, directors, payment processors and the infrastructure the operation runs on.",
    intro:
      "A trace tells you where money went. An investigation tells you who was standing at the other end, and which of them can realistically be pursued.",
    includes: [
      "Corporate registry work across the jurisdictions in the chain",
      "Director, shareholder and nominee-director attribution",
      "Payment processor and merchant account identification",
      "Domain, hosting and platform infrastructure review",
    ],
    deliverable:
      "An attribution file: who controlled each entity, when, and the documents that evidence it.",
  },
  {
    slug: "legal-service",
    name: "Legal service",
    icon: Scale,
    short:
      "A court-ready evidence file: chronology, exhibits, loss schedules and a report that anticipates the challenge it will meet.",
    intro:
      "Evidence is not a bundle of screenshots. It is a structure that survives cross-examination, and it is assembled while the facts are still fresh.",
    includes: [
      "Chronology and exhibit index prepared to filing standard",
      "Per-client loss schedules reconciled to source documents",
      "Expert-style report addressing the obvious counter-arguments",
      "Disclosure requests drafted for counsel to issue",
    ],
    deliverable:
      "A filing-ready evidence file in the format your jurisdiction expects, with a written summary of its weaknesses.",
  },
  {
    slug: "solicitor-service",
    name: "Solicitor service",
    icon: Gavel,
    short:
      "Where recovery needs litigation, we brief and coordinate with solicitors in each jurisdiction and manage the disclosure timetable.",
    intro:
      "We are not a law firm and we do not act as one. What we do is give your solicitor the material, the timetable and the technical translation they need.",
    includes: [
      "Instruction packs and briefings for counsel in each jurisdiction",
      "Coordination of parallel disclosure requests",
      "Technical support through pleadings, witness statements and hearing preparation",
      "A single point of contact for every firm on the file",
    ],
    deliverable:
      "A coordinated litigation support file, with one timetable and one named agent accountable for it.",
  },
];

export const getService = (slug) => SERVICES.find((service) => service.slug === slug);