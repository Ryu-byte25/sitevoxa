import { createContext, useContext, useMemo, useState } from "react";

const ActivityContext = createContext();

export function ActivityProvider({ children }) {
  const [activities, setActivities] = useState([]);

  function addActivity(activity) {
    setActivities((prev) => [
      {
        id: Date.now(),
        time: "Just now",
        ...activity,
      },
      ...prev,
    ]);
  }

  const value = useMemo(
    () => ({
      activities,
      addActivity,
    }),
    [activities]
  );

  return (
    <ActivityContext.Provider value={value}>
      {children}
    </ActivityContext.Provider>
  );
}

export function useActivity() {
  return useContext(ActivityContext);
}