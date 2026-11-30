import {
  Activity,
  ArrowDownUp,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  Coins,
  Eye,
  FileText,
  FolderOpen,
  Globe,
  History,
  Inbox,
  Landmark,
  LayoutDashboard,
  MessageSquare,
  Repeat,
  ScrollText,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  UsersRound,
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
  { key: "dash.profile", to: "/portal/profile", icon: UserCog },
];

export const STAFF_NAV = [
  { key: "dash.overview", to: "/admin", icon: LayoutDashboard, exact: true },
  { key: "dash.enquiries", to: "/admin/enquiries", icon: Inbox, admin: true },
  { key: "dash.clients", to: "/admin/clients", icon: Users, admin: true },
  { key: "bk.navAdmin", to: "/admin/bank-requests", icon: Landmark, admin: true },
  { key: "pv.nav", to: "/client-preview", icon: Eye },
  { key: "act.title", to: "/admin/activity", icon: Activity, admin: true },
  { key: "dash.cases", to: "/admin/cases", icon: ClipboardList },
  { key: "dash.tracing", to: "/admin/tracing", icon: ArrowLeftRight },
  { key: "val.title", to: "/admin/valuation", icon: Coins },
  { key: "cr.researchHistoryNav", to: "/admin/crypto-history", icon: History },
  { key: "dash.documents", to: "/admin/documents", icon: FileText },
  { key: "dash.messages", to: "/admin/messages", icon: MessageSquare },
  { key: "dash.notifications", to: "/admin/notifications", icon: Bell },
  { key: "dash.staff", to: "/admin/staff", icon: ShieldCheck, admin: true },
  { key: "dash.cms", to: "/admin/cms", icon: Globe, admin: true },
  { key: "dash.branches", to: "/admin/branches", icon: Building2, admin: true },
  { key: "dash.team", to: "/admin/team", icon: UsersRound, admin: true },
  { key: "dash.audit", to: "/admin/audit", icon: ScrollText, admin: true },
  { key: "demo.title", to: "/admin/demo-wallet", icon: Wallet, admin: true },
  { key: "dash.settings", to: "/admin/settings", icon: Settings, admin: true },
];

export const ADMIN_EXTRA = [{ key: "dash.overview", to: "/admin", icon: BarChart3 }];

export const navFor = (variant, isAdmin) =>
  variant === "client" ? CLIENT_NAV : STAFF_NAV.filter((item) => isAdmin || !item.admin);