const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    passwordChangedAt: {
      type: Date,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    termsAcceptedAt: {
      type: Date,
      default: Date.now,
    },
    alertPreferences: {
      downRecoveryEmails: {
        type: Boolean,
        default: true,
      },
    },
  },
  {
    timestamps: false,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        ret.created_at = ret.createdAt;
        ret.terms_accepted_at = ret.termsAcceptedAt ? ret.termsAcceptedAt.toISOString() : null;
        ret.alert_preferences = ret.alertPreferences || { downRecoveryEmails: true };
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        return ret;
      },
    },
  }
);

userSchema.virtual('password_hash').get(function () {
  return this.passwordHash;
});

const User = mongoose.model('User', userSchema);

module.exports = User;
