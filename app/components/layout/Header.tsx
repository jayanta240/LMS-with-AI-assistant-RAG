"use client";

import {
  Bell,
  Menu,
  CheckCheck,
} from "lucide-react";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useBranding } from "@/components/providers/BrandThemeProvider";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  type AppNotification,
} from "@/lib/notification-api";
export default function Header({
  onMenuClick,
}: {
  onMenuClick?: () => void;
}) {
  const { branding } = useBranding();
  const t = (value: string) => value;
  const router = useRouter();
  const pathname = usePathname();

  const pageTitles: Record<string, string> = {
    "/dashboard": "Overview",
    "/dashboard/employees": "Employees",
    "/dashboard/departments": "Departments",
    "/dashboard/department-heads": "Department heads",
    "/dashboard/courses": "Courses",
    "/dashboard/users": "Course assignments",
    "/dashboard/course-assignment-approvals": "Assignment approvals",
    "/dashboard/learning-delivery": "Learning & Delivery",
    "/dashboard/audit-logs": "Audit logs",
    "/dashboard/files": "Files & documents",
    "/dashboard/issues": "Issue images",
    "/dashboard/certificate-approvals": "Certificate approvals",
    "/dashboard/certificate-management": "Certificate management",
    "/dashboard/company-admins": "Company administrators",
    "/dashboard/companies": "Companies",
    "/dashboard/settings": "Settings",
    "/assistant": "AI Assistant",
  };
  const pageTitle = pageTitles[pathname] || Object.entries(pageTitles)
    .filter(([path]) => path !== "/dashboard" && pathname.startsWith(path + "/"))
    .sort(([a], [b]) => b.length - a.length)[0]?.[1] || "Workspace";

  const [notifications, setNotifications] =
    useState<AppNotification[]>([]);

  const [unreadCount, setUnreadCount] =
    useState(0);

  const [notificationsOpen, setNotificationsOpen] =
    useState(false);

  const [notificationsLoading, setNotificationsLoading] =
    useState(false);

  const [role, setRole] =
    useState("User");

  const [userName, setUserName] =
    useState("User");

  const [companyName, setCompanyName] =
    useState("");

  const [profilePhotoUrl, setProfilePhotoUrl] =
    useState("");

  const [profilePhotoError, setProfilePhotoError] =
    useState(false);


  async function loadNotifications() {
    try {
      setNotificationsLoading(true);

      const data = await getNotifications();

      setNotifications(
        Array.isArray(data.notifications)
          ? data.notifications
          : []
      );

      setUnreadCount(
        Number(data.unread_count || 0)
      );
    } catch (error) {
      console.error(
        "Failed to load notifications:",
        error
      );
    } finally {
      setNotificationsLoading(false);
    }
  }


  useEffect(() => {
    loadNotifications();

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") loadNotifications();
    };
    const interval = window.setInterval(refreshIfVisible, 60_000);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, []);


  async function handleNotificationClick(
    notification: AppNotification
  ) {
    try {
      if (!notification.is_read) {
        await markNotificationRead(
          notification.id
        );

        setNotifications(
          (current) =>
            current.map((item) =>
              item.id === notification.id
                ? { ...item, is_read: true }
                : item
            )
        );

        setUnreadCount(
          (current) =>
            Math.max(0, current - 1)
        );
      }
    } catch (error) {
      console.error(
        "Failed to mark notification as read:",
        error
      );
    }

    setNotificationsOpen(false);

    if (notification.link) {
      router.push(notification.link);
    }
  }


  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();

      setNotifications(
        (current) =>
          current.map((item) => ({
            ...item,
            is_read: true,
          }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error(
        "Failed to mark all notifications as read:",
        error
      );
    }
  }


  function formatNotificationTime(
    value: string
  ) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleString(
      undefined,
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );
  }


  useEffect(() => {
    const storedRole =
      localStorage.getItem("role") || "";

    const storedName =
      localStorage.getItem("user_name") ||
      localStorage.getItem("name") ||
      "User";

    const storedCompany =
      localStorage.getItem("company_name") ||
      "";

    const storedPhoto =
      localStorage.getItem("profile_photo_url") ||
      "";

    setUserName(storedName);
    setCompanyName(storedCompany);
    setProfilePhotoUrl(storedPhoto);
    setProfilePhotoError(false);
    const syncProfilePhoto = () => { setProfilePhotoUrl(localStorage.getItem("profile_photo_url") || ""); setProfilePhotoError(false); };
    window.addEventListener("lms-profile-photo-updated", syncProfilePhoto);

    switch (storedRole) {
      case "super_admin":
        setRole("Super Admin");
        break;

      case "company_admin":
        setRole("Company Admin");
        break;

      case "department_head":
        setRole("Department Head");
        break;

      case "employee":
        setRole("Employee");
        break;

      case "learning_delivery_head":
        setRole("Learning & Delivery Head");
        break;
      case "learning_delivery_agent":
        setRole("Learning & Delivery Agent");
        break;
      default:
        setRole("User");
    }

    return () => {
      window.removeEventListener("lms-profile-photo-updated", syncProfilePhoto);
    };
  }, []);


  function openProfile() {
    const storedRole = localStorage.getItem("role") || "";
    router.push(storedRole === "employee" ? "/profile" : "/dashboard/profile");
  }

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();


  return (
    <header className="flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-3 shadow-[0_1px_0_rgba(15,23,42,0.02)] backdrop-blur-xl sm:h-[82px] sm:px-6 lg:px-8">

      {/* =====================================================
          LEFT
         ===================================================== */}

      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] md:hidden"
        >
          <Menu size={21} />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span className="truncate text-slate-500">{pageTitle}</span>
          </div>
          <h1 className="mt-0.5 truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
            {pageTitle}
          </h1>
        </div>
      </div>


      {/* =====================================================
          RIGHT
         ===================================================== */}

      <div className="ml-2 flex min-w-0 shrink-0 items-center gap-1 sm:gap-4">

        {/* Notifications */}

        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setNotificationsOpen(
                (current) => !current
              )
            }
            className="
              relative
              rounded-xl
              p-2.5
              text-slate-500
              transition
              hover:bg-slate-50
              hover:text-slate-900
            "
            title={t("Notifications")}
            aria-expanded={notificationsOpen}
          >
            <Bell size={21} />

            {unreadCount > 0 && (
              <span
                className="
                  absolute
                  -right-0.5
                  -top-0.5
                  flex
                  h-5
                  min-w-5
                  items-center
                  justify-center
                  rounded-full
                  px-1
                  text-[10px]
                  font-bold
                "
                style={{
                  backgroundColor:
                    "var(--brand-accent)",
                  color:
                    "var(--brand-secondary)",
                }}
              >
                {unreadCount > 99
                  ? "99+"
                  : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div
              className="
                absolute
                right-0
                top-full
                z-50
                mt-3
                w-[min(360px,calc(100vw-24px))]
                overflow-hidden
                rounded-2xl
                border
                border-slate-200
                bg-white
                shadow-xl
              "
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {t("Notifications")}
                  </p>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {unreadCount > 0
                      ? unreadCount + " unread"
                      : "All caught up"}
                  </p>
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition hover:bg-slate-50"
                    style={{
                      color:
                        "var(--brand-primary)",
                    }}
                  >
                    <CheckCheck size={14} />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-[420px] overflow-y-auto">
                {notificationsLoading ? (
                  <div className="px-4 py-8 text-center text-xs text-slate-500">
                    Loading notifications...
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <Bell
                      size={24}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      No notifications
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      New system activity will appear here.
                    </p>
                  </div>
                ) : (
                  notifications.map(
                    (notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() =>
                          handleNotificationClick(
                            notification
                          )
                        }
                        className="flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-slate-50"
                      >
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              notification.is_read
                                ? "#CBD5E1"
                                : "var(--brand-accent)",
                          }}
                        />

                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-3">
                            <span className="text-sm font-semibold text-slate-800">
                              {notification.title}
                            </span>

                            {!notification.is_read && (
                              <span
                                className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{
                                  backgroundColor:
                                    "var(--brand-accent)",
                                }}
                              />
                            )}
                          </span>

                          <span className="mt-1 block text-xs leading-5 text-slate-500">
                            {notification.message}
                          </span>

                          <span className="mt-1.5 block text-[10px] text-slate-400">
                            {formatNotificationTime(
                              notification.created_at
                            )}
                          </span>
                        </span>
                      </button>
                    )
                  )
                )}
              </div>
            </div>
          )}
        </div>


        {/* User */}

        <div className="ml-1 flex items-center gap-2 sm:ml-2 sm:gap-3">

          {/* Avatar */}

          <button
            type="button"
            onClick={openProfile}
            aria-label="Open profile"
            className="
              flex
              h-11
              w-11
              shrink-0
              items-center
              justify-center
              rounded-full
              border
              text-sm
              font-bold
            "
            style={{
              backgroundColor:
                "var(--brand-primary)",
              color:
                "var(--brand-primary-text)",
              borderColor:
                "var(--brand-accent)",
            }}
          >
            {profilePhotoUrl && !profilePhotoError ? (
              <img
                src={profilePhotoUrl}
                alt={userName}
                className="h-full w-full rounded-full object-cover"
                onError={() => setProfilePhotoError(true)}
              />
            ) : (
              initials || "U"
            )}
          </button>


          {/* User information */}

          <div className="hidden leading-tight lg:block">

            <button type="button" onClick={() => router.push("/dashboard/profile")} className="text-left text-sm font-semibold text-slate-900 hover:underline">
              {userName}
            </button>

            <p className="text-[12px] text-slate-500">
              {role}
              {companyName
                ? ` • ${companyName}`
                : ""}
            </p>

          </div>


          {/* Account menu */}

          <button
            type="button"
            className="ml-1 hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-700 sm:block"
            title={t("Account menu")}
          >
            <span className="text-xs">
              ⌄
            </span>
          </button>

        </div>

      </div>

    </header>
  );
}