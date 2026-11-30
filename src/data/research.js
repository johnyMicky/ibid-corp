export const RESEARCH_TOPICS = ["All", "Trace", "Investigation", "Legal evidence", "Practice note"];

export const RESEARCH_REPORTS = [
  {
    slug: "tracing-deposits-through-nested-payment-processors",
    title: "Tracing client deposits through nested payment processors",
    topic: "Trace",
    jurisdiction: "UK · EU",
    date: "12 Nov 2026",
    pages: 24,
    summary:
      "How funds move through nested merchant accounts, and the three records that most often break the chain.",
    body: [
      "Nested payment processing hides the merchant of record behind an aggregator. For a claimant, the practical question is not who processed the card, but which entity held the balance on the date the scheme stopped paying out. This note sets out how we reconstruct that position from acquirer settlement files, chargeback records and bank disclosure.",
      "In the matters reviewed for this paper, the chain broke at the same point in nine of eleven cases: a pooled settlement account with no client-level ledger. We describe the disclosure wording that has produced usable records in England and Germany, and the timetable that realistically applies.",
    ],
  },
  {
    slug: "when-a-broker-is-a-shell",
    title: "When a broker is a shell: corporate layering in Cyprus and the UAE",
    topic: "Investigation",
    jurisdiction: "Cyprus · UAE",
    date: "29 Oct 2026",
    pages: 31,
    summary:
      "Registry patterns that distinguish a licensed broker from a front company using a licence number as a costume.",
    body: [
      "A cloned licence is easy to check and still widely missed. This paper sets out the registry, domain and payment-side signals we test before treating any broker as a real counterparty, and the point at which those signals justify a freezing application.",
      "We also examine the nominee director problem: in the files reviewed, the same six individuals appeared across forty-one companies, none of them trading. The paper explains how that pattern is evidenced without relying on a single jurisdiction's cooperation.",
    ],
  },
  {
    slug: "on-chain-evidence-in-english-proceedings",
    title: "Admissibility of on-chain evidence in English civil proceedings",
    topic: "Legal evidence",
    jurisdiction: "England & Wales",
    date: "14 Oct 2026",
    pages: 18,
    summary:
      "What a court needs beyond a block explorer screenshot, and how to preserve the chain from the first day.",
    body: [
      "Blockchain data is not self-proving. What has persuaded courts is a documented method: the source node, the query, the timestamp and the person who ran it. This note describes the preservation steps we take on day one so that a later exhibit is not challenged on authenticity.",
      "It also covers the limits. Clustering identifies probable control, not ownership, and a report that blurs the two gives opposing counsel an easy opening. We set out the language we use instead.",
    ],
  },
  {
    slug: "why-contingency-models-fail-claimants",
    title: "Fixed fees: why contingency models fail claimants",
    topic: "Practice note",
    jurisdiction: "Global",
    date: "30 Sep 2026",
    pages: 12,
    summary:
      "A percentage of recovery creates an incentive to take only the cases that were already likely to settle.",
    body: [
      "Contingency pricing looks generous and behaves selectively. Where a firm is paid only on recovery, the rational case mix excludes exactly the matters that need investigation most: those where the trail is unclear at intake.",
      "This practice note explains our fixed-fee structure, what it includes, and why we publish findings that end a matter rather than extend it.",
    ],
  },
  {
    slug: "forex-clone-networks-settlement-layer",
    title: "Forex clone networks: the settlement layer problem",
    topic: "Trace",
    jurisdiction: "Global",
    date: "12 Sep 2026",
    pages: 27,
    summary:
      "Dozens of brands, one settlement layer. Why tracing the layer matters more than naming the brands.",
    body: [
      "Clone networks are cheap to build and cheap to abandon. The durable asset is the settlement layer: the bank accounts and processors that convert client deposits into something the operators can spend.",
      "Across six networks reviewed here, 82 per cent of deposits reached four processors. The paper sets out how we evidence that concentration and how counsel has used it in freezing applications.",
    ],
  },
  {
    slug: "freezing-orders-across-borders",
    title: "Freezing orders across borders: a practical timetable",
    topic: "Legal evidence",
    jurisdiction: "EU",
    date: "21 Aug 2026",
    pages: 22,
    summary:
      "What can realistically be frozen, in what order, and how long each step actually takes.",
    body: [
      "Speed matters more than completeness in the first seventy-two hours. This paper sets out the sequence we recommend: preservation letters, bank holds, then the formal application, with the evidence each step needs.",
      "It also describes what a freezing order does not do, which is recover anything. Recovery follows the trace, and the trace has to be right.",
    ],
  },
  {
    slug: "crypto-exchange-insolvency-what-depositors-can-prove",
    title: "Crypto exchange insolvency: what depositors can prove",
    topic: "Investigation",
    jurisdiction: "Global",
    date: "07 Aug 2026",
    pages: 29,
    summary:
      "Commingled wallets, missing ledgers and the evidence that still establishes a client's position.",
    body: [
      "When an exchange fails, the ledger is the case. Depositors who can produce a consistent account history, matched to on-chain movements, are in a materially stronger position than those relying on platform screenshots.",
      "This paper describes the reconstruction method we use, including the treatment of internal transfers, promotional balances and withdrawals to third parties.",
    ],
  },
  {
    slug: "loss-schedules-that-survive-cross-examination",
    title: "Loss schedules that survive cross-examination",
    topic: "Legal evidence",
    jurisdiction: "England & Wales",
    date: "19 Jul 2026",
    pages: 16,
    summary:
      "A loss schedule is a factual document. Most are drafted as advocacy, and it shows under questioning.",
    body: [
      "The most common failure in a loss schedule is aggregation without reconciliation: a total that cannot be tied back to individual payments. This note shows the column structure we use and why each line carries its own source reference.",
      "It also covers the awkward items, such as partial withdrawals, chargebacks and third-party funding, which are better disclosed early than discovered later.",
    ],
  },
];