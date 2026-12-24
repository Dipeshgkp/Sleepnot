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

// Extract exact domain and all parent domain suffixes (e.g., "a.b.com" -> ["a.b.com", "b.com", "com"])
function getDomainCandidates(hostname) {
  if (!hostname || typeof hostname !== 'string') return [];
  const cleanHost = hostname.toLowerCase().trim().replace(/\.+$/, '');
  if (!cleanHost) return [];
  const parts = cleanHost.split('.').filter(Boolean);
  const candidates = [];
  for (let i = 0; i < parts.length; i++) {
    candidates.push(parts.slice(i).join('.'));
  }
  return candidates;
}

// Fetch all blocked domains once per scheduler cycle into an O(1) lookup Set
blocklistSchema.statics.getBlockedDomainSet = async function () {
  const entries = await this.find({}, { domain: 1, _id: 0 }).lean();
  const set = new Set();
  for (const entry of entries) {
    if (entry.domain) {
      set.add(entry.domain.toLowerCase().trim());
    }
  }
  return set;
};

// Check hostname against a preloaded Set in O(L) time where L = domain label count
blocklistSchema.statics.isHostnameInSet = function (hostname, blockedSet) {
  if (!hostname || !blockedSet || blockedSet.size === 0) return false;
  const candidates = getDomainCandidates(hostname);
  for (const candidate of candidates) {
    if (blockedSet.has(candidate)) {
      return true;
    }
  }
  return false;
};

// Indexed single-query check for exact domain or parent domain match
blocklistSchema.statics.isDomainBlocked = async function (hostname) {
  const candidates = getDomainCandidates(hostname);
  if (candidates.length === 0) return false;
  const match = await this.exists({ domain: { $in: candidates } });
  return Boolean(match);
};

const Blocklist = mongoose.model('Blocklist', blocklistSchema);

module.exports = Blocklist;
