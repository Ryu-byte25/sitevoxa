import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import {
  getProjectTasks,
  getTask,
  createTask as createTaskApi,
  updateTask as updateTaskApi,
  deleteTask as deleteTaskApi,
} from "@/services/taskService";


const TaskContext =
  createContext(null);


/*
|--------------------------------------------------------------------------
| Task Provider
|--------------------------------------------------------------------------
*/

export function TaskProvider({
  children,
}) {
  const [
    tasks,
    setTasks,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");


  /*
  |--------------------------------------------------------------------------
  | Clear task state
  |--------------------------------------------------------------------------
  */

  const clearTasks =
    useCallback(() => {
      setTasks([]);
      setError("");
    }, []);


  /*
  |--------------------------------------------------------------------------
  | Fetch project tasks
  |--------------------------------------------------------------------------
  */

  const fetchTasks =
    useCallback(
      async (projectId) => {
        if (!projectId) {
          setTasks([]);

          setError(
            "Project ID is required."
          );

          return [];
        }

        try {
          setLoading(true);
          setError("");

          const data =
            await getProjectTasks(
              projectId
            );

          const safeTasks =
            Array.isArray(data)
              ? data
              : [];

          setTasks(
            safeTasks
          );

          return safeTasks;
        } catch (err) {
          console.error(
            "Failed to fetch project tasks:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to retrieve project tasks.";

          setError(message);

          setTasks([]);

          throw err;
        } finally {
          setLoading(false);
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Fetch single task
  |--------------------------------------------------------------------------
  */

  const fetchTask =
    useCallback(
      async (
        projectId,
        taskId
      ) => {
        if (!projectId) {
          throw new Error(
            "Project ID is required."
          );
        }

        if (!taskId) {
          throw new Error(
            "Task ID is required."
          );
        }

        try {
          setError("");

          return await getTask(
            projectId,
            taskId
          );
        } catch (err) {
          console.error(
            "Failed to fetch task:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to retrieve task.";

          setError(message);

          throw err;
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Create task
  |--------------------------------------------------------------------------
  */

  const createTask =
    useCallback(
      async (
        projectId,
        taskData = {}
      ) => {
        if (!projectId) {
          const err =
            new Error(
              "Project ID is required."
            );

          setError(
            err.message
          );

          throw err;
        }

        try {
          setSaving(true);
          setError("");

          /*
          |--------------------------------------------------------------------------
          | IMPORTANT
          |--------------------------------------------------------------------------
          | taskService expects ONE object.
          |--------------------------------------------------------------------------
          */

          const newTask =
            await createTaskApi({
              projectId,

              ...taskData,
            });

          if (newTask) {
            setTasks(
              (currentTasks) => [
                newTask,
                ...currentTasks,
              ]
            );
          }

          return newTask;
        } catch (err) {
          console.error(
            "Failed to create task:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to create task.";

          setError(message);

          throw err;
        } finally {
          setSaving(false);
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Update task
  |--------------------------------------------------------------------------
  */

  const updateTask =
    useCallback(
      async (
        projectId,
        taskId,
        taskData = {}
      ) => {
        if (!projectId) {
          const err =
            new Error(
              "Project ID is required."
            );

          setError(
            err.message
          );

          throw err;
        }

        if (!taskId) {
          const err =
            new Error(
              "Task ID is required."
            );

          setError(
            err.message
          );

          throw err;
        }

        try {
          setSaving(true);
          setError("");

          /*
          |--------------------------------------------------------------------------
          | IMPORTANT FIX
          |--------------------------------------------------------------------------
          | taskService.updateTask expects ONE object.
          |
          | Before:
          |
          | updateTaskApi(
          |   projectId,
          |   taskId,
          |   taskData
          | );
          |
          | That caused:
          | "Project ID is required."
          |--------------------------------------------------------------------------
          */

          const updatedTask =
            await updateTaskApi({
              projectId,

              taskId,

              ...taskData,
            });

          if (updatedTask) {
            setTasks(
              (currentTasks) =>
                currentTasks.map(
                  (task) =>
                    String(task.id) ===
                    String(
                      updatedTask.id
                    )
                      ? {
                          ...task,
                          ...updatedTask,
                        }
                      : task
                )
            );
          }

          return updatedTask;
        } catch (err) {
          console.error(
            "Failed to update task:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to update task.";

          setError(message);

          throw err;
        } finally {
          setSaving(false);
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Delete task
  |--------------------------------------------------------------------------
  */

  const removeTask =
    useCallback(
      async (
        projectId,
        taskId
      ) => {
        if (!projectId) {
          const err =
            new Error(
              "Project ID is required."
            );

          setError(
            err.message
          );

          throw err;
        }

        if (!taskId) {
          const err =
            new Error(
              "Task ID is required."
            );

          setError(
            err.message
          );

          throw err;
        }

        try {
          setSaving(true);
          setError("");

          const deletedTask =
            await deleteTaskApi(
              projectId,
              taskId
            );

          setTasks(
            (currentTasks) =>
              currentTasks.filter(
                (task) =>
                  String(task.id) !==
                  String(taskId)
              )
          );

          return deletedTask;
        } catch (err) {
          console.error(
            "Failed to delete task:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to delete task.";

          setError(message);

          throw err;
        } finally {
          setSaving(false);
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Update task locally
  |--------------------------------------------------------------------------
  */

  const updateTaskLocally =
    useCallback(
      (
        taskId,
        changes
      ) => {
        setTasks(
          (currentTasks) =>
            currentTasks.map(
              (task) =>
                String(task.id) ===
                String(taskId)
                  ? {
                      ...task,
                      ...changes,
                    }
                  : task
            )
        );
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Task statistics
  |--------------------------------------------------------------------------
  */

  const statistics =
    useMemo(() => {
      const total =
        tasks.length;

      const todo =
        tasks.filter(
          (task) =>
            task.status ===
            "todo"
        ).length;

      const inProgress =
        tasks.filter(
          (task) =>
            task.status ===
            "in_progress"
        ).length;

      const blocked =
        tasks.filter(
          (task) =>
            task.status ===
            "blocked"
        ).length;

      const completed =
        tasks.filter(
          (task) =>
            task.status ===
            "completed"
        ).length;

      const cancelled =
        tasks.filter(
          (task) =>
            task.status ===
            "cancelled"
        ).length;

      const urgent =
        tasks.filter(
          (task) =>
            task.priority ===
            "urgent"
        ).length;

      const high =
        tasks.filter(
          (task) =>
            task.priority ===
            "high"
        ).length;

      const averageProgress =
        total > 0
          ? Math.round(
              tasks.reduce(
                (
                  sum,
                  task
                ) =>
                  sum +
                  Number(
                    task.progress ||
                      0
                  ),
                0
              ) / total
            )
          : 0;

      return {
        total,
        todo,
        inProgress,
        blocked,
        completed,
        cancelled,
        urgent,
        high,
        averageProgress,
      };
    }, [tasks]);


  /*
  |--------------------------------------------------------------------------
  | Context value
  |--------------------------------------------------------------------------
  */

  const value =
    useMemo(
      () => ({
        tasks,

        loading,

        saving,

        error,

        statistics,

        fetchTasks,

        fetchTask,

        createTask,

        updateTask,

        removeTask,

        updateTaskLocally,

        clearTasks,
      }),
      [
        tasks,
        loading,
        saving,
        error,
        statistics,
        fetchTasks,
        fetchTask,
        createTask,
        updateTask,
        removeTask,
        updateTaskLocally,
        clearTasks,
      ]
    );


  return (
    <TaskContext.Provider
      value={value}
    >
      {children}
    </TaskContext.Provider>
  );
}


/*
|--------------------------------------------------------------------------
| useTasks
|--------------------------------------------------------------------------
*/

export function useTasks() {
  const context =
    useContext(TaskContext);

  if (!context) {
    throw new Error(
      "useTasks must be used inside a TaskProvider."
    );
  }

  return context;
}