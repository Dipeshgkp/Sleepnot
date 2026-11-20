const mongoose = require('mongoose');

const pingSchema = new mongoose.Schema(
  {
    siteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Site',
      required: true,
      index: true,
    },
    statusCode: {
      type: Number,
      required: true,
    },
    responseMs: {
      type: Number,
      required: true,
    },
    ok: {
      type: Number,
      required: true,
      enum: [0, 1],
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: '7d', // MongoDB TTL auto-cleanup after 7 days
      index: true,
    },
  },
  {
    timestamps: false,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        ret.site_id = ret.siteId ? ret.siteId.toString() : null;
        ret.status_code = ret.statusCode;
        ret.response_ms = ret.responseMs;
        ret.ok = ret.ok;
        ret.created_at = ret.createdAt ? ret.createdAt.toISOString() : null;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound index for querying recent pings by site
pingSchema.index({ siteId: 1, createdAt: -1 });

const Ping = mongoose.model('Ping', pingSchema);

module.exports = Ping;
