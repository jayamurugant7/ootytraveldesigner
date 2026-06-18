const mongoose = require('mongoose');

const VehicleSchema = new mongoose.Schema({
  name: { type: String, required: true }, // Swift, Dzire, Innova, BMW, etc.
  category: { type: String, required: true, enum: ['hatchback', 'sedan', 'suv', 'luxury'] },
  seatingCapacity: { type: Number, required: true },
  acType: { type: String, enum: ['ac', 'non-ac'], default: 'ac' },
  pricePerKm: { type: Number, required: true },
  image: { type: String, default: '' },
  isAvailable: { type: Boolean, default: true }
});

module.exports = mongoose.model('Vehicle', VehicleSchema);
