import mongoose from 'mongoose';

const economicSnapshotSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'latest' },
    trm: {
      value: Number,
      previousValue: Number,
      change: Number,
      changePct: Number,
      validFrom: String,
      validTo: String,
      source: String,
      isLive: Boolean,
      history: [
        {
          date: String,
          value: Number,
        },
      ],
    },
    currencies: [
      {
        code: String,
        name: String,
        symbol: String,
        valueInCop: Number,
        source: String,
        isLive: Boolean,
      },
    ],
    crypto: [
      {
        symbol: String,
        name: String,
        valueUsd: Number,
        change24hPct: Number,
        source: String,
        isLive: Boolean,
      },
    ],
    nationalIndicators: [
      {
        code: String,
        name: String,
        value: String,
        numericValue: Number,
        unit: String,
        period: String,
        source: String,
        status: String,
      },
    ],
    globalIndicators: [
      {
        code: String,
        name: String,
        value: String,
        numericValue: Number,
        unit: String,
        changePct: Number,
        source: String,
        status: String,
      },
    ],
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const EconomicSnapshot =
  mongoose.models.EconomicSnapshot || mongoose.model('EconomicSnapshot', economicSnapshotSchema);
