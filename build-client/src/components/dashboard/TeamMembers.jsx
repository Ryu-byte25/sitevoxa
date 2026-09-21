import SectionHeader from "@/components/layout/SectionHeader";
import { teamMembers } from "./teamData";

const statusColors = {
  Online: "bg-green-500",
  Away: "bg-yellow-500",
  Offline: "bg-slate-400",
};

export default function TeamMembers() {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <SectionHeader
        title="Team Members"
        subtitle={`${teamMembers.length} active members`}
      />

      <div className="space-y-4">
        {teamMembers.map((member) => (
          <div
            key={member.id}
            className="flex items-center gap-4 rounded-2xl p-3 transition-all duration-200 hover:bg-slate-50 dark:hover:bg-slate-800/60"
          >
            <div className="relative">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100 font-semibold text-green-700 dark:bg-green-950/60 dark:text-green-400">
                {member.initials}
              </div>

              <span
                className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900 ${
                  statusColors[member.status]
                }`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100">
                {member.name}
              </h3>

              <p className="text-sm text-slate-500 dark:text-slate-400">
                {member.role}
              </p>

              <p className="truncate text-xs text-slate-400 dark:text-slate-500">
                {member.project}
              </p>
            </div>

            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                statusColors[member.status]
              }`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}