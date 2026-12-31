"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import OcsLogo from "../OcsLogo";
import {
  LayoutDashboard,
  Ticket,
  Building2,
  UsersRound,
  BookOpen,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  LogOut,
  UserCog,
  Clock,
  BarChart2,
  Settings,
  X,
} from "lucide-react";

type ActiveTab =
  | "overview"
  | "tickets"
  | "teams"
  | "clients"
  | "admins"
  | "kb"
  | "routing"
  | "credits"
  | "sla"
  | string;

interface AdminSidebarProps {
  user: { name: string; role: string; permissions?: string[] };
  activeTab: ActiveTab;
  onTabChange?: (tab: string) => void;
  onLogout: () => void;
  isDark: boolean;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, href: "/admin/dashboard?tab=overview" },
  { id: "tickets", label: "Tickets", icon: Ticket, href: "/admin/dashboard?tab=tickets" },
];

const ADMIN_NAV_ITEMS = [
  { id: "clients", label: "Customers", icon: Building2, href: "/admin/dashboard?tab=clients" },
  { id: "admins", label: "Staff & Teams", icon: UsersRound, href: "/admin/dashboard?tab=admins" },
  { id: "routing", label: "Categories & Auto-Assign", icon: Settings, href: "/admin/dashboard?tab=routing" },
  { id: "permissions", label: "Access & Roles", icon: ShieldCheck, href: "/admin/dashboard?tab=permissions" },
  { id: "credits", label: "Support Hours", icon: Clock, href: "/admin/dashboard?tab=credits" },
  { id: "sla", label: "Response Targets", icon: BarChart2, href: "/admin/dashboard?tab=sla" },
];

const KB_ITEM = { id: "kb", label: "Help Articles", icon: BookOpen, href: "/admin/dashboard/kb" };

export default function AdminSidebar({
  user,
  activeTab,
  onTabChange,
  onLogout,
  isDark,
  isMobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("admin_sidebar_collapsed") === "true";
    }
    return false;
  });

  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const handleResize = () => {
        setIsMobile(window.innerWidth < 768);
      };
      handleResize();
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }
  }, []);

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("admin_sidebar_collapsed", String(next));
    }
  };

  const navigate = (href: string, tabId: string) => {
    if (onTabChange && !href.includes("kb")) {
      onTabChange(tabId);
    } else {
      router.push(href);
    }
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const isActive = (id: string) => {
    if (id === "kb") return activeTab === "kb" || (typeof window !== "undefined" && window.location.pathname.includes("/kb"));
    if (id === "admins") return activeTab === "admins" || activeTab === "teams";
    return activeTab === id;
  };

  const canAccessNavItem = (itemId: string) => {
    if (user.role === "ADMIN") return true;
    if (!user.permissions) return false;
    if (itemId === "clients") return user.permissions.includes("view_tickets") || user.permissions.includes("manage_staff");
    if (itemId === "admins") return user.permissions.includes("manage_staff") || user.permissions.includes("manage_teams");
    if (itemId === "routing") return user.permissions.includes("manage_categories_rules");
    if (itemId === "permissions") return user.permissions.includes("manage_permissions");
    if (itemId === "credits") return user.permissions.includes("adjust_credits");
    if (itemId === "sla") return user.permissions.includes("view_sla") || user.permissions.includes("manage_sla");
    return false;
  };

  const visibleAdminItems = ADMIN_NAV_ITEMS.filter(item => canAccessNavItem(item.id));

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm transition-opacity duration-300"
          aria-hidden="true"
        />
      )}
      <aside
        className={`
          admin-sidebar flex flex-col border-r shrink-0 z-50
          fixed md:relative inset-y-0 left-0 transform md:transform-none transition-all duration-300 ease-in-out
          ${isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          ${isCollapsed && !isMobileOpen ? "w-[68px]" : "w-[240px]"}
          ${isDark
            ? "bg-[#0c1525] border-white/[0.06] md:bg-[#0c1525]/80 md:backdrop-blur-md"
            : "bg-white border-slate-200/80"}
        `}
      >
        {/* ── Brand Header ─────────────────────────────────────────── */}
        <div
          className={`flex border-b border-inherit shrink-0 ${
            isCollapsed && !isMobileOpen
              ? "flex-col items-center justify-center gap-2 px-2 py-3"
              : "items-center justify-between px-4 py-4 h-[64px]"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <OcsLogo
              className={isCollapsed && !isMobileOpen ? "h-5 w-auto shrink-0" : "h-7 w-auto shrink-0"}
              color="#38b1f7"
            />
            {(!isCollapsed || isMobileOpen) && (
              <>
                <span className="text-slate-400 dark:text-slate-650 font-light text-lg">|</span>
                <span className={`font-bold text-lg tracking-tight transition-colors truncate whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Helpdesk
                </span>
              </>
            )}
          </div>

          <button
            onClick={isMobile ? onCloseMobile : toggleCollapse}
            className={`
              p-1.5 rounded-lg border shrink-0 transition-all duration-150
              ${isDark
                ? "border-white/10 text-slate-500 hover:text-white hover:bg-white/[0.06]"
                : "border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100"}
            `}
            aria-label={isMobile ? "Close sidebar" : (isCollapsed ? "Expand sidebar" : "Collapse sidebar")}
            title={isMobile ? "Close sidebar" : (isCollapsed ? "Expand sidebar" : "Collapse sidebar")}
          >
            {isMobile ? (
              <X className="w-3.5 h-3.5" />
            ) : isCollapsed ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronLeft className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

      {/* ── Navigation ───────────────────────────────────────────── */}
      <nav className={`flex-1 ${isCollapsed && !isMobileOpen ? "overflow-y-visible" : "overflow-y-auto overflow-x-hidden"} px-3 py-3 space-y-0.5`}>
        {/* Main nav */}
        {!(isCollapsed && !isMobileOpen) && (
          <p className="admin-section-label">Main</p>
        )}
        {NAV_ITEMS.map((item) => (
          <NavItem
            key={item.id}
            item={item}
            active={isActive(item.id)}
            collapsed={isCollapsed && !isMobileOpen}
            isDark={isDark}
            onClick={() => navigate(item.href, item.id)}
          />
        ))}

        {/* Admin-only nav based on permissions */}
        {visibleAdminItems.length > 0 && (
          <>
            {!(isCollapsed && !isMobileOpen) && (
              <p className="admin-section-label">Administration</p>
            )}
            {visibleAdminItems.map((item) => (
              <NavItem
                key={item.id}
                item={item}
                active={isActive(item.id)}
                collapsed={isCollapsed && !isMobileOpen}
                isDark={isDark}
                onClick={() => navigate(item.href, item.id)}
              />
            ))}
          </>
        )}


        {/* KB Section */}
        {!(isCollapsed && !isMobileOpen) && (
          <p className="admin-section-label">Content</p>
        )}
        <NavItem
          item={KB_ITEM}
          active={isActive("kb")}
          collapsed={isCollapsed && !isMobileOpen}
          isDark={isDark}
          onClick={() => {
            router.push(KB_ITEM.href);
            if (onCloseMobile) {
              onCloseMobile();
            }
          }}
        />
      </nav>
      </aside>
    </>
  );
}

