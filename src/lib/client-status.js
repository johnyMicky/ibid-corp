// The desk's follow-up statuses. Call attempts are recorded in order: VM1 before
// VM2, NA1 before NA2, and some outcomes only count once a comment is written.
export const CLIENT_STATUSES = [
  { value: "new", label: "dash.csNew", tone: "gray" },
  { value: "vm1", label: "dash.csVm1", tone: "blue" },
  { value: "vm2", label: "dash.csVm2", tone: "blue" },
  { value: "vm3", label: "dash.csVm3", tone: "blue" },
  { value: "na1", label: "dash.csNa1", tone: "gray" },
  { value: "na2", label: "dash.csNa2", tone: "gray" },
  { value: "na3", label: "dash.csNa3", tone: "gray" },
  { value: "interested", label: "dash.csInterested", tone: "green" },
  { value: "call_back", label: "dash.csCallBack", tone: "yellow" },
  { value: "working", label: "dash.csWorking", tone: "purple" },
  { value: "ftd", label: "dash.csFtd", tone: "green" },
  { value: "hp", label: "dash.csHp", tone: "green" },
  { value: "lp", label: "dash.csLp", tone: "yellow" },
  { value: "np", label: "dash.csNp", tone: "red" },
  { value: "not_interested", label: "dash.csNotInterested", tone: "red" },
  { value: "hu", label: "dash.csHu", tone: "gray" },
  // Set automatically while a screenshot-backed outcome waits for confirmation.
  { value: "checking", label: "dash.csChecking", tone: "yellow" },
];

export const AWAITING_REVIEW = "checking";

export const STATUS_PREREQUISITE = {
  vm2: "vm1",
  vm3: "vm2",
  na2: "na1",
  na3: "na2",
};

const COMMENT_REQUIRED = ["interested", "working", "call_back"];

export const needsComment = (status) => COMMENT_REQUIRED.includes(status);

export const needsCallback = (status) => status === "call_back";

// These outcomes are only recorded with a screenshot that shows the balance.
const EVIDENCE_REQUIRED = ["lp", "hp", "np"];

export const needsEvidence = (status) => EVIDENCE_REQUIRED.includes(status);

// A callback is a moment on the desk's own clock, so it is shown in local time
// rather than the UTC dates used for record timestamps.
export const formatCallback = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const statusLabel = (t, value) => {
  const item = CLIENT_STATUSES.find((entry) => entry.value === value);
  return item ? t(item.label) : t("dash.csNew");
};