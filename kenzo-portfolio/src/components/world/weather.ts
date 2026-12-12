export const weatherTypes = ['Clear', 'Rain', 'Mist', 'Snow'] as const;
export type Weather = typeof weatherTypes[number];
export const WEATHER_INTERVAL = 120_000;
export function weatherAt(initial: Weather, elapsedMs: number) {
  const offset = Math.floor(Math.max(0, elapsedMs) / WEATHER_INTERVAL);
  return weatherTypes[(weatherTypes.indexOf(initial) + offset) % weatherTypes.length];
}

export interface WeatherBlend {
  rain: number;
  mist: number;
  snow: number;
}

export function blendWeather(blend: WeatherBlend, weather: Weather, dt: number) {
  const weight = 1 - Math.exp(-dt * 1.12);
  blend.rain += (Number(weather === 'Rain') - blend.rain) * weight;
  blend.mist += (Number(weather === 'Mist') - blend.mist) * weight;
  blend.snow += (Number(weather === 'Snow') - blend.snow) * weight;
}