/* ── Nav Item Sub-component ───────────────────────────────────────── */
interface NavItemProps {
  item: { id: string; label: string; icon: React.ElementType; href: string };
  active: boolean;
  collapsed: boolean;
  isDark: boolean;
  onClick: () => void;
}

function NavItem({ item, active, collapsed, isDark, onClick }: NavItemProps) {
  const Icon = item.icon;
  const [showTooltip, setShowTooltip] = useState(false);
  const tooltipId = `sidebar-tooltip-${item.id}`;

  return (
    <div 
      className="relative flex items-center w-full"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <button
        type="button"
        onClick={onClick}
        onFocus={() => setShowTooltip(true)}
        onBlur={() => setShowTooltip(false)}
        title={collapsed ? item.label : undefined}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        aria-describedby={collapsed && showTooltip ? tooltipId : undefined}
        className={`
          admin-nav-item w-full
          ${active ? "admin-nav-item-active" : ""}
          ${isDark ? "admin-dark" : ""}
          ${collapsed ? "justify-center px-0" : ""}
        `}
      >
        <Icon
          className={`w-[18px] h-[18px] shrink-0 ${collapsed ? "" : "mr-2.5"} ${active ? "text-[#38b1f7]" : ""}`}
          strokeWidth={active ? 2.5 : 2}
          aria-hidden="true"
        />
        {!collapsed && (
          <span className="truncate">{item.label}</span>
        )}
      </button>

      {collapsed && showTooltip && (
        <div
          id={tooltipId}
          role="tooltip"
          className={`absolute left-[54px] z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold shadow-xl whitespace-nowrap pointer-events-none tooltip-premium-animate ${
            isDark 
              ? "bg-[#0c1525]/95 border-white/[0.08] text-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.6)]" 
              : "bg-white/95 border-slate-200/80 text-slate-800 shadow-[0_4px_16px_rgba(148,163,184,0.15)]"
          }`}
          style={{
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
          }}
        >
          {/* Arrow Pointer */}
          <div 
            className={`absolute right-full top-1/2 -translate-y-1/2 border-y-[5px] border-y-transparent border-r-[5px] ${
              isDark ? "border-r-[#0c1525]/95" : "border-r-white/95"
            }`}
            style={{ marginRight: "-1px" }}
          />
          {/* Accent Color Bar */}
          <div className="w-1 h-3 rounded-full bg-[#38b1f7] shrink-0" />
          <span>{item.label}</span>
        </div>
      )}
    </div>
  );
}
