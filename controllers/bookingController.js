const path = require('path');
const fs = require('fs');
const dbHelper = require('../utils/dbHelper');
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const { generateBookingInvoice } = require('../utils/pdfGenerator');
const { sendNotifications } = require('../utils/notify');

const DISTANCE_MATRIX = {
  'ooty-coonoor': 20,
  'ooty-kodaikanal': 250,
  'ooty-mysore': 125,
  'ooty-coorg': 240,
  'ooty-wayanad': 115,
  'ooty-munnar': 240,
  'ooty-kochi': 270,
  'ooty-bangalore': 270,
  'ooty-chennai': 550,
  'ooty-coimbatore': 85,
  
  'bangalore-ooty': 270,
  'bangalore-mysore': 140,
  'bangalore-coorg': 250,
  'bangalore-wayanad': 280,
  
  'coimbatore-ooty': 85,
  'kochi-munnar': 130,
  'kochi-ooty': 270,
};

const getDistance = (from, to) => {
  const f = from.toLowerCase().trim();
  const t = to.toLowerCase().trim();
  const key1 = `${f}-${t}`;
  const key2 = `${t}-${f}`;
  
  if (DISTANCE_MATRIX[key1]) return DISTANCE_MATRIX[key1];
  if (DISTANCE_MATRIX[key2]) return DISTANCE_MATRIX[key2];
  
  let hash = 0;
  for (let i = 0; i < key1.length; i++) {
    hash = key1.charCodeAt(i) + ((hash << 5) - hash);
  }
  return 50 + Math.abs(hash % 301);
};

const bookingController = {
  calculateRoute: async (req, res) => {
    try {
      const { pickup, drop, vehicleType } = req.body;
      if (!pickup || !drop) {
        return res.status(400).json({ success: false, message: 'Pickup and Drop locations are required.' });
      }

      const distance = getDistance(pickup, drop);
      
      let pricePerKm = 12;
      let capacity = 4;
      if (vehicleType) {
        const vehicle = await dbHelper.findOne(Vehicle, { name: vehicleType });
        if (vehicle) {
          pricePerKm = vehicle.pricePerKm;
          capacity = vehicle.seatingCapacity;
        }
      }

      const estimatedPrice = distance * pricePerKm;

      res.status(200).json({
        success: true,
        distance,
        pricePerKm,
        estimatedPrice,
        capacity,
        pickup,
        drop
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to calculate distance/price.' });
    }
  },

  submitBooking: async (req, res) => {
    try {
      const {
        fullName,
        mobileNumber,
        email,
        pickupLocation,
        dropLocation,
        journeyDate,
        returnDate,
        vehicleType,
        passengers,
        specialRequirements
      } = req.body;

      if (!fullName || !mobileNumber || !email || !pickupLocation || !dropLocation || !journeyDate || !vehicleType || !passengers) {
        return res.status(400).json({ success: false, message: 'All mandatory fields must be filled.' });
      }

      let category = 'sedan';
      let pricePerKm = 14;
      const vehicle = await dbHelper.findOne(Vehicle, { name: vehicleType });
      if (vehicle) {
        category = vehicle.category;
        pricePerKm = vehicle.pricePerKm;
      }

      const distance = getDistance(pickupLocation, dropLocation);
      const isRoundTrip = !!returnDate;
      const multiplier = isRoundTrip ? 1.8 : 1.0;
      const estimatedPrice = Math.round(distance * pricePerKm * multiplier);

      const bookingId = 'OTD-' + Math.floor(100000 + Math.random() * 900000);

      const bookingData = {
        bookingId,
        user: req.user ? req.user._id : null,
        fullName,
        mobileNumber,
        email,
        pickupLocation,
        dropLocation,
        journeyDate: new Date(journeyDate),
        returnDate: returnDate ? new Date(returnDate) : null,
        vehicleType,
        vehicleCategory: category,
        passengers: parseInt(passengers, 10),
        specialRequirements: specialRequirements || '',
        estimatedDistance: distance,
        estimatedPrice,
        status: 'pending',
        paymentStatus: 'pending'
      };

      const newBooking = await dbHelper.create(Booking, bookingData);

      // Save PDF into the public/invoices directory relative to consolidated root controllers
      const pdfFilename = `receipt-${bookingId}.pdf`;
      const pdfDestPath = path.join(__dirname, '../public/invoices', pdfFilename);
      await generateBookingInvoice(newBooking, pdfDestPath);
      
      const updatedBooking = await dbHelper.findByIdAndUpdate(Booking, newBooking._id, {
        invoicePath: `/invoices/${pdfFilename}`
      });

      await sendNotifications(updatedBooking);

      res.status(201).json({
        success: true,
        message: 'Booking request submitted successfully.',
        booking: updatedBooking
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to process booking.' });
    }
  },

  getMyBookings: async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Unauthorized.' });
      }
      const bookings = await dbHelper.find(Booking, { user: req.user._id });
      res.status(200).json({ success: true, bookings });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to retrieve bookings.' });
    }
  },

  simulatePayment: async (req, res) => {
    try {
      const { bookingId, paymentMethod } = req.body;
      if (!bookingId) {
        return res.status(400).json({ success: false, message: 'Booking ID is required.' });
      }

      const booking = await dbHelper.findOne(Booking, { bookingId });
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }

      const transactionId = 'pay_' + Math.random().toString(36).substring(2, 12).toUpperCase();
      
      const paymentDetails = {
        orderId: 'order_' + Math.random().toString(36).substring(2, 10),
        paymentId: transactionId,
        signature: 'mock_signature_' + Math.random().toString(36).substring(2, 10)
      };

      const updatedBooking = await dbHelper.findByIdAndUpdate(Booking, booking._id, {
        paymentStatus: 'paid',
        paymentDetails
      });

      // Save PDF into the public/invoices directory relative to consolidated root controllers
      const pdfFilename = `receipt-${bookingId}.pdf`;
      const pdfDestPath = path.join(__dirname, '../public/invoices', pdfFilename);
      await generateBookingInvoice(updatedBooking, pdfDestPath);

      console.log(`\n[PAYMENT SUCCESS] Booking ${bookingId} marked as PAID via ${paymentMethod || 'Razorpay'}. Transaction: ${transactionId}\n`);

      res.status(200).json({
        success: true,
        message: 'Payment simulated successfully.',
        booking: updatedBooking
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Payment processing failed.' });
    }
  }
};

module.exports = bookingController;
