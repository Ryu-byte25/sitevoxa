import { useEffect, useState } from "react";

import Button from "@/components/ui/Button";
import FormInput from "./FormInput";
import FormSelect from "./FormSelect";
import Dropdown from "@/components/ui/Dropdown";
import { getClients } from "@/services/clientService";

import {
  priorityOptions,
  statusOptions,
} from "./formOptions";

import { useProjects } from "@/store/projectStore";

const initialForm = {
  name: "",
  projectCode: "",
  client: "",
  clientId: "",
  manager: "",
  location: "",
  budget: "",
  progress: 0,
  startDate: "",
  endDate: "",
  priority: "medium",
  status: "planning",
  description: "",
};

function getUiStatus(status) {
  switch (status) {
    case "planning":
      return "planning";

    case "active":
      return "in-progress";

    case "on_hold":
      return "delayed";

    case "completed":
      return "completed";

    case "cancelled":
      return "delayed";

    case "Planning":
      return "planning";

    case "On Track":
      return "on-track";

    case "In Progress":
      return "in-progress";

    case "Delayed":
      return "delayed";

    case "Completed":
      return "completed";

    default:
      return "planning";
  }
}

function getDateValue(value) {
  if (!value) return "";

  return String(value).slice(0, 10);
}

export default function ProjectForm({
  onCancel,
  editingProject,
}) {
  const {
    addProject,
    updateProject,
  } = useProjects();

  const [form, setForm] =
    useState(initialForm);

  const [saving, setSaving] =
    useState(false);

  const [clients, setClients] =
    useState([]);

  useEffect(() => {
    let active = true;
    getClients()
      .then((items) => { if (active) setClients(items); })
      .catch(() => { /* Client selection remains optional if unavailable. */ });
    return () => { active = false; };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Load project when editing
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!editingProject) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm(initialForm);
      return;
    }

    setForm({
      name:
        editingProject.name || "",

      projectCode:
        editingProject.projectCode ||
        editingProject.project_code ||
        "",

      /*
       * Client name
       */
      client:
        editingProject.clientName ||
        editingProject.client_name ||
        editingProject.client ||
        "",

      clientId:
        editingProject.clientRecordId ||
        editingProject.client_record_id ||
        "",

      /*
       * Manager name
       */
      manager:
        editingProject.managerName ||
        editingProject.manager_name ||
        editingProject.manager ||
        "",

      location:
        editingProject.location ||
        "",

      budget:
        editingProject.budget ??
        "",

      progress:
        Number(editingProject.progress) ||
        0,

      startDate:
        getDateValue(
          editingProject.startDate ||
            editingProject.start_date
        ),

      endDate:
        getDateValue(
          editingProject.endDate ||
            editingProject.expectedEndDate ||
            editingProject.expected_end_date ||
            editingProject.due
        ),

      priority:
        editingProject.priority
          ?.toLowerCase() ||
        "medium",

      status:
        getUiStatus(
          editingProject.status
        ),

      description:
        editingProject.description ||
        "",
    });
  }, [editingProject]);

  /*
  |--------------------------------------------------------------------------
  | Form change
  |--------------------------------------------------------------------------
  */

  function handleChange(e) {
    const {
      name,
      value,
    } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  /*
  |--------------------------------------------------------------------------
  | Submit
  |--------------------------------------------------------------------------
  */

  async function handleSubmit(e) {
    e.preventDefault();

    if (saving) return;

    if (!form.name.trim()) {
      alert(
        "Project name is required."
      );
      return;
    }

    if (!form.client.trim()) {
      alert(
        "Client name is required."
      );
      return;
    }

    if (!form.manager.trim()) {
      alert(
        "Project manager name is required."
      );
      return;
    }

    const progress = Math.max(
      0,
      Math.min(
        100,
        Number(form.progress) || 0
      )
    );

    let status = form.status;

    /*
     * Automatically complete project
     * when progress reaches 100%.
     */
    if (progress >= 100) {
      status = "completed";
    }

    /*
    |--------------------------------------------------------------------------
    | Project payload
    |--------------------------------------------------------------------------
    |
    | IMPORTANT:
    |
    | The frontend uses "client" and "manager"
    | for the input fields.
    |
    | The API receives:
    |
    | clientName
    | managerName
    |
    */

    const projectData = {
      name:
        form.name.trim(),

      projectCode:
        form.projectCode.trim(),

      clientName:
        form.client.trim(),

      clientRecordId:
        form.clientId || null,

      managerName:
        form.manager.trim(),

      location:
        form.location.trim(),

      budget:
        form.budget,

      progress,

      startDate:
        form.startDate ||
        null,

      expectedEndDate:
        form.endDate ||
        null,

      endDate:
        form.endDate ||
        null,

      priority:
        form.priority,

      status,

      description:
        form.description.trim(),

      clientId:
        null,

      managerId:
        null,

      actualEndDate:
        null,
    };

    console.log(
      "Saving project:",
      projectData
    );

    try {
      setSaving(true);

      if (editingProject) {
        await updateProject(
          editingProject.id,
          projectData
        );
      } else {
        await addProject(
          projectData
        );
      }

      setForm(
        initialForm
      );

      onCancel();
    } catch (error) {
      console.error(
        "Project save failed:",
        error
      );

      alert(
        error?.message ||
          "Unable to save project."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      <div className="grid gap-5 md:grid-cols-2">
        <FormInput
          label="Project Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Green Estate Phase II"
        />

        <FormInput
          label="Project Code"
          name="projectCode"
          value={form.projectCode}
          onChange={handleChange}
          placeholder="GEP-002"
        />

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Client</label>
          <Dropdown
            value={form.clientId}
            onChange={(value) => {
              const selected = clients.find((client) => String(client.id) === String(value));
              setForm((current) => ({
                ...current,
                clientId: value,
                client: selected
                  ? (selected.client_type === "company"
                    ? selected.company_name
                    : [selected.first_name, selected.last_name].filter(Boolean).join(" "))
                  : "",
              }));
            }}
            options={[
              { value: "", label: "Select a client" },
              ...clients.map((client) => ({
                value: client.id,
                label: client.client_type === "company"
                  ? client.company_name
                  : [client.first_name, client.last_name].filter(Boolean).join(" "),
              })),
            ]}
            placeholder="Select a client"
          />
          {clients.length === 0 && <p className="mt-1.5 text-xs text-slate-500">No client records available yet. Add a client first.</p>}
        </div>

        <FormInput
          label="Project Manager"
          name="manager"
          value={form.manager}
          onChange={handleChange}
          placeholder="John Doe"
        />

        <FormInput
          label="Location"
          name="location"
          value={form.location}
          onChange={handleChange}
          placeholder="Abuja, Nigeria"
        />

        <FormInput
          type="number"
          label="Budget"
          name="budget"
          value={form.budget}
          onChange={handleChange}
          placeholder="63000000"
          min={0}
        />

        <FormInput
          type="number"
          label="Progress (%)"
          name="progress"
          value={form.progress}
          onChange={handleChange}
          placeholder="0"
          min={0}
          max={100}
        />

        <FormInput
          type="date"
          label="Start Date"
          name="startDate"
          value={form.startDate}
          onChange={handleChange}
        />

        <FormInput
          type="date"
          label="End Date"
          name="endDate"
          value={form.endDate}
          onChange={handleChange}
        />

        <FormSelect
          label="Priority"
          name="priority"
          value={form.priority}
          onChange={handleChange}
          options={priorityOptions}
        />

        <FormSelect
          label="Status"
          name="status"
          value={form.status}
          onChange={handleChange}
          options={statusOptions}
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Description
        </label>

        <textarea
          name="description"
          rows={5}
          value={form.description}
          onChange={handleChange}
          placeholder="Describe the project..."
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-500/10"
        />
      </div>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          variant="primary"
          disabled={saving}
        >
          {saving
            ? "Saving..."
            : editingProject
            ? "Save Changes"
            : "Create Project"}
        </Button>
      </div>
    </form>
  );
}