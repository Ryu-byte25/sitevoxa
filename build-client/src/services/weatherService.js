const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

const WEATHER_CODES = {
  0: ["Clear sky", "sun"],
  1: ["Mainly clear", "sun"],
  2: ["Partly cloudy", "cloud"],
  3: ["Overcast", "cloud"],
  45: ["Fog", "fog"],
  48: ["Depositing rime fog", "fog"],
  51: ["Light drizzle", "rain"],
  53: ["Drizzle", "rain"],
  55: ["Heavy drizzle", "rain"],
  61: ["Light rain", "rain"],
  63: ["Rain", "rain"],
  65: ["Heavy rain", "rain"],
  71: ["Light snow", "snow"],
  73: ["Snow", "snow"],
  75: ["Heavy snow", "snow"],
  80: ["Rain showers", "rain"],
  81: ["Rain showers", "rain"],
  82: ["Heavy rain showers", "rain"],
  95: ["Thunderstorm", "storm"],
  96: ["Thunderstorm with hail", "storm"],
  99: ["Thunderstorm with hail", "storm"],
};

export function describeWeatherCode(code) {
  return WEATHER_CODES[Number(code)] || ["Unknown conditions", "cloud"];
}

export async function searchWeatherLocation(query) {
  const params = new URLSearchParams({
    name: query,
    count: "1",
    language: "en",
    format: "json",
  });

  const response = await fetch(`${GEOCODING_URL}?${params}`);
  if (!response.ok) throw new Error("Unable to find that location.");
  const data = await response.json();
  const location = data?.results?.[0];
  if (!location) throw new Error("Location not found.");
  return location;
}

export async function getWeather({ latitude, longitude, locationName = "Your location" }) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: "auto",
    forecast_days: "7",
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,cloud_cover",
    hourly: "temperature_2m,precipitation_probability,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
  });

  const response = await fetch(`${FORECAST_URL}?${params}`);
  if (!response.ok) throw new Error("Unable to load weather data.");
  const data = await response.json();

  return {
    ...data,
    locationName,
    currentDescription: describeWeatherCode(data.current?.weather_code),
  };
}

export async function getWeatherForLocation(query) {
  const location = await searchWeatherLocation(query);
  const weather = await getWeather({
    latitude: location.latitude,
    longitude: location.longitude,
    locationName: [location.name, location.admin1, location.country].filter(Boolean).join(", "),
  });
  return { ...weather, location };
}
