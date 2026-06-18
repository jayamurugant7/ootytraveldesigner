const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

global.useFileDb = false;

const connectDB = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ooty_travel';
    console.log(`Attempting to connect to MongoDB at: ${connStr}`);
    
    await mongoose.connect(connStr, {
      serverSelectionTimeoutMS: 3000
    });
    console.log('MongoDB Connected successfully.');
  } catch (error) {
    console.warn('MongoDB connection failed. Falling back to local JSON file-based database.');
    global.useFileDb = true;
    
    // Ensure the data directory exists
    const dataDir = path.join(__dirname, '../data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }
};

module.exports = connectDB;
