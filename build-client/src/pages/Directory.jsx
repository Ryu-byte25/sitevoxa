import DropdownSelect from "@/components/ui/DropdownSelect";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import {
  createCompanyMember,
  deleteCompanyMember,
  getCompanyMembers,
  resendCompanyInvitation,
} from "@/services/companyService";

import { createConversation } from "@/services/messageService";

import { useAuth } from "@/context/AuthContext";

const ROLE_OPTIONS = [
  {
    value: "admin",
    label: "Admin",
    description:
      "Manages company users and settings.",
  },
  {
    value: "project_manager",
    label: "Project Manager",
    description:
      "Manages projects, tasks, budgets and teams.",
  },
  {
    value: "site_engineer",
    label: "Site Engineer",
    description:
      "Monitors and manages site activities.",
  },
  {
    value: "worker",
    label: "Worker",
    description:
      "Team member assigned to construction activities.",
  },
  {
    value: "client",
    label: "Client",
    description:
      "Views information for assigned projects.",
  },
];

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  role: "worker",
};

function getFullName(member) {
  const firstName =
    member?.first_name ??
    member?.firstName ??
    "";

  const lastName =
    member?.last_name ??
    member?.lastName ??
    "";

  const name = [
    firstName,
    lastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    name ||
    member?.name ||
    member?.email ||
    "Unknown user"
  );
}

function getEmail(member) {
  return (
    member?.email ||
    member?.user_email ||
    ""
  );
}

function getRole(member) {
  return (
    member?.role_name ||
    member?.roleName ||
    member?.role ||
    member?.user_role ||
    "Team member"
  );
}

function getAvatar(member) {
  return (
    member?.avatar_url ||
    member?.avatarUrl ||
    member?.avatar ||
    null
  );
}

function getUserId(member) {
  return (
    member?.user_id ||
    member?.userId ||
    null
  );
}

function getCompanyMemberId(member) {
  return (
    member?.company_member_id ||
    member?.companyMemberId ||
    member?.id ||
    null
  );
}

function getInitials(member) {
  const firstName =
    member?.first_name ??
    member?.firstName ??
    "";

  const lastName =
    member?.last_name ??
    member?.lastName ??
    "";

  const first = String(firstName)
    .trim()
    .charAt(0);

  const last = String(lastName)
    .trim()
    .charAt(0);

  if (first || last) {
    return `${first}${last}`.toUpperCase();
  }

  return String(
    getEmail(member) || "U"
  )
    .trim()
    .charAt(0)
    .toUpperCase();
}

function isMemberActive(member) {
  if (member?.membership_status) {
    return (
      String(
        member.membership_status
      ).toLowerCase() === "active"
    );
  }

  if (
    member?.active === false ||
    member?.is_active === false ||
    member?.isActive === false
  ) {
    return false;
  }

  return true;
}

function isInvitationPending(member) {
  if (member?.membership_status) {
    return (
      String(
        member.membership_status
      ).toLowerCase() === "pending"
    );
  }

  return (
    member?.invitation_pending === true
  );
}

function formatRole(role) {
  return String(
    role || "Team member"
  )
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (character) =>
        character.toUpperCase()
    );
}

