import {
  ArrowDownUp,
  BarChart3,
  FileText,
  FolderOpen,
  History,
  Inbox,
  Landmark,
  LayoutDashboard,
  MessageSquare,
  Repeat,
  Send,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";

export const CLIENT_NAV = [
  { key: "dash.overview", to: "/portal", icon: LayoutDashboard, exact: true },
  { key: "lk.navAccounts", to: "/portal/accounts", icon: Wallet },
  { key: "ex.nav", to: "/portal/exchange", icon: Repeat },
  { key: "fx.nav", to: "/portal/exchange-fiat", icon: Landmark },
  { key: "lk.navLinked", to: "/portal/linked", icon: Landmark },
  { key: "lk.navTransfers", to: "/portal/transfers", icon: ArrowDownUp },
  { key: "lk.navTransactions", to: "/portal/crypto-history", icon: History },
  { key: "dash.myCases", to: "/portal/cases", icon: FolderOpen },
  { key: "dash.documents", to: "/portal/documents", icon: FileText },
  { key: "dash.messages", to: "/portal/messages", icon: MessageSquare },
  { key: "submissions.title", to: "/portal/submissions", icon: Send },
  { key: "dash.profile", to: "/portal/profile", icon: UserCog },
];

// The staff area starts from two entries only; further sections are added back
// here one at a time.
export const STAFF_NAV = [
  { key: "dash.overview", to: "/admin", icon: LayoutDashboard, exact: true },
  { key: "crm.nav", label: "CRM", to: "/admin/clients", icon: Users },
  { key: "submissions.title", to: "/admin/submissions", icon: Inbox, admin: true },
  { key: "nav.balanceRequests", label: "Balance requests", to: "/admin/balance-requests", icon: ArrowDownUp, admin: true },
  { key: "um.nav", to: "/admin/users", icon: UserCog, admin: true },
];

export const ADMIN_EXTRA = [{ key: "dash.overview", to: "/admin", icon: BarChart3 }];

export const navFor = (variant, isAdmin) =>
  variant === "client" ? CLIENT_NAV : STAFF_NAV.filter((item) => isAdmin || !item.admin);
