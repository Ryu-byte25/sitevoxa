import TeamMembers from "./TeamMembers";
import RecentActivity from "./RecentActivity";
import QuickActions from "./QuickActions";
import WeatherWidget from "./WeatherWidget";
import CalendarWidget from "./CalendarWidget";
import ProjectProgress from "./ProjectProgress";

export default function RightSidebar() {
  return (
    <div className="space-y-8">
      <ProjectProgress />

      <TeamMembers />

      <RecentActivity />

      <QuickActions />

      <WeatherWidget />

      <CalendarWidget />
    </div>
  );
}