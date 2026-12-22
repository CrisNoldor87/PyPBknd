import mongoose from 'mongoose';

const weatherSnapshotSchema = new mongoose.Schema(
  {
    citySlug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    current: {
      temperature: Number,
      apparentTemperature: Number,
      humidity: Number,
      windSpeed: Number,
      precipitation: Number,
      weatherCode: Number,
      condition: String,
      isDay: Boolean,
    },
    hourly: [
      {
        time: String,
        temperature: Number,
        precipitationProbability: Number,
        weatherCode: Number,
      },
    ],
    daily: [
      {
        date: String,
        tempMin: Number,
        tempMax: Number,
        precipitationProbabilityMax: Number,
        weatherCode: Number,
        condition: String,
      },
    ],
    source: { type: String, default: 'Open-Meteo' },
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const WeatherSnapshot =
  mongoose.models.WeatherSnapshot || mongoose.model('WeatherSnapshot', weatherSnapshotSchema);
