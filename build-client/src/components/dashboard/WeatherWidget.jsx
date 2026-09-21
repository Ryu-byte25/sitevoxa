import Card from "@/components/ui/Card";
import { Sun, CloudRain } from "lucide-react";

export default function WeatherWidget() {
  return (
    <Card className="border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Weather
          </h2>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            Abuja
          </p>
        </div>

        <Sun
          size={34}
          className="text-yellow-500 dark:text-yellow-400"
        />
      </div>

      <div className="mt-6">
        <h1 className="text-5xl font-bold text-slate-900 dark:text-slate-100">
          31°
        </h1>

        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Sunny
        </p>
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
        <CloudRain
          size={18}
          className="text-blue-500 dark:text-blue-400"
        />

        <p className="text-sm text-slate-700 dark:text-slate-300">
          Rain expected tomorrow
        </p>
      </div>
    </Card>
  );
}