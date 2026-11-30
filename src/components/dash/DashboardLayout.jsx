import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Settings,
  UserCog,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/AuthContext";
import { LANGUAGES, useI18n } from "@/lib/i18n";
import { getWorkspace, markNotificationRead } from "@/lib/dash-fns";
import { useHeartbeat } from "@/hooks/useHeartbeat";
import { BrandLockup } from "@/components/site/BrandLockup";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { navFor } from "./nav";
import { ErrorState, Loading, formatDateTime } from "./primitives";

export function DashboardLayout({ variant = "client" }) {
  const { t, language, setLanguage } = useI18n();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const fetchWorkspace = useServerFn(getWorkspace);
  const markRead = useServerFn(markNotificationRead);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["workspace"],
    queryFn: () => fetchWorkspace({ data: {} }),
    staleTime: 20000,
  });

  const actor = data?.actor;
  const notifications = data?.notifications || [];
  const unread = data?.counts?.unreadNotifications || 0;
  const nav = navFor(variant, actor?.isAdmin);

  // Authenticated presence: a heartbeat every 30 seconds while the dashboard is open.
  useHeartbeat(Boolean(actor));

  useEffect(() => {
    if (!actor) return;
    if (variant === "staff" && !actor.isStaff) navigate({ to: "/portal" });
    if (variant === "client" && actor.isStaff) navigate({ to: "/admin" });
  }, [actor, variant, navigate]);

  // A client profile still missing its country and phone (typically a first
  // Google sign-in) finishes the short onboarding step before the portal.
  const needsProfile =
    variant === "client" && Boolean(actor) && !actor.isStaff && !actor.isDemo && !(actor.country && actor.phone);

  useEffect(() => {
    if (needsProfile) navigate({ to: "/complete-profile" });
  }, [needsProfile, navigate]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const isActive = (item) => {
    if (item.exact) return location.pathname === item.to;
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
  };

  const openNotification = async (notification) => {
    if (!notification.read) {
      await markRead({ data: { id: notification.id } }).catch(() => null);
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    }
    if (notification.link) navigate({ to: notification.link });
  };

  return (
    <div className="portal-type flex min-h-screen bg-dash-bg">
      {mobileOpen && (
        <button
          type="button"
          aria-label={t("dash.close")}
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-navy/50 lg:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[248px] max-w-[85vw] flex-col bg-dash-navy text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:max-w-none lg:translate-x-0",
          collapsed ? "lg:w-[72px]" : "lg:w-[248px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4">
          <Link to="/" aria-label="IBID-CORP home" className="min-w-0">
            {collapsed ? (
              <span className="grid h-7 w-7 place-items-center rounded-[3px] bg-dash-red text-[12px] font-bold">N</span>
            ) : (
              <BrandLockup size="sm" />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="text-white/60 hover:text-white lg:hidden"
            aria-label={t("dash.close")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 pb-2 pt-4">
          {!collapsed && (
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">
              {variant === "client" ? t("dash.clientArea") : t("dash.staffArea")}
            </p>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-2 pb-4">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                title={item.label || t(item.key)}
                className={cn(
                  "relative mb-0.5 flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[12px] transition-colors",
                  active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white",
                  collapsed && "lg:justify-center",
                )}
              >
                {active && <span className="absolute left-0 top-1.5 h-5 w-[2px] rounded-r bg-dash-red" />}
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label || t(item.key)}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-2">
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className="hidden w-full items-center gap-2 rounded-[3px] px-2.5 py-2 text-[11.5px] text-white/50 transition hover:bg-white/5 hover:text-white lg:flex"
            title={collapsed ? t("dash.expand") : t("dash.collapse")}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            {!collapsed && t("dash.collapse")}
          </button>
          <Link
            to="/"
            className={cn(
              "flex items-center gap-2 rounded-[3px] px-2.5 py-2 text-[11.5px] text-white/50 transition hover:bg-white/5 hover:text-white",
              collapsed && "lg:justify-center",
            )}
          >
            <LogOut className="h-4 w-4 rotate-180" aria-hidden="true" />
            {!collapsed && t("dash.backToSite")}
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-dash-line bg-white px-3 lg:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="grid h-8 w-8 place-items-center rounded-[3px] text-navy/60 hover:bg-navy/5 lg:hidden"
            aria-label={t("dash.expand")}
          >
            <Menu className="h-4 w-4" />
          </button>

          <p className="hidden text-[11px] font-medium text-navy/45 sm:block">
            {variant === "client" ? t("dash.clientArea") : t("dash.staffArea")}
          </p>

          <div className="ml-auto flex items-center gap-1.5">
            <div className="mr-1 flex items-center rounded-[3px] border border-dash-line">
              {LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  className={cn(
                    "px-2 py-[5px] text-[10px] font-semibold tracking-[0.08em] transition",
                    language === item.code
                      ? "bg-dash-navy text-white"
                      : "text-navy/45 hover:text-navy",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="relative grid h-8 w-8 place-items-center rounded-[3px] text-navy/60 hover:bg-navy/5"
                  aria-label={t("dash.notifications")}
                >
                  <Bell className="h-4 w-4" />
                  {unread > 0 && (
                    <span className="absolute right-1 top-1 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-dash-red px-1 text-[8px] font-bold text-white">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[min(320px,calc(100vw-2rem))]">
                <DropdownMenuLabel className="text-[11px] uppercase tracking-[0.12em] text-navy/40">
                  {t("dash.notifications")}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length === 0 && (
                  <p className="px-2 py-4 text-center text-[11.5px] text-navy/45">{t("dash.noNotifications")}</p>
                )}
                {notifications.map((item) => (
                  <DropdownMenuItem
                    key={item.id}
                    onClick={() => openNotification(item)}
                    className="flex flex-col items-start gap-0.5 py-2"
                  >
                    <span className="flex w-full items-center gap-2 text-[12px] font-medium text-navy">
                      {item.title}
                      {!item.read && <span className="h-1.5 w-1.5 rounded-full bg-dash-red" />}
                    </span>
                    <span className="line-clamp-2 text-[10.5px] text-navy/50">{item.body}</span>
                    <span className="text-[9.5px] text-navy/35">{formatDateTime(item.created_date)}</span>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link
                    to={variant === "client" ? "/portal/notifications" : "/admin/notifications"}
                    className="justify-center text-[11.5px] font-medium text-dash-red"
                  >
                    {t("dash.viewAll")}
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-[3px] py-1 pl-1 pr-2 hover:bg-navy/5"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-dash-navy text-[11px] font-semibold text-white">
                    {String(actor?.name || "?").trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block max-w-[150px] truncate text-[11.5px] font-medium text-navy">
                      {actor?.name || t("dash.loading")}
                    </span>
                    <span className="block text-[9.5px] uppercase tracking-[0.1em] text-navy/40">
                      {actor ? t(`role.${actor.role}`) : ""}
                    </span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[230px]">
                <DropdownMenuLabel>
                  <span className="block text-[12px] font-medium text-navy">{actor?.name}</span>
                  <span className="block truncate text-[10.5px] font-normal text-navy/45">{actor?.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to={variant === "client" ? "/portal/profile" : "/admin/settings"} className="gap-2">
                    {variant === "client" ? <UserCog className="h-3.5 w-3.5" /> : <Settings className="h-3.5 w-3.5" />}
                    {variant === "client" ? t("dash.profile") : t("dash.settings")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => logout()} className="gap-2 text-dash-red">
                  <LogOut className="h-3.5 w-3.5" />
                  {t("dash.logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden px-3 py-5 sm:px-5 lg:px-7 lg:py-7">
          {isLoading && (
            <div className="mx-auto max-w-[1180px]">
              <Loading rows={4} />
            </div>
          )}
          {isError && (
            <div className="mx-auto max-w-[1180px] rounded-[4px] border border-dash-line bg-white">
              <ErrorState onRetry={() => refetch()} />
            </div>
          )}
          {!isLoading && !isError && (
            <div className="mx-auto max-w-[1180px]">
              {actor?.status === "suspended" && (
                <div className="mb-5 rounded-[3px] border border-red-200 bg-red-50 px-4 py-3 text-[11.5px] text-red-700">
                  {t("dash.suspendedNotice")}
                </div>
              )}
              <Outlet />
            </div>
          )}
        </main>

        <footer className="border-t border-dash-line px-5 py-4 text-center text-[9.5px] uppercase tracking-[0.16em] text-navy/30">
          © 2026 IBID-CORP
        </footer>
      </div>
    </div>
  );
}