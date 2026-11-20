const mongoose = require('mongoose');

const blocklistSchema = new mongoose.Schema(
  {
    domain: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    reason: {
      type: String,
      default: 'Domain owner opt-out request',
      trim: true,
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
        ret.created_at = ret.createdAt ? ret.createdAt.toISOString() : null;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Helper method to check if a hostname is blocked or matches a blocked domain/subdomain
blocklistSchema.statics.isDomainBlocked = async function (hostname) {
  if (!hostname) return false;
  const cleanHost = hostname.toLowerCase().trim();

  // Check exact match or root domain match
  const blockedEntries = await this.find({});
  for (const entry of blockedEntries) {
    const blockedDomain = entry.domain.toLowerCase().trim();
    if (cleanHost === blockedDomain || cleanHost.endsWith('.' + blockedDomain)) {
      return true;
    }
  }
  return false;
};

const Blocklist = mongoose.model('Blocklist', blocklistSchema);

module.exports = Blocklist;
