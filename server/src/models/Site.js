const mongoose = require('mongoose');

const siteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    intervalMin: {
      type: Number,
      required: true,
      enum: [5, 10, 14],
      default: 10,
    },
    active: {
      type: Boolean,
      default: true,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    verifyToken: {
      type: String,
      required: true,
    },
    activeFrom: {
      type: String,
      default: null,
    },
    activeTo: {
      type: String,
      default: null,
    },
    lastPingAt: {
      type: Date,
      default: null,
    },
    lastStatus: {
      type: Number,
      default: null,
    },
    consecutiveFails: {
      type: Number,
      default: 0,
    },
    alertSent: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        ret.user_id = ret.userId ? ret.userId.toString() : null;
        ret.interval_min = ret.intervalMin;
        ret.active = ret.active ? 1 : 0;
        ret.verified = ret.verified ? 1 : 0;
        ret.verify_token = ret.verifyToken;
        ret.active_from = ret.activeFrom;
        ret.active_to = ret.activeTo;
        ret.last_ping_at = ret.lastPingAt ? ret.lastPingAt.toISOString() : null;
        ret.last_status = ret.lastStatus;
        ret.consecutive_fails = ret.consecutiveFails;
        ret.alert_sent = ret.alertSent ? 1 : 0;
        ret.created_at = ret.createdAt ? ret.createdAt.toISOString() : null;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Composite index for fast scheduler queries (active + verified)
siteSchema.index({ active: 1, verified: 1 });

const Site = mongoose.model('Site', siteSchema);

module.exports = Site;
