const mongoose = require('mongoose');

const attendanceRecordSchema = new mongoose.Schema(
  {
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Candidate',
      required: true,
    },
    status: {
      type: String,
      enum: ['Present', 'Absent'],
      required: true,
    },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema({
  eventName: {
    type: String,
    required: [true, 'Event name is required'],
    trim: true,
  },
  date: {
    type: String,
    required: [true, 'Date is required (YYYY-MM-DD)'],
    trim: true,
  },
  unitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Unit',
    required: [true, 'Unit is required'],
  },
  records: [attendanceRecordSchema],
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

attendanceSchema.index({ eventName: 1, date: 1, unitId: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
