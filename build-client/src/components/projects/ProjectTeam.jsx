import DropdownSelect from "@/components/ui/DropdownSelect";
import {
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  addProjectMember,
  createCompanyMember,
  getCompanyMembers,
  getProjectMembers,
  removeProjectMember,
  updateProjectMember,
} from "@/services/projectMemberService";

/*
|--------------------------------------------------------------------------
| PROJECT ROLES
|--------------------------------------------------------------------------
*/

const PROJECT_ROLES = [
  {
    value: "project_manager",
    label: "Project Manager",
  },
  {
    value: "site_engineer",
    label: "Site Engineer",
  },
  {
    value: "worker",
    label: "Worker",
  },
  {
    value: "client",
    label: "Client",
  },
  {
    value: "member",
    label: "Member",
  },
];

/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function getFullName(member) {
  return [
    member?.first_name,
    member?.last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}

function getInitials(member) {
  const first =
    member?.first_name?.[0] || "";

  const last =
    member?.last_name?.[0] || "";

  const initials =
    `${first}${last}`.toUpperCase();

  return initials || "U";
}

function getRoleLabel(role) {
  return (
    PROJECT_ROLES.find(
      (item) => item.value === role
    )?.label ||
    role ||
    "Member"
  );
}

function getErrorMessage(
  error,
  fallback
) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

/*
|--------------------------------------------------------------------------
| AVATAR
|--------------------------------------------------------------------------
*/

function Avatar({
  member,
  size = "md",
}) {
  const sizeClass =
    size === "sm"
      ? "h-9 w-9 text-xs"
      : "h-11 w-11 text-sm";

  if (member?.avatar_url) {
    return (
      <img
        src={member.avatar_url}
        alt={
          getFullName(member) ||
          "Project member"
        }
        className={`${sizeClass} shrink-0 rounded-2xl object-cover`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-2xl bg-green-100 font-bold text-green-700`}
    >
      {getInitials(member)}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| ROLE BADGE
|--------------------------------------------------------------------------
*/

function RoleBadge({ role }) {
  const styles = {
    project_manager:
      "bg-purple-50 text-purple-700 border-purple-100",

    site_engineer:
      "bg-blue-50 text-blue-700 border-blue-100",

    worker:
      "bg-amber-50 text-amber-700 border-amber-100",

    client:
      "bg-green-50 text-green-700 border-green-100",

    member:
      "bg-slate-50 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        styles[role] ||
        "border-slate-200 bg-slate-50 text-slate-700"
      }`}
    >
      {getRoleLabel(role)}
    </span>
  );
}

/*
|--------------------------------------------------------------------------
| ADD MEMBER MODAL
|--------------------------------------------------------------------------
*/

function AddMemberModal({
  open,
  onClose,
  members,
  assignedMemberIds,
  onAddExisting,
  onCreateAndAdd,
  adding,
  creating,
  error,
  loadingMembers,
}) {
  const [mode, setMode] =
    useState("existing");

  const [
    selectedMemberId,
    setSelectedMemberId,
  ] = useState("");

  const [
    selectedRole,
    setSelectedRole,
  ] = useState("member");

  const [
    firstName,
    setFirstName,
  ] = useState("");

  const [
    lastName,
    setLastName,
  ] = useState("");

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    phone,
    setPhone,
  ] = useState("");

  /*
  |--------------------------------------------------------------------------
  | Available company members
  |--------------------------------------------------------------------------
  */

  const availableMembers =
    useMemo(() => {
      return members.filter(
        (member) =>
          !assignedMemberIds.has(
            String(
              member.company_member_id
            )
          )
      );
    }, [
      members,
      assignedMemberIds,
    ]);

  /*
  |--------------------------------------------------------------------------
  | Reset modal
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!open) {
      setMode("existing");
      setSelectedMemberId("");
      setSelectedRole("member");
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
    }
  }, [open]);

  /*
  |--------------------------------------------------------------------------
  | Select first available member
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!open) {
      return;
    }

    if (
      availableMembers.length === 0
    ) {
      setSelectedMemberId("");
      return;
    }

    const stillAvailable =
      availableMembers.some(
        (member) =>
          String(
            member.company_member_id
          ) ===
          String(selectedMemberId)
      );

    if (!stillAvailable) {
      setSelectedMemberId(
        String(
          availableMembers[0]
            .company_member_id
        )
      );
    }
  }, [
    open,
    availableMembers,
    selectedMemberId,
  ]);

  if (!open) {
    return null;
  }

  async function handleExistingSubmit(
    event
  ) {
    event.preventDefault();

    if (!selectedMemberId) {
      return;
    }

    await onAddExisting({
      companyMemberId:
        selectedMemberId,
      role: selectedRole,
    });
  }

  async function handleCreateSubmit(
    event
  ) {
    event.preventDefault();

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim()
    ) {
      return;
    }

    await onCreateAndAdd({
      firstName,
      lastName,
      email,
      phone,
      role: selectedRole,
    });
  }

  const busy =
    adding || creating;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">

        {/* Header */}

        <div className="flex items-start justify-between border-b border-slate-100 p-6">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-50">
              <UserPlus
                size={20}
                className="text-green-600"
              />
            </div>

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Add Project Member
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Assign an existing company member or
              create a new one.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        {/* Mode switch */}

        <div className="px-6 pt-6">
          <div className="grid grid-cols-2 rounded-2xl bg-slate-100 p-1">

            <button
              type="button"
              onClick={() =>
                setMode("existing")
              }
              disabled={busy}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                mode === "existing"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Existing Member
            </button>

            <button
              type="button"
              onClick={() =>
                setMode("new")
              }
              disabled={busy}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                mode === "new"
                  ? "bg-white text-green-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              + New Member
            </button>

          </div>
        </div>

        {/* Error */}

        {error && (
          <div className="mx-6 mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Existing member */}

        {mode === "existing" && (
          <form
            onSubmit={
              handleExistingSubmit
            }
            className="space-y-5 p-6"
          >
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Company Member
              </label>

              {loadingMembers ? (
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                  <RefreshCw
                    size={16}
                    className="animate-spin"
                  />
                  Loading company members...
                </div>
              ) : (
                <>
                  <DropdownSelect
                    value={
                      selectedMemberId
                    }
                    onChange={(event) =>
                      setSelectedMemberId(
                        event.target.value
                      )
                    }
                    disabled={
                      busy ||
                      availableMembers.length ===
                        0
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50"
                  >
                    <option value="">
                      Select a company member
                    </option>

                    {availableMembers.map(
                      (member) => (
                        <option
                          key={
                            member.company_member_id
                          }
                          value={
                            member.company_member_id
                          }
                        >
                          {getFullName(
                            member
                          ) ||
                            member.email ||
                            "Unnamed Member"}
                        </option>
                      )
                    )}
                  </DropdownSelect>

                  {availableMembers.length ===
                    0 && (
                    <p className="mt-2 text-xs text-slate-500">
                      No unassigned company
                      members are available.
                      Use the{" "}
                      <strong>
                        New Member
                      </strong>{" "}
                      option to create one.
                    </p>
                  )}
                </>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Project Role
              </label>

              <DropdownSelect
                value={selectedRole}
                onChange={(event) =>
                  setSelectedRole(
                    event.target.value
                  )
                }
                disabled={busy}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50"
              >
                {PROJECT_ROLES.map(
                  (role) => (
                    <option
                      key={role.value}
                      value={role.value}
                    >
                      {role.label}
                    </option>
                  )
                )}
              </DropdownSelect>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  busy ||
                  loadingMembers ||
                  !selectedMemberId ||
                  availableMembers.length ===
                    0
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {adding ? (
                  <>
                    <RefreshCw
                      size={16}
                      className="animate-spin"
                    />
                    Adding...
                  </>
                ) : (
                  <>
                    <Plus size={16} />
                    Add Member
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Create new member */}

        {mode === "new" && (
          <form
            onSubmit={
              handleCreateSubmit
            }
            className="space-y-5 p-6"
          >
            <div className="grid gap-4 sm:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  First Name
                </label>

                <input
                  type="text"
                  value={firstName}
                  onChange={(event) =>
                    setFirstName(
                      event.target.value
                    )
                  }
                  placeholder="e.g. John"
                  disabled={busy}
                  autoComplete="given-name"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Last Name
                </label>

                <input
                  type="text"
                  value={lastName}
                  onChange={(event) =>
                    setLastName(
                      event.target.value
                    )
                  }
                  placeholder="e.g. Smith"
                  disabled={busy}
                  autoComplete="family-name"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50"
                />
              </div>

            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email
              </label>

              <input
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(
                    event.target.value
                  )
                }
                placeholder="member@company.com"
                disabled={busy}
                autoComplete="email"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Phone
                <span className="ml-1 font-normal text-slate-400">
                  (optional)
                </span>
              </label>

              <input
                type="tel"
                value={phone}
                onChange={(event) =>
                  setPhone(
                    event.target.value
                  )
                }
                placeholder="08012345678"
                disabled={busy}
                autoComplete="tel"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Project Role
              </label>

              <DropdownSelect
                value={selectedRole}
                onChange={(event) =>
                  setSelectedRole(
                    event.target.value
                  )
                }
                disabled={busy}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50"
              >
                {PROJECT_ROLES.map(
                  (role) => (
                    <option
                      key={role.value}
                      value={role.value}
                    >
                      {role.label}
                    </option>
                  )
                )}
              </DropdownSelect>
            </div>

            <div className="rounded-2xl border border-green-100 bg-green-50 px-4 py-3 text-xs leading-5 text-green-700">
              The new member will be saved to your
              company and immediately assigned to
              this project.
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  busy ||
                  !firstName.trim() ||
                  !lastName.trim() ||
                  !email.trim()
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? (
                  <>
                    <RefreshCw
                      size={16}
                      className="animate-spin"
                    />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlus size={16} />
                    Create & Add
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| PROJECT TEAM
|--------------------------------------------------------------------------
*/

export default function ProjectTeam({
  projectId,
}) {
  const [members, setMembers] =
    useState([]);

  const [
    companyMembers,
    setCompanyMembers,
  ] = useState([]);

  const [loading, setLoading] =
    useState(true);

  const [
    loadingCompanyMembers,
    setLoadingCompanyMembers,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const [modalError, setModalError] =
    useState("");

  const [isAddOpen, setIsAddOpen] =
    useState(false);

  const [adding, setAdding] =
    useState(false);

  const [creating, setCreating] =
    useState(false);

  const [
    updatingMemberId,
    setUpdatingMemberId,
  ] = useState(null);

  const [
    removingMemberId,
    setRemovingMemberId,
  ] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | LOAD PROJECT MEMBERS
  |--------------------------------------------------------------------------
  */

  const loadMembers =
    useCallback(async () => {
      if (!projectId) {
        setMembers([]);
        setError(
          "Project ID is missing."
        );
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data =
          await getProjectMembers(
            projectId
          );

        setMembers(
          Array.isArray(data)
            ? data
            : []
        );
      } catch (err) {
        console.error(
          "Failed to load project members:",
          err
        );

        setMembers([]);

        setError(
          getErrorMessage(
            err,
            "Unable to load the project team."
          )
        );
      } finally {
        setLoading(false);
      }
    }, [projectId]);

  /*
  |--------------------------------------------------------------------------
  | LOAD COMPANY MEMBERS
  |--------------------------------------------------------------------------
  */

  const loadCompanyMembers =
    useCallback(async () => {
      try {
        setLoadingCompanyMembers(true);
        setModalError("");

        const data =
          await getCompanyMembers();

        setCompanyMembers(
          Array.isArray(data)
            ? data
            : []
        );
      } catch (err) {
        console.error(
          "Failed to load company members:",
          err
        );

        setCompanyMembers([]);

        setModalError(
          getErrorMessage(
            err,
            "Unable to retrieve company members."
          )
        );
      } finally {
        setLoadingCompanyMembers(false);
      }
    }, []);

  /*
  |--------------------------------------------------------------------------
  | INITIAL LOAD
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  /*
  |--------------------------------------------------------------------------
  | ASSIGNED MEMBER IDS
  |--------------------------------------------------------------------------
  */

  const assignedMemberIds =
    useMemo(
      () =>
        new Set(
          members
            .map(
              (member) =>
                member?.company_member_id
            )
            .filter(Boolean)
            .map(String)
        ),
      [members]
    );

  /*
  |--------------------------------------------------------------------------
  | OPEN ADD MODAL
  |--------------------------------------------------------------------------
  */

  async function handleOpenAdd() {
    setModalError("");
    setIsAddOpen(true);

    await loadCompanyMembers();
  }

  /*
  |--------------------------------------------------------------------------
  | CLOSE ADD MODAL
  |--------------------------------------------------------------------------
  */

  function handleCloseAdd() {
    if (
      adding ||
      creating
    ) {
      return;
    }

    setIsAddOpen(false);
    setModalError("");
  }

  /*
  |--------------------------------------------------------------------------
  | ADD EXISTING MEMBER
  |--------------------------------------------------------------------------
  */

  async function handleAddExisting({
    companyMemberId,
    role,
  }) {
    if (!projectId) {
      setModalError(
        "Project ID is missing."
      );
      return;
    }

    if (
      assignedMemberIds.has(
        String(companyMemberId)
      )
    ) {
      setModalError(
        "This member is already assigned to the project."
      );
      return;
    }

    try {
      setAdding(true);
      setModalError("");

      await addProjectMember({
        projectId,
        companyMemberId,
        role,
      });

      await Promise.all([
        loadMembers(),
        loadCompanyMembers(),
      ]);

      setIsAddOpen(false);
    } catch (err) {
      console.error(
        "Failed to add project member:",
        err
      );

      setModalError(
        getErrorMessage(
          err,
          "Unable to add this member."
        )
      );
    } finally {
      setAdding(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | CREATE COMPANY MEMBER + ASSIGN
  |--------------------------------------------------------------------------
  */

  async function handleCreateAndAdd({
    firstName,
    lastName,
    email,
    phone,
    role,
  }) {
    if (!projectId) {
      setModalError(
        "Project ID is missing."
      );
      return;
    }

    try {
      setCreating(true);
      setModalError("");

      const createdMember =
        await createCompanyMember({
          firstName,
          lastName,
          email,
          phone,
          role,
        });

      /*
      |--------------------------------------------------------------------------
      | Support the API response shape.
      |--------------------------------------------------------------------------
      */

      const companyMemberId =
        createdMember?.company_member_id ||
        createdMember?.id ||
        createdMember?.companyMemberId;

      if (!companyMemberId) {
        throw new Error(
          "The member was created, but no company member ID was returned."
        );
      }

      await addProjectMember({
        projectId,
        companyMemberId,
        role,
      });

      await Promise.all([
        loadMembers(),
        loadCompanyMembers(),
      ]);

      setIsAddOpen(false);
    } catch (err) {
      console.error(
        "Failed to create and add project member:",
        err
      );

      setModalError(
        getErrorMessage(
          err,
          "Unable to create and add this member."
        )
      );
    } finally {
      setCreating(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | UPDATE PROJECT ROLE
  |--------------------------------------------------------------------------
  */

  async function handleRoleChange(
    memberId,
    role
  ) {
    if (!projectId || !memberId) {
      return;
    }

    try {
      setUpdatingMemberId(memberId);
      setError("");

      const updated =
        await updateProjectMember({
          projectId,
          memberId,
          role,
        });

      setMembers((current) =>
        current.map((member) =>
          String(member.id) ===
          String(memberId)
            ? {
                ...member,
                ...(updated || {}),
                role,
              }
            : member
        )
      );
    } catch (err) {
      console.error(
        "Failed to update project member:",
        err
      );

      setError(
        getErrorMessage(
          err,
          "Unable to update the project role."
        )
      );

      await loadMembers();
    } finally {
      setUpdatingMemberId(null);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | REMOVE PROJECT MEMBER
  |--------------------------------------------------------------------------
  */

  async function handleRemove(
    member
  ) {
    if (!projectId || !member?.id) {
      return;
    }

    const name =
      getFullName(member) ||
      member?.email ||
      "this member";

    const confirmed =
      window.confirm(
        `Remove ${name} from this project?`
      );

    if (!confirmed) {
      return;
    }

    try {
      setRemovingMemberId(
        member.id
      );

      setError("");

      await removeProjectMember({
        projectId,
        memberId: member.id,
      });

      setMembers((current) =>
        current.filter(
          (item) =>
            String(item.id) !==
            String(member.id)
        )
      );

      await loadCompanyMembers();
    } catch (err) {
      console.error(
        "Failed to remove project member:",
        err
      );

      setError(
        getErrorMessage(
          err,
          "Unable to remove this member."
        )
      );
    } finally {
      setRemovingMemberId(null);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

        {/* Header */}

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-50">
              <Users
                size={20}
                className="text-green-600"
              />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Project Team
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                People assigned to this project and
                their project responsibilities.
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            disabled={!projectId}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-green-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UserPlus size={17} />
            Add Member
          </button>
        </div>

        {/* Error */}

        {error && (
          <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3">

            <p className="text-sm font-medium text-red-700">
              {error}
            </p>

            <button
              type="button"
              onClick={loadMembers}
              disabled={loading}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-red-700 shadow-sm disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />
              Retry
            </button>

          </div>
        )}

        {/* Loading */}

        {loading ? (
          <div className="mt-7 space-y-3">

            {[1, 2, 3].map(
              (item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-2xl border border-slate-100 p-4"
                >
                  <div className="flex items-center gap-4">

                    <div className="h-11 w-11 rounded-2xl bg-slate-100" />

                    <div className="flex-1">

                      <div className="h-4 w-40 rounded bg-slate-100" />

                      <div className="mt-2 h-3 w-56 rounded bg-slate-100" />

                    </div>

                    <div className="hidden h-7 w-24 rounded-full bg-slate-100 sm:block" />

                  </div>
                </div>
              )
            )}

          </div>
        ) : members.length === 0 ? (

          /* Empty */

          <div className="mt-7 rounded-3xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
              <Users
                size={24}
                className="text-slate-400"
              />
            </div>

            <h3 className="mt-4 font-semibold text-slate-800">
              No project members yet
            </h3>

            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
              Add the engineers, workers, managers,
              clients and other people responsible for
              this project.
            </p>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
            >
              <UserPlus size={16} />
              Add First Member
            </button>

          </div>

        ) : (

          /* Members */

          <div className="mt-7 overflow-hidden rounded-2xl border border-slate-200">

            <div className="hidden grid-cols-[minmax(0,1fr)_180px_110px] items-center gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400 md:grid">
              <span>Member</span>
              <span>Project Role</span>
              <span className="text-right">
                Actions
              </span>
            </div>

            <div className="divide-y divide-slate-100">

              {members.map(
                (member) => {
                  const fullName =
                    getFullName(
                      member
                    ) ||
                    member.email ||
                    "Unnamed Member";

                  const isUpdating =
                    String(
                      updatingMemberId
                    ) ===
                    String(
                      member.id
                    );

                  const isRemoving =
                    String(
                      removingMemberId
                    ) ===
                    String(
                      member.id
                    );

                  const busy =
                    isUpdating ||
                    isRemoving;

                  return (
                    <div
                      key={member.id}
                      className="grid gap-4 px-5 py-4 transition hover:bg-slate-50 md:grid-cols-[minmax(0,1fr)_180px_110px] md:items-center"
                    >

                      {/* Member */}

                      <div className="flex min-w-0 items-center gap-3">

                        <Avatar
                          member={
                            member
                          }
                        />

                        <div className="min-w-0">

                          <p className="truncate font-semibold text-slate-900">
                            {fullName}
                          </p>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">

                            {member.email && (
                              <span className="truncate">
                                {
                                  member.email
                                }
                              </span>
                            )}

                            {member.phone && (
                              <>
                                <span className="hidden sm:inline">
                                  •
                                </span>

                                <span>
                                  {
                                    member.phone
                                  }
                                </span>
                              </>
                            )}

                          </div>

                          <div className="mt-2 md:hidden">
                            <RoleBadge
                              role={
                                member.role
                              }
                            />
                          </div>

                        </div>
                      </div>

                      {/* Role */}

                      <div>

                        <div className="hidden md:block">

                          <DropdownSelect
                            value={
                              member.role ||
                              "member"
                            }
                            onChange={(
                              event
                            ) =>
                              handleRoleChange(
                                member.id,
                                event
                                  .target
                                  .value
                              )
                            }
                            disabled={
                              busy
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50"
                          >

                            {PROJECT_ROLES.map(
                              (
                                role
                              ) => (
                                <option
                                  key={
                                    role.value
                                  }
                                  value={
                                    role.value
                                  }
                                >
                                  {
                                    role.label
                                  }
                                </option>
                              )
                            )}

                          </DropdownSelect>

                        </div>

                        <div className="mt-3 md:hidden">

                          <DropdownSelect
                            value={
                              member.role ||
                              "member"
                            }
                            onChange={(
                              event
                            ) =>
                              handleRoleChange(
                                member.id,
                                event
                                  .target
                                  .value
                              )
                            }
                            disabled={
                              busy
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50"
                          >

                            {PROJECT_ROLES.map(
                              (
                                role
                              ) => (
                                <option
                                  key={
                                    role.value
                                  }
                                  value={
                                    role.value
                                  }
                                >
                                  {
                                    role.label
                                  }
                                </option>
                              )
                            )}

                          </DropdownSelect>

                        </div>

                      </div>

                      {/* Actions */}

                      <div className="flex justify-end">

                        <button
                          type="button"
                          onClick={() =>
                            handleRemove(
                              member
                            )
                          }
                          disabled={
                            busy
                          }
                          className="inline-flex items-center gap-2 rounded-xl border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >

                          {isRemoving ? (
                            <RefreshCw
                              size={14}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2
                              size={14}
                            />
                          )}

                          <span className="hidden sm:inline">
                            Remove
                          </span>

                        </button>

                      </div>

                    </div>
                  );
                }
              )}

            </div>
          </div>
        )}

        {/* Footer */}

        {members.length > 0 && (
          <div className="mt-5 flex items-center justify-between gap-4">

            <p className="text-xs text-slate-400">
              {members.length}{" "}
              {members.length === 1
                ? "member"
                : "members"}{" "}
              assigned
            </p>

            <button
              type="button"
              onClick={
                loadMembers
              }
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                size={13}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>

          </div>
        )}

      </section>

      {/* Add Member Modal */}

      <AddMemberModal
        open={isAddOpen}
        onClose={
          handleCloseAdd
        }
        members={
          companyMembers
        }
        assignedMemberIds={
          assignedMemberIds
        }
        onAddExisting={
          handleAddExisting
        }
        onCreateAndAdd={
          handleCreateAndAdd
        }
        adding={adding}
        creating={creating}
        error={modalError}
        loadingMembers={
          loadingCompanyMembers
        }
      />
    </>
  );
}