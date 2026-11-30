import { Link } from "@tanstack/react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, LayoutDashboard, LogOut, Settings } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";

const initialsOf = (user) => {
  const source = user?.full_name?.trim() || user?.email || "";
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  return (parts[0]?.[0] || "N").concat(parts[1]?.[0] || "").toUpperCase();
};

export function AccountMenu() {
  const { user, logout } = useAuth();
  const { t } = useI18n();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-1.5 rounded-[3px] border border-white/25 py-1 pl-1 pr-2 text-[12px] text-white/90 transition-colors hover:border-white/50 hover:bg-white/5"
          aria-label={t("nav.account")}
        >
          <span className="grid h-6 w-6 place-items-center rounded-[2px] bg-brand text-[9px] font-semibold text-white">
            {initialsOf(user)}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-white/50" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-[4px]">
        <DropdownMenuLabel className="py-2">
          <span className="block truncate text-[12.5px] font-medium text-navy">
            {user?.full_name || t("nav.account")}
          </span>
          <span className="mt-0.5 block truncate text-[10.5px] font-normal text-navy/45">
            {user?.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/dashboard" className="cursor-pointer text-[12.5px]">
            <LayoutDashboard className="mr-2 h-3.5 w-3.5 text-navy/40" />
            {t("nav.dashboard")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/settings" className="cursor-pointer text-[12.5px]">
            <Settings className="mr-2 h-3.5 w-3.5 text-navy/40" />
            {t("nav.settings")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => logout()}
          className="cursor-pointer text-[12.5px] text-brand focus:text-brand"
        >
          <LogOut className="mr-2 h-3.5 w-3.5" />
          {t("nav.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}