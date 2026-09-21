import Card from "@/components/ui/Card";
import { CalendarDays } from "lucide-react";

const events = [
  {
    id: 1,
    title: "Site Inspection",
    date: "Today • 10:00 AM",
  },
  {
    id: 2,
    title: "Client Meeting",
    date: "Tomorrow • 2:00 PM",
  },
  {
    id: 3,
    title: "Material Delivery",
    date: "Aug 8 • 8:30 AM",
  },
];

export default function CalendarWidget() {
  return (
    <Card className="p-6">
      <div className="mb-5 flex items-center gap-2">
        <CalendarDays className="text-green-600" size={22} />

        <h2 className="text-lg font-semibold">
          Upcoming Events
        </h2>
      </div>

      <div className="space-y-4">
        {events.map((event) => (
          <div
            key={event.id}
            className="rounded-xl border border-slate-200 p-3"
          >
            <p className="font-medium text-slate-900">
              {event.title}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {event.date}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}