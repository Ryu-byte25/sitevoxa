import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Plus,
  RefreshCw,
  TrendingUp,
} from "lucide-react";

import Progress from "@/components/ui/Progress";

import {
  createProjectMilestone,
  createProjectProgressUpdate,
  getProjectProgress,
  updateProjectMilestoneStatus,
} from "@/services/projectService";


const statuses = [
  "pending",
  "in_progress",
  "completed",
  "blocked",
];


const label = (value) =>
  String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );


const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-NG", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";


export default function ProjectProgress() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [update, setUpdate] = useState({
    actualProgress: "",
    plannedProgress: "",
    note: "",
  });

  const [milestone, setMilestone] = useState({
    title: "",
    targetDate: "",
    weight: "",
    description: "",
  });


  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result =
        await getProjectProgress(projectId);

      setData(result);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err.message ||
          "Unable to load progress."
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);


  useEffect(() => {
    load();
  }, [load]);


  useEffect(() => {
    if (
      data?.project &&
      update.actualProgress === ""
    ) {
      setUpdate((current) => ({
        ...current,
        actualProgress: String(
          data.project.progress ?? 0
        ),
      }));
    }
  }, [data, update.actualProgress]);


  const actual =
    Number(data?.project?.progress || 0);

  const planned =
    data?.planned_progress_today;

  const variance =
    Number(data?.variance);


  const completedMilestones = useMemo(
    () =>
      data?.milestones?.filter(
        (milestone) =>
          milestone.status === "completed"
      ).length || 0,
    [data]
  );


  async function saveUpdate(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      await createProjectProgressUpdate(
        projectId,
        {
          actualProgress: Number(
            update.actualProgress
          ),

          plannedProgress:
            update.plannedProgress === ""
              ? null
              : Number(
                  update.plannedProgress
                ),

          note: update.note,
        }
      );

      setUpdate((current) => ({
        ...current,
        note: "",
      }));

      await load();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err.message
      );
    } finally {
      setSaving(false);
    }
  }


  async function saveMilestone(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      await createProjectMilestone(
        projectId,
        {
          ...milestone,

          weight:
            Number(milestone.weight) || 0,
        }
      );

      setMilestone({
        title: "",
        targetDate: "",
        weight: "",
        description: "",
      });

      await load();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err.message
      );
    } finally {
      setSaving(false);
    }
  }


  async function changeStatus(
    milestoneId,
    status
  ) {
    try {
      setError("");

      await updateProjectMilestoneStatus(
        projectId,
        milestoneId,
        status
      );

      await load();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err.message
      );
    }
  }


  if (loading) {
    return (
      <div className="py-24 text-center text-sm text-slate-500">
        Loading project progress…
      </div>
    );
  }


  if (!data) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-red-700">
        {error ||
          "Progress data unavailable."}
      </div>
    );
  }


  return (
    <div className="space-y-6 pb-10">

      {/* HEADER ACTIONS */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <button
          onClick={() =>
            navigate(
              `/projects/${projectId}`
            )
          }
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          <ArrowLeft size={16} />
          Project
        </button>

        <button
          onClick={load}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          <RefreshCw size={16} />
          Refresh
        </button>

      </div>


      {/* HERO */}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">

        <div className="flex items-start gap-4">

          <div className="rounded-2xl bg-green-50 p-3 text-green-700 dark:bg-green-950/40 dark:text-green-400">
            <TrendingUp />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Project Progress
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              {data.project.name}
              {" · "}
              planned vs actual delivery
            </p>
          </div>

        </div>

        <div className="mt-7">
          <Progress
            value={actual}
            showLabel
          />
        </div>

      </section>


      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}


      {/* KPI CARDS */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <MetricCard
          icon={TrendingUp}
          title="Actual"
          value={`${actual}%`}
        />

        <MetricCard
          icon={CalendarDays}
          title="Planned today"
          value={
            planned == null
              ? "—"
              : `${planned}%`
          }
        />

        <MetricCard
          icon={ClipboardList}
          title="Variance"
          value={
            planned == null
              ? "—"
              : `${
                  variance > 0 ? "+" : ""
                }${variance}%`
          }
        />

        <MetricCard
          icon={CheckCircle2}
          title="Milestones"
          value={`${completedMilestones}/${
            data.milestones?.length || 0
          }`}
        />

      </section>


      {/* FORMS */}

      <section className="grid gap-6 xl:grid-cols-2">

        <form
          onSubmit={saveUpdate}
          className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-bold text-slate-900 dark:text-white">
            Record progress update
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">

            <input
              required
              type="number"
              min="0"
              max="100"
              value={update.actualProgress}
              onChange={(event) =>
                setUpdate({
                  ...update,
                  actualProgress:
                    event.target.value,
                })
              }
              placeholder="Actual %"
              className="rounded-xl border border-slate-200 bg-transparent px-4 py-3 dark:border-slate-700"
            />

            <input
              type="number"
              min="0"
              max="100"
              value={
                update.plannedProgress
              }
              onChange={(event) =>
                setUpdate({
                  ...update,
                  plannedProgress:
                    event.target.value,
                })
              }
              placeholder="Planned % (optional)"
              className="rounded-xl border border-slate-200 bg-transparent px-4 py-3 dark:border-slate-700"
            />

          </div>

          <textarea
            value={update.note}
            onChange={(event) =>
              setUpdate({
                ...update,
                note: event.target.value,
              })
            }
            placeholder="Site update / reason for variance"
            className="mt-4 min-h-28 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 dark:border-slate-700"
          />

          <button
            disabled={saving}
            className="mt-4 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            Save update
          </button>

        </form>


        <form
          onSubmit={saveMilestone}
          className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-bold text-slate-900 dark:text-white">
            Add milestone
          </h2>

          <input
            required
            value={milestone.title}
            onChange={(event) =>
              setMilestone({
                ...milestone,
                title: event.target.value,
              })
            }
            placeholder="Milestone title"
            className="mt-5 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 dark:border-slate-700"
          />

          <div className="mt-4 grid gap-4 sm:grid-cols-2">

            <input
              type="date"
              value={milestone.targetDate}
              onChange={(event) =>
                setMilestone({
                  ...milestone,
                  targetDate:
                    event.target.value,
                })
              }
              className="rounded-xl border border-slate-200 bg-transparent px-4 py-3 dark:border-slate-700"
            />

            <input
              type="number"
              min="0"
              max="100"
              value={milestone.weight}
              onChange={(event) =>
                setMilestone({
                  ...milestone,
                  weight:
                    event.target.value,
                })
              }
              placeholder="Weight %"
              className="rounded-xl border border-slate-200 bg-transparent px-4 py-3 dark:border-slate-700"
            />

          </div>

          <textarea
            value={milestone.description}
            onChange={(event) =>
              setMilestone({
                ...milestone,
                description:
                  event.target.value,
              })
            }
            placeholder="Description"
            className="mt-4 min-h-20 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 dark:border-slate-700"
          />

          <button
            disabled={saving}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-slate-900"
          >
            <Plus size={16} />
            Add milestone
          </button>

        </form>

      </section>


      {/* MILESTONES */}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">

        <h2 className="font-bold text-slate-900 dark:text-white">
          Milestones
        </h2>

        <div className="mt-5 space-y-3">

          {data.milestones?.length ? (
            data.milestones.map(
              (milestone) => (
                <div
                  key={milestone.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {milestone.title}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Target{" "}
                      {formatDate(
                        milestone.target_date
                      )}
                      {" · "}
                      Weight{" "}
                      {Number(
                        milestone.weight || 0
                      )}
                      %
                    </p>
                  </div>

                  <select
                    value={milestone.status}
                    onChange={(event) =>
                      changeStatus(
                        milestone.id,
                        event.target.value
                      )
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    {statuses.map(
                      (status) => (
                        <option
                          key={status}
                          value={status}
                        >
                          {label(status)}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )
            )
          ) : (
            <p className="text-sm text-slate-500">
              No milestones yet.
            </p>
          )}

        </div>

      </section>


      {/* HISTORY */}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">

        <h2 className="font-bold text-slate-900 dark:text-white">
          Progress history
        </h2>

        <div className="mt-5 space-y-4">

          {data.updates?.length ? (
            data.updates
              .slice()
              .reverse()
              .map((item) => (
                <div
                  key={item.id}
                  className="border-l-2 border-green-200 pl-4 dark:border-green-900"
                >
                  <div className="flex flex-wrap gap-2 text-sm">

                    <strong>
                      {item.actual_progress}%
                      {" actual"}
                    </strong>

                    {item.planned_progress !=
                      null && (
                      <span className="text-slate-500">
                        ·{" "}
                        {
                          item.planned_progress
                        }
                        % planned
                      </span>
                    )}

                    <span className="text-slate-400">
                      ·{" "}
                      {formatDate(
                        item.recorded_at
                      )}
                    </span>

                  </div>

                  {item.note && (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {item.note}
                    </p>
                  )}

                </div>
              ))
          ) : (
            <p className="text-sm text-slate-500">
              No progress updates
              recorded yet.
            </p>
          )}

        </div>

      </section>

    </div>
  );
}


function MetricCard({
  icon: Icon,
  title,
  value,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">

      <Icon
        size={18}
        className="text-green-600"
      />

      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </p>

      <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
        {value}
      </p>

    </div>
  );
}