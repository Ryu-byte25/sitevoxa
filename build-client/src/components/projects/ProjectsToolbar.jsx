import DropdownSelect from "@/components/ui/DropdownSelect";
import { Search, Table, LayoutGrid } from "lucide-react";

export default function ProjectsToolbar({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
}) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full max-w-md">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects..."
          className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 outline-none focus:border-green-500"
        />
      </div>

      <div className="flex items-center gap-3">
        <DropdownSelect
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-green-500"
        >
          <option value="All">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="On Track">On Track</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Delayed">Delayed</option>
        </DropdownSelect>

        <button className="rounded-xl bg-green-600 p-3 text-white">
          <Table size={18} />
        </button>

        <button className="rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
          <LayoutGrid size={18} />
        </button>
      </div>
    </div>
  );
}