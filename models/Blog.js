const mongoose = require('mongoose');

const BlogSchema = new mongoose.Schema({
  title: { type: String, required: true },
  image: { type: String, default: '' },
  description: { type: String, required: true },
  author: { type: String, default: 'Ooty Travel Designer Admin' },
  category: { type: String, default: 'Travel Guidelines' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Blog', BlogSchema);
