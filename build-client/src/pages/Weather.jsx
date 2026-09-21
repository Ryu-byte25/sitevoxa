import { AnimatePresence, motion } from "framer-motion";
import {
  Cloud,
  CloudRain,
  CloudSun,
  Droplets,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { describeWeatherCode, getWeather, getWeatherForLocation } from "@/services/weatherService";

const weatherIcon = {
  sun: Sun,
  cloud: Cloud,
  rain: CloudRain,
  fog: Cloud,
  snow: Cloud,
  storm: Zap,
};

function dayLabel(date, index) {
  if (index === 0) return "Today";
  return new Intl.DateTimeFormat("en-NG", { weekday: "short" }).format(new Date(`${date}T12:00:00`));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

export default function Weather() {
  const [weather, setWeather] = useState(null);
  const [query, setQuery] = useState("Abuja");
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);

  const loadDefault = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getWeatherForLocation("Abuja");
      setWeather(data);
    } catch (error) {
      toast.error(error.message || "Unable to load weather.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDefault(); }, [loadDefault]);

  async function search(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      setWeather(await getWeatherForLocation(query.trim()));
    } catch (error) {
      toast.error(error.message || "Unable to find that location.");
    } finally {
      setLoading(false);
    }
  }

  async function useMyLocation() {
    if (!navigator.geolocation) {
      toast.error("Location services are not available in this browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const data = await getWeather({ latitude: coords.latitude, longitude: coords.longitude, locationName: "Current location" });
        setWeather(data);
        setQuery("Current location");
      } catch (error) {
        toast.error(error.message || "Unable to load local weather.");
      } finally {
        setLocating(false);
      }
    }, () => {
      toast.error("Location permission was not granted.");
      setLocating(false);
    }, { enableHighAccuracy: false, timeout: 10000 });
  }

  const current = weather?.current;
  const [description, iconKey] = weather?.currentDescription || describeWeatherCode(current?.weather_code);
  const Icon = weatherIcon[iconKey] || CloudSun;

  const forecast = useMemo(() => (weather?.daily?.time || []).map((date, index) => ({
    date,
    label: dayLabel(date, index),
    max: weather.daily.temperature_2m_max[index],
    min: weather.daily.temperature_2m_min[index],
    rain: weather.daily.precipitation_probability_max[index],
    code: weather.daily.weather_code[index],
  })), [weather]);

  return (
    <PageContainer>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">Site intelligence</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-foreground">Weather</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Live conditions and a 7-day forecast for planning site work, inspections and deliveries.</p>
          </div>
          <form onSubmit={search} className="flex w-full max-w-xl gap-2">
            <div className="relative flex-1">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} className="h-12 w-full rounded-2xl border border-border bg-card pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" placeholder="Search a city or location" />
            </div>
            <Button type="submit" disabled={loading}>{loading ? <RefreshCw size={17} className="animate-spin" /> : "Search"}</Button>
          </form>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
          <Card className="overflow-hidden rounded-[28px] border-emerald-500/15 bg-gradient-to-br from-emerald-500/[0.08] via-card to-card p-7 sm:p-9">
            <div className="flex flex-col justify-between gap-8 sm:flex-row">
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground"><MapPin size={16} className="text-emerald-500" />{weather?.locationName || "Loading location…"}</div>
                <div className="mt-8 flex items-center gap-5">
                  <Icon size={64} strokeWidth={1.5} className="text-emerald-500" />
                  <div><p className="text-6xl font-bold tracking-[-0.06em] text-foreground">{Math.round(current?.temperature_2m ?? 0)}°</p><p className="mt-1 text-base font-medium text-muted-foreground">{description}</p></div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:w-72">
                {[[Thermometer,"Feels like",`${Math.round(current?.apparent_temperature ?? 0)}°`],[Droplets,"Humidity",`${current?.relative_humidity_2m ?? 0}%`],[Wind,"Wind",`${Math.round(current?.wind_speed_10m ?? 0)} km/h`],[Umbrella,"Rain",`${current?.precipitation ?? 0} mm`]].map(([Metric,label,value]) => <div key={label} className="rounded-2xl border border-border/70 bg-background/60 p-4"><Metric size={17} className="text-emerald-500"/><p className="mt-3 text-xs text-muted-foreground">{label}</p><p className="mt-1 text-sm font-bold">{value}</p></div>)}
              </div>
            </div>
          </Card>

          <Card className="rounded-[28px] p-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">Use device location</p>
            <h2 className="mt-2 text-xl font-bold">Weather at your site</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Allow SiteVoxa to use your browser's location to check conditions near the current site.</p>
            <Button className="mt-6 w-full" variant="outline" onClick={useMyLocation} disabled={locating} leftIcon={locating ? <RefreshCw size={17} className="animate-spin" /> : <LocateFixed size={17} />}>{locating ? "Locating…" : "Use my location"}</Button>
            <div className="mt-4 rounded-2xl bg-emerald-500/[0.06] p-4 text-xs leading-5 text-muted-foreground">Weather data is provided by Open-Meteo and does not require a SiteVoxa API key.</div>
          </Card>
        </div>

        <section>
          <div className="mb-4"><h2 className="text-xl font-bold">7-day forecast</h2><p className="mt-1 text-sm text-muted-foreground">Plan outdoor work around rain, heat and wind.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            <AnimatePresence mode="popLayout">{forecast.map((item, index) => { const [label, key] = describeWeatherCode(item.code); const ForecastIcon = weatherIcon[key] || CloudSun; return <motion.div key={item.date} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}><Card className="h-full rounded-2xl p-5"><p className="text-sm font-semibold">{item.label}</p><ForecastIcon className="my-5 text-emerald-500" size={30}/><p className="truncate text-xs text-muted-foreground">{label}</p><div className="mt-4 flex items-end justify-between"><span className="text-xl font-bold">{Math.round(item.max)}°</span><span className="text-sm text-muted-foreground">{Math.round(item.min)}°</span></div><div className="mt-4 flex items-center gap-1.5 text-xs text-blue-500"><Droplets size={13}/>{item.rain ?? 0}% rain</div></Card></motion.div>})}</AnimatePresence>
          </div>
        </section>

        {weather?.hourly && <Card className="rounded-[28px] p-7"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-bold">Next 12 hours</h2><p className="mt-1 text-sm text-muted-foreground">Short-term conditions for site planning.</p></div></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12">{weather.hourly.time.slice(0, 12).map((time, i) => <div key={time} className="rounded-2xl border border-border/70 bg-background/50 p-3 text-center"><p className="text-[11px] text-muted-foreground">{formatTime(time)}</p><p className="mt-2 text-lg font-bold">{Math.round(weather.hourly.temperature_2m[i])}°</p><p className="mt-1 text-[11px] text-blue-500">{weather.hourly.precipitation_probability[i]}%</p></div>)}</div></Card>}
      </motion.div>
    </PageContainer>
  );
}