export default function Directory() {
  const navigate = useNavigate();

  const {
    user,
    isAdmin,
  } = useAuth();

  // Directory state
  const [
    members,
    setMembers,
  ] = useState([]);

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  // Add member state
  const [
    showAddMember,
    setShowAddMember,
  ] = useState(false);

  const [
    memberForm,
    setMemberForm,
  ] = useState(INITIAL_FORM);

  const [
    creatingMember,
    setCreatingMember,
  ] = useState(false);

  const [
    createSuccess,
    setCreateSuccess,
  ] = useState("");

  const [
    formError,
    setFormError,
  ] = useState("");

  // Conversation state
  const [
    startingConversationWith,
    setStartingConversationWith,
  ] = useState(null);

  // Resend invitation state
  const [
    resendingInvitationFor,
    setResendingInvitationFor,
  ] = useState(null);

  const [
    resendSuccessFor,
    setResendSuccessFor,
  ] = useState(null);

  // Remove member state
  const [
    memberToRemove,
    setMemberToRemove,
  ] = useState(null);

  const [
    removingMemberFor,
    setRemovingMemberFor,
  ] = useState(null);

  const [
    removeError,
    setRemoveError,
  ] = useState("");

  // Current user
  const currentUserId =
    user?.id ||
    user?.user_id ||
    user?.userId ||
    user?.user?.id ||
    null;

  // Load members
  const loadMembers = useCallback(
    async ({
      refresh = false,
    } = {}) => {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const data =
          await getCompanyMembers();

        setMembers(
          Array.isArray(data)
            ? data
            : []
        );
      } catch (requestError) {
        console.error(
          "Unable to load company directory:",
          requestError
        );

        setError(
          requestError?.message ||
            "Unable to load company directory."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  // Initial load
  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  // Open add member
  const openAddMember = useCallback(() => {
    if (!isAdmin) {
      return;
    }

    setMemberForm(INITIAL_FORM);
    setFormError("");
    setCreateSuccess("");
    setError("");
    setShowAddMember(true);
  }, [isAdmin]);

  // Close add member
  const closeAddMember = useCallback(() => {
    if (creatingMember) {
      return;
    }

    setShowAddMember(false);
    setFormError("");
    setMemberForm(INITIAL_FORM);
  }, [creatingMember]);

  // Form change
  const handleFormChange = useCallback(
    (event) => {
      const {
        name,
        value,
      } = event.target;

      setMemberForm(
        (current) => ({
          ...current,
          [name]: value,
        })
      );

      setFormError("");
      setCreateSuccess("");
    },
    []
  );

  // Create member
  const handleCreateMember = useCallback(
    async (event) => {
      event.preventDefault();

      if (!isAdmin) {
        return;
      }

      setFormError("");
      setCreateSuccess("");

      const firstName =
        memberForm.firstName.trim();

      const lastName =
        memberForm.lastName.trim();

      const email =
        memberForm.email
          .trim()
          .toLowerCase();

      const phone =
        memberForm.phone.trim();

      const role =
        memberForm.role.trim();

      if (!firstName) {
        setFormError(
          "First name is required."
        );
        return;
      }

      if (!lastName) {
        setFormError(
          "Last name is required."
        );
        return;
      }

      if (!email) {
        setFormError(
          "Email is required."
        );
        return;
      }

      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          email
        )
      ) {
        setFormError(
          "Please provide a valid email address."
        );
        return;
      }

      if (!role) {
        setFormError(
          "Please select a role."
        );
        return;
      }

      setCreatingMember(true);

      try {
        const createdMember =
          await createCompanyMember({
            firstName,
            lastName,
            email,
            phone,
            role,
          });

        const invitationEmailSent =
          createdMember
            ?.invitationEmailSent === true;

        if (invitationEmailSent) {
          setCreateSuccess(
            `${firstName} ${lastName} was added and the invitation email was sent successfully.`
          );
        } else if (
          createdMember?.is_active
        ) {
          setCreateSuccess(
            `${firstName} ${lastName} was added to the company.`
          );
        } else {
          setCreateSuccess(
            `${firstName} ${lastName} was created. The invitation email could not be sent, so you can resend it from the Directory.`
          );
        }

        setMemberForm(INITIAL_FORM);

        await loadMembers({
          refresh: true,
        });

        window.setTimeout(() => {
          setShowAddMember(false);
          setCreateSuccess("");
        }, 2200);
      } catch (requestError) {
        console.error(
          "Unable to create company member:",
          requestError
        );

        setFormError(
          requestError?.message ||
            "Unable to create company member."
        );
      } finally {
        setCreatingMember(false);
      }
    },
    [
      isAdmin,
      memberForm,
      loadMembers,
    ]
  );

  // Filter members
  const filteredMembers = useMemo(() => {
    const query =
      search
        .trim()
        .toLowerCase();

    return members.filter(
      (member) => {
        const memberUserId =
          getUserId(member);

        if (
          currentUserId &&
          memberUserId &&
          String(memberUserId) ===
            String(currentUserId)
        ) {
          return false;
        }

        if (!query) {
          return true;
        }

        const name =
          getFullName(member)
            .toLowerCase();

        const email =
          getEmail(member)
            .toLowerCase();

        const role =
          getRole(member)
            .toLowerCase();

        return (
          name.includes(query) ||
          email.includes(query) ||
          role.includes(query)
        );
      }
    );
  }, [
    members,
    search,
    currentUserId,
  ]);

  // Counts
  const activeCount = useMemo(
    () =>
      members.filter(
        isMemberActive
      ).length,
    [members]
  );

  const pendingCount = useMemo(
    () =>
      members.filter(
        isInvitationPending
      ).length,
    [members]
  );

  // Start conversation
  const handleMessageMember =
    useCallback(
      async (member) => {
        const userId =
          getUserId(member);

        if (!userId) {
          setError(
            "This company member does not have a valid user ID."
          );
          return;
        }

        if (
          startingConversationWith
        ) {
          return;
        }

        setStartingConversationWith(
          userId
        );

        setError("");

        try {
          const conversation =
            await createConversation({
              title: null,
              projectId: null,
              isGroup: false,
              memberIds: [userId],
            });

          const conversationId =
            conversation?.id ||
            conversation?.conversation_id ||
            conversation?.conversationId ||
            conversation?.conversation?.id ||
            conversation?.data?.id;

          if (!conversationId) {
            throw new Error(
              "The conversation was created, but no conversation ID was returned."
            );
          }

          navigate(
            `/messages?conversationId=${encodeURIComponent(
              conversationId
            )}`
          );
        } catch (requestError) {
          console.error(
            "Unable to start conversation:",
            requestError
          );

          setError(
            requestError?.message ||
              "Unable to start conversation."
          );
        } finally {
          setStartingConversationWith(
            null
          );
        }
      },
      [
        navigate,
        startingConversationWith,
      ]
    );

  // Resend invitation
  const handleResendInvitation =
    useCallback(
      async (member) => {
        if (!isAdmin) {
          return;
        }

        const companyMemberId =
          getCompanyMemberId(member);

        if (!companyMemberId) {
          setError(
            "This member does not have a valid company member ID."
          );
          return;
        }

        if (
          resendingInvitationFor ||
          removingMemberFor
        ) {
          return;
        }

        setResendingInvitationFor(
          companyMemberId
        );

        setResendSuccessFor(null);
        setError("");

        try {
          await resendCompanyInvitation(
            companyMemberId
          );

          setResendSuccessFor(
            companyMemberId
          );
        } catch (requestError) {
          console.error(
            "Unable to resend company invitation:",
            requestError
          );

          setError(
            requestError?.message ||
              "Unable to resend the invitation."
          );
        } finally {
          setResendingInvitationFor(
            null
          );
        }
      },
      [
        isAdmin,
        resendingInvitationFor,
        removingMemberFor,
      ]
    );

  // Open remove confirmation
  const openRemoveMember = useCallback(
    (member) => {
      if (!isAdmin) {
        return;
      }

      const companyMemberId =
        getCompanyMemberId(member);

      if (!companyMemberId) {
        setError(
          "This member does not have a valid company member ID."
        );
        return;
      }

      const memberUserId =
        getUserId(member);

      if (
        currentUserId &&
        memberUserId &&
        String(memberUserId) ===
          String(currentUserId)
      ) {
        setError(
          "You cannot remove your own company membership."
        );
        return;
      }

      setError("");
      setRemoveError("");
      setMemberToRemove(member);
    },
    [
      currentUserId,
      isAdmin,
    ]
  );

  // Close remove confirmation
  const closeRemoveMember =
    useCallback(() => {
      if (removingMemberFor) {
        return;
      }

      setMemberToRemove(null);
      setRemoveError("");
    }, [removingMemberFor]);

  // Confirm removal
  const handleConfirmRemove =
    useCallback(
      async () => {
        if (
          !isAdmin ||
          !memberToRemove
        ) {
          return;
        }

        const companyMemberId =
          getCompanyMemberId(
            memberToRemove
          );

        if (!companyMemberId) {
          setRemoveError(
            "This member does not have a valid company member ID."
          );
          return;
        }

        const memberUserId =
          getUserId(memberToRemove);

        if (
          currentUserId &&
          memberUserId &&
          String(memberUserId) ===
            String(currentUserId)
        ) {
          setRemoveError(
            "You cannot remove your own company membership."
          );
          return;
        }

        setRemovingMemberFor(
          companyMemberId
        );

        setRemoveError("");
        setError("");

        try {
          await deleteCompanyMember(
            companyMemberId
          );

          setMembers(
            (currentMembers) =>
              currentMembers.filter(
                (member) =>
                  String(
                    getCompanyMemberId(
                      member
                    )
                  ) !==
                  String(
                    companyMemberId
                  )
              )
          );

          setMemberToRemove(null);
          setRemoveError("");
        } catch (requestError) {
          console.error(
            "Unable to remove company member:",
            requestError
          );

          setRemoveError(
            requestError?.message ||
              "Unable to remove this company member."
          );
        } finally {
          setRemovingMemberFor(null);
        }
      },
      [
        currentUserId,
        isAdmin,
        memberToRemove,
      ]
    );

  return (
    <>
      <div className="mx-auto w-full max-w-7xl space-y-6">
        {/* HEADER */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400">
                <Users size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-100">
                  Company Directory
                </h1>

                <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Find your company team
                  members, manage invitations
                  and start conversations.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              {isAdmin && (
                <button
                  type="button"
                  onClick={
                    openAddMember
                  }
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 text-sm font-semibold text-white transition hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500/30"
                >
                  <Plus size={17} />
                  Add member
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  loadMembers({
                    refresh: true,
                  })
                }
                disabled={
                  refreshing ||
                  Boolean(removingMemberFor)
                }
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  size={16}
                  className={
                    refreshing
                      ? "animate-spin"
                      : ""
                  }
                />
                Refresh
              </button>
            </div>
          </div>

          {/* SUMMARY */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-green-600 dark:bg-slate-900 dark:text-green-400">
                  <CheckCircle2
                    size={17}
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Active members
                  </p>

                  <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                    {activeCount}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-amber-600 dark:bg-slate-900 dark:text-amber-400">
                  <Clock3
                    size={17}
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Pending invitations
                  </p>

                  <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                    {pendingCount}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SUCCESS */}
        {createSuccess && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400">
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0"
            />

            <div>
              <p className="font-semibold">
                Member added successfully
              </p>

              <p className="mt-1">
                {createSuccess}
              </p>
            </div>
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
            />

            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                Unable to complete request
              </p>

              <p className="mt-1">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setError("")
              }
              className="shrink-0 text-red-500 transition hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* SEARCH */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Search by name, email or role..."
              className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:bg-white focus:ring-2 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:bg-slate-950"
            />
          </div>
        </section>

        {/* DIRECTORY */}
        <section>
          {loading ? (
            <div className="flex min-h-[360px] items-center justify-center rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
              <div className="text-center">
                <Loader2
                  size={30}
                  className="mx-auto animate-spin text-slate-400 dark:text-slate-500"
                />

                <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Loading company directory...
                </p>

                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  Retrieving company members.
                </p>
              </div>
            </div>
          ) : filteredMembers.length ===
            0 ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                <Users
                  size={28}
                  className="text-slate-400 dark:text-slate-500"
                />
              </div>

              <h2 className="mt-4 text-base font-bold text-slate-800 dark:text-slate-100">
                {search
                  ? "No team members found"
                  : "No company members"}
              </h2>

              <p className="mt-1 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                {search
                  ? "Try a different name, email address or role."
                  : "There are currently no other members in your company."}
              </p>

              {!search &&
                isAdmin && (
                  <button
                    type="button"
                    onClick={
                      openAddMember
                    }
                    className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 text-sm font-semibold text-white transition hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500/30"
                  >
                    <UserPlus
                      size={16}
                    />
                    Add your first member
                  </button>
                )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredMembers.map(
                (member) => {
                  const memberId =
                    getCompanyMemberId(
                      member
                    );

                  const userId =
                    getUserId(member);

                  const name =
                    getFullName(member);

                  const email =
                    getEmail(member);

                  const role =
                    getRole(member);

                  const avatar =
                    getAvatar(member);

                  const active =
                    isMemberActive(
                      member
                    );

                  const pending =
                    isInvitationPending(
                      member
                    );

                  const starting =
                    String(
                      startingConversationWith
                    ) ===
                    String(userId);

                  const resending =
                    String(
                      resendingInvitationFor
                    ) ===
                    String(memberId);

                  const resendSuccess =
                    String(
                      resendSuccessFor
                    ) ===
                    String(memberId);

                  const removing =
                    String(
                      removingMemberFor
                    ) ===
                    String(memberId);

                  return (
                    <article
                      key={
                        memberId ||
                        userId ||
                        email
                      }
                      className="group rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:shadow-none dark:hover:bg-slate-900/80 dark:hover:shadow-lg"
                    >
                      <div className="flex items-start gap-4">
                        {avatar ? (
                          <img
                            src={avatar}
                            alt={name}
                            className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-sm font-bold text-green-700 dark:bg-green-950/60 dark:text-green-400">
                            {getInitials(
                              member
                            )}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h2 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                              {name}
                            </h2>

                            {active ? (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Active
                              </span>
                            ) : pending ? (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                                <Clock3
                                  size={11}
                                />
                                Pending
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                Inactive
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <Mail
                              size={13}
                              className="shrink-0"
                            />

                            <span className="truncate">
                              {email ||
                                "No email available"}
                            </span>
                          </div>

                          <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {formatRole(
                              role
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                        {pending ? (
                          <>
                            <div className="mb-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-3 text-xs leading-5 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                              <Clock3
                                size={14}
                                className="mt-0.5 shrink-0"
                              />

                              <p>
                                This member
                                has not
                                accepted
                                their
                                invitation
                                yet.
                              </p>
                            </div>

                            {isAdmin && (
                              <div className="grid gap-2 sm:grid-cols-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleResendInvitation(
                                      member
                                    )
                                  }
                                  disabled={
                                    Boolean(
                                      resendingInvitationFor
                                    ) ||
                                    Boolean(
                                      removingMemberFor
                                    )
                                  }
                                  className="flex h-10 items-center justify-center gap-2 rounded-xl bg-green-600 px-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {resending ? (
                                    <>
                                      <Loader2
                                        size={
                                          16
                                        }
                                        className="animate-spin"
                                      />
                                      Sending...
                                    </>
                                  ) : (
                                    <>
                                      <Mail
                                        size={
                                          16
                                        }
                                      />
                                      Resend
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    openRemoveMember(
                                      member
                                    )
                                  }
                                  disabled={
                                    Boolean(
                                      resendingInvitationFor
                                    ) ||
                                    Boolean(
                                      removingMemberFor
                                    )
                                  }
                                  className="flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30"
                                >
                                  {removing ? (
                                    <>
                                      <Loader2
                                        size={
                                          16
                                        }
                                        className="animate-spin"
                                      />
                                      Removing...
                                    </>
                                  ) : (
                                    <>
                                      <Trash2
                                        size={
                                          16
                                        }
                                      />
                                      Remove
                                    </>
                                  )}
                                </button>
                              </div>
                            )}

                            {resendSuccess && (
                              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2
                                  size={14}
                                />
                                Invitation
                                email sent
                                successfully.
                              </p>
                            )}
                          </>
                        ) : active ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleMessageMember(
                                  member
                                )
                              }
                              disabled={
                                Boolean(
                                  startingConversationWith
                                ) ||
                                Boolean(
                                  removingMemberFor
                                )
                              }
                              className="flex h-10 items-center justify-center gap-2 rounded-xl bg-green-600 px-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {starting ? (
                                <>
                                  <Loader2
                                    size={
                                      16
                                    }
                                    className="animate-spin"
                                  />
                                  Opening...
                                </>
                              ) : (
                                <>
                                  <MessageCircle
                                    size={
                                      17
                                    }
                                  />
                                  Message
                                </>
                              )}
                            </button>

                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() =>
                                  openRemoveMember(
                                    member
                                  )
                                }
                                disabled={
                                  Boolean(
                                    startingConversationWith
                                  ) ||
                                  Boolean(
                                    removingMemberFor
                                  )
                                }
                                className="flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30"
                              >
                                {removing ? (
                                  <>
                                    <Loader2
                                      size={
                                        16
                                      }
                                      className="animate-spin"
                                    />
                                    Removing...
                                  </>
                                ) : (
                                  <>
                                    <Trash2
                                      size={
                                        16
                                      }
                                    />
                                    Remove
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              <ShieldCheck
                                size={16}
                              />
                              Account inactive
                            </div>

                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() =>
                                  openRemoveMember(
                                    member
                                  )
                                }
                                disabled={
                                  Boolean(
                                    removingMemberFor
                                  )
                                }
                                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30"
                              >
                                {removing ? (
                                  <>
                                    <Loader2
                                      size={
                                        16
                                      }
                                      className="animate-spin"
                                    />
                                    Removing...
                                  </>
                                ) : (
                                  <>
                                    <Trash2
                                      size={
                                        16
                                      }
                                    />
                                    Remove member
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                }
              )}
            </div>
          )}
        </section>
      </div>

      {/* ADD MEMBER MODAL */}
      {showAddMember && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-member-title"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              closeAddMember();
            }
          }}
        >
          <div className="max-h-[95vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:max-w-xl sm:rounded-3xl">
            <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-5 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400">
                  <UserPlus
                    size={19}
                  />
                </div>

                <div>
                  <h2
                    id="add-member-title"
                    className="text-lg font-bold text-slate-950 dark:text-slate-100"
                  >
                    Add company member
                  </h2>

                  <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                    Create an account and
                    send an invitation to
                    join your company.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={
                  closeAddMember
                }
                disabled={
                  creatingMember
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close add member dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={
                handleCreateMember
              }
              className="space-y-5 p-5 sm:p-6"
            >
              {formError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-5 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                  <AlertCircle
                    size={16}
                    className="mt-0.5 shrink-0"
                  />

                  <p>
                    {formError}
                  </p>
                </div>
              )}

              {createSuccess && (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs leading-5 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400">
                  <CheckCircle2
                    size={16}
                    className="mt-0.5 shrink-0"
                  />

                  <p>
                    {createSuccess}
                  </p>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="member-first-name"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    First name
                  </label>

                  <input
                    id="member-first-name"
                    name="firstName"
                    type="text"
                    value={
                      memberForm.firstName
                    }
                    onChange={
                      handleFormChange
                    }
                    placeholder="e.g. John"
                    autoComplete="given-name"
                    disabled={
                      creatingMember
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/10 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:disabled:bg-slate-800"
                  />
                </div>

                <div>
                  <label
                    htmlFor="member-last-name"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Last name
                  </label>

                  <input
                    id="member-last-name"
                    name="lastName"
                    type="text"
                    value={
                      memberForm.lastName
                    }
                    onChange={
                      handleFormChange
                    }
                    placeholder="e.g. Smith"
                    autoComplete="family-name"
                    disabled={
                      creatingMember
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/10 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:disabled:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="member-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Email address
                </label>

                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                  />

                  <input
                    id="member-email"
                    name="email"
                    type="email"
                    value={
                      memberForm.email
                    }
                    onChange={
                      handleFormChange
                    }
                    placeholder="name@company.com"
                    autoComplete="email"
                    disabled={
                      creatingMember
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/10 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:disabled:bg-slate-800"
                  />
                </div>

                <p className="mt-1.5 text-[11px] leading-5 text-slate-400 dark:text-slate-500">
                  This email address will
                  receive the invitation.
                </p>
              </div>

              <div>
                <label
                  htmlFor="member-phone"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Phone
                  <span className="ml-1 font-normal text-slate-400 dark:text-slate-500">
                    Optional
                  </span>
                </label>

                <input
                  id="member-phone"
                  name="phone"
                  type="tel"
                  value={
                    memberForm.phone
                  }
                  onChange={
                    handleFormChange
                  }
                  placeholder="+234..."
                  autoComplete="tel"
                  disabled={
                    creatingMember
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/10 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:disabled:bg-slate-800"
                />
              </div>

              <div>
                <label
                  htmlFor="member-role"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Company role
                </label>

                <DropdownSelect
                  id="member-role"
                  name="role"
                  value={
                    memberForm.role
                  }
                  onChange={
                    handleFormChange
                  }
                  disabled={
                    creatingMember
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-500/10 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:disabled:bg-slate-800"
                >
                  {ROLE_OPTIONS.map(
                    (option) => (
                      <option
                        key={
                          option.value
                        }
                        value={
                          option.value
                        }
                      >
                        {
                          option.label
                        }
                      </option>
                    )
                  )}
                </DropdownSelect>

                {memberForm.role && (
                  <p className="mt-1.5 text-[11px] leading-5 text-slate-400 dark:text-slate-500">
                    {
                      ROLE_OPTIONS.find(
                        (option) =>
                          option.value ===
                          memberForm.role
                      )?.description
                    }
                  </p>
                )}
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <Mail
                  size={17}
                  className="mt-0.5 shrink-0 text-green-600 dark:text-green-400"
                />

                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Invitation email
                  </p>

                  <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                    The new member will
                    receive a secure invitation
                    link and create their own
                    password. Their account
                    remains pending until they
                    accept the invitation.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={
                    closeAddMember
                  }
                  disabled={
                    creatingMember
                  }
                  className="h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    creatingMember
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creatingMember ? (
                    <>
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />
                      Creating...
                    </>
                  ) : (
                    <>
                      <UserPlus
                        size={17}
                      />
                      Add & send invitation
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REMOVE MEMBER CONFIRMATION MODAL */}
      {memberToRemove && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-member-title"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              closeRemoveMember();
            }
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-slate-900">
            {/* MODAL HEADER */}
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-5 dark:border-slate-800 sm:px-6">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400">
                  <Trash2
                    size={19}
                  />
                </div>

                <div>
                  <h2
                    id="remove-member-title"
                    className="text-lg font-bold text-slate-950 dark:text-slate-100"
                  >
                    Remove member?
                  </h2>

                  <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                    This action removes the
                    member from your company.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={
                  closeRemoveMember
                }
                disabled={
                  Boolean(
                    removingMemberFor
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close remove member dialog"
              >
                <X size={18} />
              </button>
            </div>

            {/* MODAL CONTENT */}
            <div className="p-5 sm:p-6">
              <div className="rounded-2xl border border-red-100 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                <div className="flex items-center gap-3">
                  {getAvatar(
                    memberToRemove
                  ) ? (
                    <img
                      src={getAvatar(
                        memberToRemove
                      )}
                      alt={getFullName(
                        memberToRemove
                      )}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-sm font-bold text-green-700 dark:bg-green-950/60 dark:text-green-400">
                      {getInitials(
                        memberToRemove
                      )}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {getFullName(
                        memberToRemove
                      )}
                    </p>

                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {getEmail(
                        memberToRemove
                      ) ||
                        "No email available"}
                    </p>

                    <p className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {formatRole(
                        getRole(
                          memberToRemove
                        )
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                <AlertCircle
                  size={16}
                  className="mt-0.5 shrink-0 text-slate-400 dark:text-slate-500"
                />

                <p>
                  The member will lose access
                  to this company's workspace.
                  Their personal user account
                  will not be deleted.
                  {isInvitationPending(
                    memberToRemove
                  )
                    ? " Any pending invitation will also be revoked."
                    : ""}
                </p>
              </div>

              {removeError && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-5 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                  <AlertCircle
                    size={16}
                    className="mt-0.5 shrink-0"
                  />

                  <p>
                    {removeError}
                  </p>
                </div>
              )}

              {/* ACTIONS */}
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={
                    closeRemoveMember
                  }
                  disabled={
                    Boolean(
                      removingMemberFor
                    )
                  }
                  className="h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={
                    handleConfirmRemove
                  }
                  disabled={
                    Boolean(
                      removingMemberFor
                    )
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {removingMemberFor ? (
                    <>
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />
                      Removing...
                    </>
                  ) : (
                    <>
                      <Trash2
                        size={17}
                      />
                      Remove member
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}