const mongoose = require('mongoose');

const PackageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  duration: { type: String, required: true }, // e.g. "2 Days / 1 Night"
  price: { type: Number, required: true },
  inclusions: { type: [String], default: [] },
  image: { type: String, default: '' },
  description: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Package', PackageSchema);
