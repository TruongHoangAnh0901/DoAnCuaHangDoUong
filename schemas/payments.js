let mongoose = require('mongoose');

let paymentSchema = mongoose.Schema(
  {
    order: {
      type: mongoose.Types.ObjectId,
      ref: 'order',
      required: true,
    },
    user: {
      type: mongoose.Types.ObjectId,
      ref: 'user',
      required: true,
    },
    method: {
      type: String,
      enum: ['cod', 'momo', 'zalopay', 'vnpay', 'cash'],
      default: 'cod',
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    transactionId: {
      type: String,
      default: '',
    },
    providerResponse: {
      type: mongoose.Schema.Types.Mixed,
    },
    pendingAt: { type: Date },
    paidAt: { type: Date },
    failedAt: { type: Date },
    refundedAt: { type: Date },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('payment', paymentSchema);
