"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";

import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  type AppNotification,
} from "@/lib/notification-api";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/audit-logs": "Audit logs",
  "/dashboard/certificate-approvals": "Certificate approvals",
  "/dashboard/certificate-management": "Certificate management",
  "/dashboard/company-admins": "Company administrators",
  "/dashboard/companies": "Companies",
  "/dashboard/course-assignment-approvals": "Assignment approvals",
  "/dashboard/courses": "Course management",
  "/dashboard/departments": "Departments",
  "/dashboard/department-heads": "Department heads",
  "/dashboard/employees": "Employees",
  "/dashboard/files": "Files & documents",
  "/dashboard/issues": "Issue images",
  "/dashboard/learning-delivery": "Learning & delivery",
  "/dashboard/settings": "Settings",
  "/dashboard/users": "Course assignments",
  "/assistant": "AI Assistant",
};

export default function Header({
  onMenuClick,
}: {
  onMenuClick?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [role, setRole] = useState("User");
  const [userName, setUserName] = useState("User");
  const [companyName, setCompanyName] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [profilePhotoError, setProfilePhotoError] = useState(false);

  const pageTitle =
    PAGE_TITLES[pathname] ||
    Object.entries(PAGE_TITLES)
      .filter(([path]) => path !== "/dashboard" && pathname.startsWith(path + "/"))
      .sort(([a], [b]) => b.length - a.length)[0]?.[1] ||
    "Workspace";

  async function loadNotifications() {
    try {
      setNotificationsLoading(true);
      const data = await getNotifications();
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(Number(data.unread_count || 0));
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setNotificationsLoading(false);
    }
  }

  useEffect(() => {
    void loadNotifications();
    const interval = window.setInterval(() => void loadNotifications(), 30000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const storedRole = localStorage.getItem("role") || "";
    const storedName =
      localStorage.getItem("user_name") ||
      localStorage.getItem("name") ||
      "User";
    const storedCompany = localStorage.getItem("company_name") || "";

    setUserName(storedName);
    setCompanyName(storedCompany);
    setProfilePhotoUrl(localStorage.getItem("profile_photo_url") || "");
    setProfilePhotoError(false);

    const roleLabels: Record<string, string> = {
      super_admin: "Super Admin",
      company_admin: "Company Admin",
      department_head: "Department Head",
      learning_delivery_head: "Learning & Delivery",
      learning_delivery_agent: "Learning & Delivery Agent",
      employee: "Employee",
    };
    setRole(roleLabels[storedRole] || "User");

    const syncProfilePhoto = () => {
      setProfilePhotoUrl(localStorage.getItem("profile_photo_url") || "");
      setProfilePhotoError(false);
    };
    window.addEventListener("lms-profile-photo-updated", syncProfilePhoto);
    return () => window.removeEventListener("lms-profile-photo-updated", syncProfilePhoto);
  }, []);

  async function handleNotificationClick(notification: AppNotification) {
    try {
      if (!notification.is_read) {
        await markNotificationRead(notification.id);
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, is_read: true } : item
          )
        );
        setUnreadCount((current) => Math.max(0, current - 1));
      }
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }

    setNotificationsOpen(false);
    if (notification.link) router.push(notification.link);
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
    }
  }

  function formatNotificationTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  function openProfile() {
    const storedRole = localStorage.getItem("role") || "";
    router.push(storedRole === "employee" ? "/profile" : "/dashboard/profile");
  }

  return (
    <header className="sticky top-0 z-40 flex h-[72px] shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-xl p-2.5 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 md:hidden"
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <span>Workspace</span>
            <ChevronRight size={12} />
            <span className="truncate text-slate-500">{pageTitle}</span>
          </div>
          <h1 className="mt-0.5 truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
            {pageTitle}
          </h1>
          {companyName && (
            <p className="hidden truncate text-[11px] text-slate-500 sm:block">
              {companyName}
            </p>
          )}
        </div>
      </div>

      <div className="ml-3 flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotificationsOpen((current) => !current)}
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
            aria-expanded={notificationsOpen}
            className="relative rounded-xl border border-transparent p-2.5 text-slate-500 transition hover:border-slate-200 hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <>
              <button
                type="button"
                aria-label="Close notifications"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setNotificationsOpen(false)}
              />
              <section className="absolute right-0 top-full z-50 mt-3 w-[min(370px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.16)]">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Notifications</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                      >
                        <CheckCheck size={14} />
                        Mark all read
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Close notifications"
                      onClick={() => setNotificationsOpen(false)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
                <div className="max-h-[420px] overflow-y-auto">
                  {notificationsLoading ? (
                    <p className="px-4 py-9 text-center text-xs text-slate-500">Loading notifications…</p>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        <Bell size={18} />
                      </div>
                      <p className="mt-3 text-sm font-medium text-slate-700">No notifications yet</p>
                      <p className="mt-1 text-xs text-slate-400">New activity will appear here.</p>
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => void handleNotificationClick(notification)}
                        className="flex w-full gap-3 border-b border-slate-100 px-4 py-3.5 text-left transition last:border-b-0 hover:bg-slate-50"
                      >
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.is_read ? "bg-slate-300" : "bg-blue-600"}`} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-3">
                            <span className="text-sm font-semibold text-slate-800">{notification.title}</span>
                            {!notification.is_read && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-slate-500">{notification.message}</span>
                          <span className="mt-1.5 block text-[10px] text-slate-400">{formatNotificationTime(notification.created_at)}</span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={openProfile}
          aria-label="Open profile"
          className="flex items-center gap-2.5 rounded-xl border border-transparent py-1 pl-1 pr-2 transition hover:border-slate-200 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:pl-1.5 sm:pr-3"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-xs font-bold text-blue-700 ring-2 ring-white">
            {profilePhotoUrl && !profilePhotoError ? (
              <img
                src={profilePhotoUrl}
                alt={userName}
                className="h-full w-full object-cover"
                onError={() => setProfilePhotoError(true)}
              />
            ) : (
              initials || "U"
            )}
          </span>
          <span className="hidden min-w-0 text-left sm:block">
            <span className="block max-w-[150px] truncate text-xs font-semibold text-slate-800">{userName}</span>
            <span className="mt-0.5 block max-w-[150px] truncate text-[10px] text-slate-500">{role}</span>
          </span>
        </button>
      </div>
    </header>
  );
}
