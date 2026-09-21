import DropdownSelect from "@/components/ui/DropdownSelect";
import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Building2,
  Check,
  ChevronRight,
  Globe,
  Lock,
  Moon,
  Palette,
  Save,
  Shield,
  Sun,
  User,
  Users,
} from "lucide-react";

import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import {
  changePassword,
  getSettings,
  updateCompany,
  updateNotifications,
  updatePreferences,
  updateProfile,
} from "@/services/settingsService";

const SETTINGS_SECTIONS = [
  {
    id: "profile",
    label: "My Profile",
    description: "Manage your personal information",
    icon: User,
  },
  {
    id: "company",
    label: "Company",
    description: "Manage your company information",
    icon: Building2,
  },
  {
    id: "notifications",
    label: "Notifications",
    description: "Control your notification preferences",
    icon: Bell,
  },
  {
    id: "security",
    label: "Security",
    description: "Manage your password and security",
    icon: Shield,
  },
  {
    id: "preferences",
    label: "Preferences",
    description: "Customize your SiteVoxa experience",
    icon: Palette,
  },
];

function getStoredUser() {
  try {
    const rawUser = localStorage.getItem("user");

    if (!rawUser) {
      return {};
    }

    return JSON.parse(rawUser);
  } catch {
    return {};
  }
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled = false,
  hint,
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-foreground">
        {label}
      </label>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={[
          "w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground",
          "outline-none transition",
          "placeholder:text-muted-foreground",
          "focus:border-ring focus:ring-2 focus:ring-ring/20",
          "dark:[color-scheme:dark]",
          disabled
            ? "cursor-not-allowed bg-muted text-muted-foreground"
            : "",
        ].join(" ")}
      />

      {hint && (
        <p className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="mb-6 flex items-start gap-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
        <Icon size={21} />
      </div>

      <div>
        <h2 className="text-lg font-semibold text-foreground">
          {title}
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

function Toggle({
  enabled,
  onChange,
  label,
  description,
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!enabled)}
      className="flex w-full items-center justify-between gap-4 py-4 text-left"
      aria-pressed={enabled}
    >
      <div>
        <p className="text-sm font-medium text-foreground">
          {label}
        </p>

        {description && (
          <p className="mt-1 text-xs text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      <span
        className={[
          "relative h-6 w-11 shrink-0 rounded-full transition",
          enabled
            ? "bg-green-600 dark:bg-green-500"
            : "bg-muted-foreground/30",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-1 h-4 w-4 rounded-full transition",
            enabled
              ? "left-6 bg-white dark:bg-slate-950"
              : "left-1 bg-background",
          ].join(" ")}
        />
      </span>
    </button>
  );
}

export default function Settings() {
  const storedUser = useMemo(
    () => getStoredUser(),
    []
  );

  /*
  |--------------------------------------------------------------------------
  | GLOBAL THEME
  |--------------------------------------------------------------------------
  */

  const {
    theme,
    setTheme,
    resolvedTheme,
  } = useTheme();

  const {
    user: authUser,
    company: authCompany,
    role: authRole,
    updateAccountState,
  } = useAuth();

  const [activeSection, setActiveSection] =
    useState("profile");

  const [
    mobileSectionsOpen,
    setMobileSectionsOpen,
  ] = useState(false);

  const [profile, setProfile] = useState({
    firstName:
      authUser?.firstName ||
      authUser?.first_name ||
      storedUser?.firstName ||
      storedUser?.first_name ||
      "",
    lastName:
      authUser?.lastName ||
      authUser?.last_name ||
      storedUser?.lastName ||
      storedUser?.last_name ||
      "",
    email:
      authUser?.email || storedUser?.email || "",
    phone:
      authUser?.phone || storedUser?.phone || "",
    jobTitle:
      authUser?.jobTitle ||
      authUser?.job_title ||
      storedUser?.jobTitle ||
      storedUser?.job_title ||
      "",
  });

  const [company, setCompany] = useState({
    name:
      authCompany?.name ||
      storedUser?.companyName ||
      storedUser?.company_name ||
      storedUser?.company?.name ||
      "",
    email:
      authCompany?.email ||
      storedUser?.companyEmail ||
      storedUser?.company_email ||
      storedUser?.company?.email ||
      "",
    phone:
      authCompany?.phone ||
      storedUser?.companyPhone ||
      storedUser?.company_phone ||
      storedUser?.company?.phone ||
      "",
    address:
      authCompany?.address ||
      storedUser?.companyAddress ||
      storedUser?.company_address ||
      storedUser?.company?.address ||
      "",
  });

  const [notifications, setNotifications] =
    useState({
      messages: true,
      projects: true,
      tasks: true,
      documents: true,
      reports: true,
    });

  const [preferences, setPreferences] =
    useState({
      language: "English",
      compactMode: false,
    });

  const [passwords, setPasswords] =
    useState({
      current: "",
      next: "",
      confirm: "",
    });

  const [saveState, setSaveState] =
    useState("idle");

  const [settingsLoading, setSettingsLoading] =
    useState(true);

  const [settingsError, setSettingsError] =
    useState("");

  const currentSection = useMemo(
    () =>
      SETTINGS_SECTIONS.find(
        (section) =>
          section.id === activeSection
      ) ||
      SETTINGS_SECTIONS[0],
    [activeSection]
  );

  const CurrentSectionIcon =
    currentSection.icon;

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      setSettingsLoading(true);
      setSettingsError("");

      try {
        const data = await getSettings();
        if (cancelled || !data) return;

        setProfile({
          firstName: data.user?.first_name || "",
          lastName: data.user?.last_name || "",
          email: data.user?.email || "",
          phone: data.user?.phone || "",
          jobTitle: data.user?.job_title || "",
        });

        setCompany({
          name: data.company?.name || "",
          email: data.company?.email || "",
          phone: data.company?.phone || "",
          address: data.company?.address || "",
        });

        setNotifications({
          messages: data.notifications?.messages ?? true,
          projects: data.notifications?.projects ?? true,
          tasks: data.notifications?.tasks ?? true,
          documents: data.notifications?.documents ?? true,
          reports: data.notifications?.reports ?? true,
        });

        setPreferences({
          language: data.preferences?.language || "English",
          compactMode: Boolean(data.preferences?.compactMode),
        });

        if (["light", "dark", "system"].includes(data.preferences?.theme)) {
          setTheme(data.preferences.theme);
        }
      } catch (error) {
        if (!cancelled) {
          setSettingsError(error?.response?.data?.message || error?.message || "Unable to load your settings.");
        }
      } finally {
        if (!cancelled) setSettingsLoading(false);
      }
    }

    loadSettings();

    return () => {
      cancelled = true;
    };
  }, [setTheme]);

  const role = String(
    authRole?.name ||
      storedUser?.role ||
      storedUser?.role_name ||
      ""
  ).toLowerCase();

  const canManageCompany =
    role === "owner" ||
    role === "admin" ||
    role === "administrator" ||
    !role;

  function handleSectionChange(sectionId) {
    setActiveSection(sectionId);
    setMobileSectionsOpen(false);
    setSaveState("idle");
  }

  function showSaved() {
    setSaveState("saved");
    window.setTimeout(() => setSaveState("idle"), 2200);
  }

  function handleThemeChange(newTheme) {
    setTheme(newTheme);
    setSaveState("idle");
    setSettingsError("");
  }

  async function handleSave() {
    setSaveState("saving");
    setSettingsError("");

    try {
      let data;

      if (activeSection === "profile") {
        data = await updateProfile(profile);
        updateAccountState(data);
      } else if (activeSection === "company") {
        data = await updateCompany(company);
        updateAccountState(data);
      } else if (activeSection === "notifications") {
        data = await updateNotifications(notifications);
      } else if (activeSection === "preferences") {
        data = await updatePreferences({
          theme,
          language: preferences.language,
          compactMode: preferences.compactMode,
        });
      }

      showSaved();
      return data;
    } catch (error) {
      setSaveState("error");
      setSettingsError(error?.response?.data?.message || error?.message || "Unable to save your changes.");
    }
  }

  async function handlePasswordChange() {
    if (!passwords.current || !passwords.next || !passwords.confirm) {
      setSaveState("error");
      setSettingsError("Please complete all password fields.");
      return;
    }

    if (passwords.next !== passwords.confirm) {
      setSaveState("error");
      setSettingsError("The new passwords do not match.");
      return;
    }

    if (passwords.next.length < 8) {
      setSaveState("error");
      setSettingsError("New password must be at least 8 characters long.");
      return;
    }

    setSaveState("saving");
    setSettingsError("");

    try {
      await changePassword({
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });

      setPasswords({ current: "", next: "", confirm: "" });
      showSaved();
    } catch (error) {
      setSaveState("error");
      setSettingsError(error?.response?.data?.message || error?.message || "Unable to update your password.");
    }
  }

  return (
    <div className="min-h-full bg-background text-foreground transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        {/* =====================================================
            PAGE HEADER
        ===================================================== */}

        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Settings
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Manage your SiteVoxa account, company,
            notifications and preferences.
          </p>

          {settingsError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
              {settingsError}
            </div>
          )}
        </div>

        {/* =====================================================
            MOBILE SECTION SELECTOR
        ===================================================== */}

        <div className="mb-4 lg:hidden">
          <button
            type="button"
            onClick={() =>
              setMobileSectionsOpen(
                (value) => !value
              )
            }
            className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-left shadow-sm transition hover:bg-accent"
          >
            <div className="flex items-center gap-3">
              <CurrentSectionIcon
                size={19}
              />

              <div>
                <p className="text-sm font-semibold text-foreground">
                  {currentSection.label}
                </p>

                <p className="text-xs text-muted-foreground">
                  {
                    currentSection.description
                  }
                </p>
              </div>
            </div>

            <ChevronRight
              size={18}
              className={
                mobileSectionsOpen
                  ? "rotate-90 transition-transform"
                  : "transition-transform"
              }
            />
          </button>

          {mobileSectionsOpen && (
            <div className="mt-2 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
              {SETTINGS_SECTIONS.filter(
                (section) =>
                  section.id !== "company" ||
                  canManageCompany
              ).map((section) => {
                const Icon = section.icon;
                const active =
                  activeSection ===
                  section.id;

                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() =>
                      handleSectionChange(
                        section.id
                      )
                    }
                    className={[
                      "flex w-full items-center gap-3 px-4 py-3 text-left transition",
                      active
                        ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    ].join(" ")}
                  >
                    <Icon size={18} />

                    <div>
                      <p className="text-sm font-medium">
                        {section.label}
                      </p>

                      <p
                        className={[
                          "text-xs",
                          active
                            ? "text-green-600 dark:text-green-500"
                            : "text-muted-foreground",
                        ].join(" ")}
                      >
                        {
                          section.description
                        }
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* ===================================================
              DESKTOP NAVIGATION
          =================================================== */}

          <aside className="hidden lg:block">
            <div className="sticky top-6 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <div className="border-b border-border px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Settings
                </p>
              </div>

              <nav className="p-2">
                {SETTINGS_SECTIONS.filter(
                  (section) =>
                    section.id !== "company" ||
                    canManageCompany
                ).map((section) => {
                  const Icon = section.icon;
                  const active =
                    activeSection ===
                    section.id;

                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() =>
                        handleSectionChange(
                          section.id
                        )
                      }
                      className={[
                        "mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition",
                        active
                          ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      ].join(" ")}
                    >
                      <Icon size={18} />

                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {section.label}
                        </p>

                        <p
                          className={[
                            "mt-0.5 truncate text-xs",
                            active
                              ? "text-green-600 dark:text-green-500"
                              : "text-muted-foreground",
                          ].join(" ")}
                        >
                          {
                            section.description
                          }
                        </p>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* ===================================================
              MAIN SETTINGS PANEL
          =================================================== */}

          <main className="min-w-0">
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <div className="p-5 sm:p-7">
                {/* =================================================
                    PROFILE
                ================================================= */}

                {activeSection ===
                  "profile" && (
                  <>
                    <SectionHeader
                      icon={User}
                      title="My Profile"
                      description="Manage the personal information associated with your SiteVoxa account."
                    />

                    <div className="mb-8 flex items-center gap-4 rounded-2xl border border-border bg-muted p-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-lg font-semibold text-white dark:bg-green-500 dark:text-slate-950">
                        {(
                          `${
                            profile.firstName?.[0] ||
                            ""
                          }${
                            profile.lastName?.[0] ||
                            ""
                          }` ||
                          "BS"
                        ).toUpperCase()}
                      </div>

                      <div>
                        <p className="font-semibold text-foreground">
                          {`${profile.firstName} ${profile.lastName}`.trim() ||
                            "SiteVoxa User"}
                        </p>

                        <p className="mt-1 text-sm text-muted-foreground">
                          {profile.jobTitle ||
                            "SiteVoxa account"}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <InputField
                        label="First name"
                        value={
                          profile.firstName
                        }
                        onChange={(value) =>
                          setProfile(
                            (current) => ({
                              ...current,
                              firstName:
                                value,
                            })
                          )
                        }
                        placeholder="Enter first name"
                      />

                      <InputField
                        label="Last name"
                        value={
                          profile.lastName
                        }
                        onChange={(value) =>
                          setProfile(
                            (current) => ({
                              ...current,
                              lastName:
                                value,
                            })
                          )
                        }
                        placeholder="Enter last name"
                      />

                      <InputField
                        label="Email address"
                        value={
                          profile.email
                        }
                        onChange={(value) =>
                          setProfile(
                            (current) => ({
                              ...current,
                              email: value,
                            })
                          )
                        }
                        placeholder="you@company.com"
                        type="email"
                        disabled
                        hint="Your email is managed by your SiteVoxa account."
                      />

                      <InputField
                        label="Phone number"
                        value={
                          profile.phone
                        }
                        onChange={(value) =>
                          setProfile(
                            (current) => ({
                              ...current,
                              phone: value,
                            })
                          )
                        }
                        placeholder="+234..."
                        type="tel"
                      />

                      <InputField
                        label="Job title"
                        value={
                          profile.jobTitle
                        }
                        onChange={(value) =>
                          setProfile(
                            (current) => ({
                              ...current,
                              jobTitle:
                                value,
                            })
                          )
                        }
                        placeholder="e.g. Project Manager"
                      />
                    </div>

                    <div className="mt-8 flex justify-end">
                      <SaveButton
                        state={
                          saveState
                        }
                        onClick={
                          handleSave
                        }
                        label="Save profile"
                      />
                    </div>
                  </>
                )}

                {/* =================================================
                    COMPANY
                ================================================= */}

                {activeSection ===
                  "company" &&
                  canManageCompany && (
                    <>
                      <SectionHeader
                        icon={Building2}
                        title="Company"
                        description="Manage the company information used throughout SiteVoxa."
                      />

                      <div className="grid gap-5 sm:grid-cols-2">
                        <InputField
                          label="Company name"
                          value={
                            company.name
                          }
                          onChange={(value) =>
                            setCompany(
                              (current) => ({
                                ...current,
                                name: value,
                              })
                            )
                          }
                          placeholder="Enter company name"
                        />

                        <InputField
                          label="Company email"
                          value={
                            company.email
                          }
                          onChange={(value) =>
                            setCompany(
                              (current) => ({
                                ...current,
                                email: value,
                              })
                            )
                          }
                          placeholder="company@example.com"
                          type="email"
                        />

                        <InputField
                          label="Company phone"
                          value={
                            company.phone
                          }
                          onChange={(value) =>
                            setCompany(
                              (current) => ({
                                ...current,
                                phone: value,
                              })
                            )
                          }
                          placeholder="+234..."
                          type="tel"
                        />

                        <InputField
                          label="Company address"
                          value={
                            company.address
                          }
                          onChange={(value) =>
                            setCompany(
                              (current) => ({
                                ...current,
                                address:
                                  value,
                              })
                            )
                          }
                          placeholder="Company address"
                        />
                      </div>

                      <div className="mt-8 flex justify-end">
                        <SaveButton
                          state={
                            saveState
                          }
                          onClick={
                            handleSave
                          }
                          label="Save company"
                        />
                      </div>
                    </>
                  )}

                {/* =================================================
                    NOTIFICATIONS
                ================================================= */}

                {activeSection ===
                  "notifications" && (
                  <>
                    <SectionHeader
                      icon={Bell}
                      title="Notifications"
                      description="Choose which SiteVoxa activities you want to be notified about."
                    />

                    <div className="divide-y divide-border rounded-2xl border border-border px-4">
                      <Toggle
                        enabled={
                          notifications.messages
                        }
                        onChange={(value) =>
                          setNotifications(
                            (current) => ({
                              ...current,
                              messages:
                                value,
                            })
                          )
                        }
                        label="Messages"
                        description="Receive notifications when you receive new messages."
                      />

                      <Toggle
                        enabled={
                          notifications.projects
                        }
                        onChange={(value) =>
                          setNotifications(
                            (current) => ({
                              ...current,
                              projects:
                                value,
                            })
                          )
                        }
                        label="Projects"
                        description="Receive updates about projects you are involved in."
                      />

                      <Toggle
                        enabled={
                          notifications.tasks
                        }
                        onChange={(value) =>
                          setNotifications(
                            (current) => ({
                              ...current,
                              tasks: value,
                            })
                          )
                        }
                        label="Tasks"
                        description="Receive notifications for task assignments and updates."
                      />

                      <Toggle
                        enabled={
                          notifications.documents
                        }
                        onChange={(value) =>
                          setNotifications(
                            (current) => ({
                              ...current,
                              documents:
                                value,
                            })
                          )
                        }
                        label="Documents"
                        description="Receive notifications when project documents are uploaded or updated."
                      />

                      <Toggle
                        enabled={
                          notifications.reports
                        }
                        onChange={(value) =>
                          setNotifications(
                            (current) => ({
                              ...current,
                              reports:
                                value,
                            })
                          )
                        }
                        label="Reports"
                        description="Receive notifications when important project reports are available."
                      />
                    </div>

                    <div className="mt-8 flex justify-end">
                      <SaveButton
                        state={
                          saveState
                        }
                        onClick={
                          handleSave
                        }
                        label="Save notifications"
                      />
                    </div>
                  </>
                )}

                {/* =================================================
                    SECURITY
                ================================================= */}

                {activeSection ===
                  "security" && (
                  <>
                    <SectionHeader
                      icon={Shield}
                      title="Security"
                      description="Keep your SiteVoxa account secure."
                    />

                    <div className="mb-8 rounded-2xl border border-border p-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 rounded-lg bg-muted p-2 text-foreground">
                          <Lock size={18} />
                        </div>

                        <div>
                          <p className="font-medium text-foreground">
                            Change password
                          </p>

                          <p className="mt-1 text-sm text-muted-foreground">
                            Use a strong password
                            that you don't reuse
                            on other services.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="max-w-xl space-y-5">
                      <InputField
                        label="Current password"
                        value={
                          passwords.current
                        }
                        onChange={(value) =>
                          setPasswords(
                            (current) => ({
                              ...current,
                              current:
                                value,
                            })
                          )
                        }
                        type="password"
                        placeholder="Enter current password"
                      />

                      <InputField
                        label="New password"
                        value={
                          passwords.next
                        }
                        onChange={(value) =>
                          setPasswords(
                            (current) => ({
                              ...current,
                              next: value,
                            })
                          )
                        }
                        type="password"
                        placeholder="At least 8 characters"
                      />

                      <InputField
                        label="Confirm new password"
                        value={
                          passwords.confirm
                        }
                        onChange={(value) =>
                          setPasswords(
                            (current) => ({
                              ...current,
                              confirm:
                                value,
                            })
                          )
                        }
                        type="password"
                        placeholder="Repeat new password"
                      />
                    </div>

                    {saveState ===
                      "error" && (
                      <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                        Please check your
                        password fields and
                        make sure the new
                        passwords match and
                        contain at least 8
                        characters.
                      </p>
                    )}

                    <div className="mt-8 flex justify-end">
                      <button
                        type="button"
                        onClick={
                          handlePasswordChange
                        }
                        disabled={
                          saveState ===
                          "saving"
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-green-500 dark:text-slate-950 dark:hover:bg-green-400"
                      >
                        <Lock size={17} />

                        {saveState ===
                        "saving"
                          ? "Updating..."
                          : "Update password"}
                      </button>
                    </div>
                  </>
                )}

                {/* =================================================
                    PREFERENCES
                ================================================= */}

                {activeSection ===
                  "preferences" && (
                  <>
                    <SectionHeader
                      icon={Palette}
                      title="Preferences"
                      description="Customize how SiteVoxa looks and behaves for you."
                    />

                    <div className="space-y-7">
                      {/* Appearance */}

                      <div>
                        <div className="mb-3 flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              Appearance
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              Choose how SiteVoxa
                              appears across the
                              entire application.
                            </p>
                          </div>

                          <span className="hidden rounded-full bg-muted px-3 py-1 text-[11px] font-semibold capitalize text-muted-foreground sm:inline-flex">
                            {resolvedTheme} mode
                          </span>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                          <PreferenceCard
                            active={
                              theme ===
                              "light"
                            }
                            icon={Sun}
                            title="Light"
                            description="Always use light mode"
                            onClick={() =>
                              handleThemeChange(
                                "light"
                              )
                            }
                          />

                          <PreferenceCard
                            active={
                              theme ===
                              "dark"
                            }
                            icon={Moon}
                            title="Dark"
                            description="Always use dark mode"
                            onClick={() =>
                              handleThemeChange(
                                "dark"
                              )
                            }
                          />

                          <PreferenceCard
                            active={
                              theme ===
                              "system"
                            }
                            icon={Globe}
                            title="System"
                            description="Follow your device"
                            onClick={() =>
                              handleThemeChange(
                                "system"
                              )
                            }
                          />
                        </div>
                      </div>

                      {/* Compact mode */}

                      <div className="rounded-2xl border border-border px-4">
                        <Toggle
                          enabled={
                            preferences.compactMode
                          }
                          onChange={(value) =>
                            setPreferences(
                              (current) => ({
                                ...current,
                                compactMode:
                                  value,
                              })
                            )
                          }
                          label="Compact mode"
                          description="Use a denser interface when viewing large amounts of project information."
                        />
                      </div>

                      {/* Language */}

                      <div>
                        <label className="block text-sm font-medium text-foreground">
                          Language
                        </label>

                        <div className="mt-2 max-w-sm">
                          <DropdownSelect
                            value={
                              preferences.language
                            }
                            onChange={(event) =>
                              setPreferences(
                                (current) => ({
                                  ...current,
                                  language:
                                    event.target
                                      .value,
                                })
                              )
                            }
                            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 dark:[color-scheme:dark]"
                          >
                            <option>
                              English
                            </option>
                          </DropdownSelect>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 flex justify-end">
                      <SaveButton
                        state={
                          saveState
                        }
                        onClick={
                          handleSave
                        }
                        label="Save preferences"
                      />
                    </div>
                  </>
                )}

                {/* =================================================
                    RESTRICTED COMPANY SECTION
                ================================================= */}

                {activeSection ===
                  "company" &&
                  !canManageCompany && (
                    <div className="py-12 text-center">
                      <Users
                        size={38}
                        className="mx-auto text-muted-foreground"
                      />

                      <h2 className="mt-4 text-lg font-semibold text-foreground">
                        Company settings
                        restricted
                      </h2>

                      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                        Only authorized company
                        administrators can manage
                        company information.
                      </p>
                    </div>
                  )}
              </div>

              {/* =================================================
                  SAVE STATUS
              ================================================= */}

              {saveState ===
                "saved" && (
                <div className="flex items-center gap-2 border-t border-border bg-muted px-5 py-3 text-sm text-green-700 dark:text-green-400 sm:px-7">
                  <Check size={17} />

                  Changes saved
                  successfully.
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

function SaveButton({
  state,
  onClick,
  label,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={state === "saving"}
      className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-green-500 dark:text-slate-950 dark:hover:bg-green-400"
    >
      {state === "saved" ? (
        <Check size={17} />
      ) : (
        <Save size={17} />
      )}

      {state === "saving"
        ? "Saving..."
        : state === "saved"
          ? "Saved"
          : label}
    </button>
  );
}

function PreferenceCard({
  active,
  icon: Icon,
  title,
  description,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "flex items-center gap-3 rounded-xl border px-4 py-4 text-left transition",
        active
          ? "border-green-500 bg-green-50 text-green-700 dark:border-green-500 dark:bg-green-950/40 dark:text-green-400"
          : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground",
      ].join(" ")}
    >
      <Icon size={19} />

      <div className="min-w-0">
        <span className="block text-sm font-medium">
          {title}
        </span>

        {description && (
          <span
            className={[
              "mt-0.5 block text-xs",
              active
                ? "text-green-600 dark:text-green-500"
                : "text-muted-foreground",
            ].join(" ")}
          >
            {description}
          </span>
        )}
      </div>

      {active && (
        <Check
          size={17}
          className="ml-auto shrink-0 text-green-600 dark:text-green-400"
        />
      )}
    </button>
  );
}