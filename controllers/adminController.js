const dbHelper = require('../utils/dbHelper');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Package = require('../models/Package');
const Blog = require('../models/Blog');
const Destination = require('../models/Destination');
const Testimonial = require('../models/Testimonial');
const Enquiry = require('../models/Enquiry');
const Log = require('../models/Log');
const { generateBookingInvoice } = require('../utils/pdfGenerator');
const path = require('path');

const logAdminAction = async (adminEmail, action, details) => {
  try {
    await dbHelper.create(Log, { adminEmail, action, details });
  } catch (error) {
    console.error('Error logging admin action:', error);
  }
};

const adminController = {
  getStats: async (req, res) => {
    try {
      const totalUsers = await dbHelper.countDocuments(User, { role: 'user' });
      const totalBookings = await dbHelper.countDocuments(Booking);
      const pendingBookings = await dbHelper.countDocuments(Booking, { status: 'pending' });
      const completedTrips = await dbHelper.countDocuments(Booking, { status: 'completed' });
      const totalPackages = await dbHelper.countDocuments(Package);
      const totalVehicles = await dbHelper.countDocuments(Vehicle);
      const totalEnquiries = await dbHelper.countDocuments(Enquiry);

      const bookings = await dbHelper.find(Booking, { paymentStatus: 'paid' });
      const totalRevenue = bookings.reduce((sum, b) => sum + (b.estimatedPrice || 0), 0);

      res.status(200).json({
        success: true,
        stats: {
          totalUsers,
          totalBookings,
          pendingBookings,
          completedTrips,
          totalPackages,
          totalVehicles,
          totalEnquiries,
          totalRevenue
        }
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to retrieve stats.' });
    }
  },

  getBookings: async (req, res) => {
    try {
      const bookings = await dbHelper.find(Booking);
      res.status(200).json({ success: true, bookings });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch bookings.' });
    }
  },

  updateBookingStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!['pending', 'approved', 'rejected', 'completed'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status value.' });
      }

      const booking = await dbHelper.findById(Booking, id);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }

      const updatedBooking = await dbHelper.findByIdAndUpdate(Booking, id, { status });

      // Save PDF into the public/invoices directory relative to consolidated root controllers
      const pdfFilename = `receipt-${booking.bookingId}.pdf`;
      const pdfDestPath = path.join(__dirname, '../public/invoices', pdfFilename);
      await generateBookingInvoice(updatedBooking, pdfDestPath);

      await logAdminAction(
        req.user.email,
        'UPDATE_BOOKING_STATUS',
        `Booking ${booking.bookingId} status updated to ${status}`
      );

      res.status(200).json({ success: true, message: `Booking status updated to ${status}.`, booking: updatedBooking });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to update status.' });
    }
  },

  getUsers: async (req, res) => {
    try {
      const users = await dbHelper.find(User);
      res.status(200).json({ success: true, users });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch users.' });
    }
  },

  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;
      const user = await dbHelper.findById(User, id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }

      if (user.role === 'admin') {
        return res.status(400).json({ success: false, message: 'Cannot delete admin user.' });
      }

      await dbHelper.findByIdAndDelete(User, id);
      await logAdminAction(req.user.email, 'DELETE_USER', `Deleted user email ${user.email}`);

      res.status(200).json({ success: true, message: 'User deleted successfully.' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete user.' });
    }
  },

  addVehicle: async (req, res) => {
    try {
      const { name, category, seatingCapacity, acType, pricePerKm, image } = req.body;
      const newVehicle = await dbHelper.create(Vehicle, {
        name,
        category,
        seatingCapacity: parseInt(seatingCapacity, 10),
        acType,
        pricePerKm: parseFloat(pricePerKm),
        image: image || '/images/default-car.jpg',
        isAvailable: true
      });

      await logAdminAction(req.user.email, 'ADD_VEHICLE', `Added vehicle model ${name}`);
      res.status(201).json({ success: true, message: 'Vehicle added successfully.', vehicle: newVehicle });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to add vehicle.' });
    }
  },

  updateVehicle: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, category, seatingCapacity, acType, pricePerKm, image, isAvailable } = req.body;

      const updated = await dbHelper.findByIdAndUpdate(Vehicle, id, {
        name,
        category,
        seatingCapacity: parseInt(seatingCapacity, 10),
        acType,
        pricePerKm: parseFloat(pricePerKm),
        image,
        isAvailable: isAvailable === undefined ? true : !!isAvailable
      });

      await logAdminAction(req.user.email, 'UPDATE_VEHICLE', `Updated vehicle model ${name}`);
      res.status(200).json({ success: true, message: 'Vehicle updated successfully.', vehicle: updated });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update vehicle.' });
    }
  },

  deleteVehicle: async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await dbHelper.findByIdAndDelete(Vehicle, id);
      if (deleted) {
        await logAdminAction(req.user.email, 'DELETE_VEHICLE', `Deleted vehicle ID ${id}`);
      }
      res.status(200).json({ success: true, message: 'Vehicle deleted successfully.' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete vehicle.' });
    }
  },

  addPackage: async (req, res) => {
    try {
      const { name, duration, price, inclusions, image, description } = req.body;
      const parsedInclusions = Array.isArray(inclusions) ? inclusions : inclusions.split(',').map(i => i.trim());
      
      const newPkg = await dbHelper.create(Package, {
        name,
        duration,
        price: parseFloat(price),
        inclusions: parsedInclusions,
        image: image || '/images/default-package.jpg',
        description
      });

      await logAdminAction(req.user.email, 'ADD_PACKAGE', `Added package ${name}`);
      res.status(201).json({ success: true, message: 'Package added successfully.', package: newPkg });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to add package.' });
    }
  },

  updatePackage: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, duration, price, inclusions, image, description } = req.body;
      const parsedInclusions = Array.isArray(inclusions) ? inclusions : inclusions.split(',').map(i => i.trim());

      const updated = await dbHelper.findByIdAndUpdate(Package, id, {
        name,
        duration,
        price: parseFloat(price),
        inclusions: parsedInclusions,
        image,
        description
      });

      await logAdminAction(req.user.email, 'UPDATE_PACKAGE', `Updated package ${name}`);
      res.status(200).json({ success: true, message: 'Package updated successfully.', package: updated });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update package.' });
    }
  },

  deletePackage: async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await dbHelper.findByIdAndDelete(Package, id);
      if (deleted) {
        await logAdminAction(req.user.email, 'DELETE_PACKAGE', `Deleted package ID ${id}`);
      }
      res.status(200).json({ success: true, message: 'Package deleted successfully.' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete package.' });
    }
  },

  addBlog: async (req, res) => {
    try {
      const { title, image, description, category, author } = req.body;
      const newBlog = await dbHelper.create(Blog, {
        title,
        image: image || '/images/default-blog.jpg',
        description,
        category,
        author: author || 'Ooty Travel Designer Admin'
      });

      await logAdminAction(req.user.email, 'ADD_BLOG', `Created blog post: ${title}`);
      res.status(201).json({ success: true, message: 'Blog added successfully.', blog: newBlog });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to add blog.' });
    }
  },

  updateBlog: async (req, res) => {
    try {
      const { id } = req.params;
      const { title, image, description, category, author } = req.body;

      const updated = await dbHelper.findByIdAndUpdate(Blog, id, {
        title,
        image,
        description,
        category,
        author
      });

      await logAdminAction(req.user.email, 'UPDATE_BLOG', `Updated blog post: ${title}`);
      res.status(200).json({ success: true, message: 'Blog updated successfully.', blog: updated });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update blog.' });
    }
  },

  deleteBlog: async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await dbHelper.findByIdAndDelete(Blog, id);
      if (deleted) {
        await logAdminAction(req.user.email, 'DELETE_BLOG', `Deleted blog post ID ${id}`);
      }
      res.status(200).json({ success: true, message: 'Blog deleted successfully.' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete blog.' });
    }
  },

  addDestination: async (req, res) => {
    try {
      const { name, image, description } = req.body;
      const newDest = await dbHelper.create(Destination, {
        name,
        image: image || '/images/default-dest.jpg',
        description
      });
      await logAdminAction(req.user.email, 'ADD_DESTINATION', `Added destination: ${name}`);
      res.status(201).json({ success: true, message: 'Destination added successfully.', destination: newDest });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to add destination.' });
    }
  },

  updateDestination: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, image, description } = req.body;
      const updated = await dbHelper.findByIdAndUpdate(Destination, id, { name, image, description });
      await logAdminAction(req.user.email, 'UPDATE_DESTINATION', `Updated destination: ${name}`);
      res.status(200).json({ success: true, message: 'Destination updated successfully.', destination: updated });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update destination.' });
    }
  },

  deleteDestination: async (req, res) => {
    try {
      const { id } = req.params;
      await dbHelper.findByIdAndDelete(Destination, id);
      await logAdminAction(req.user.email, 'DELETE_DESTINATION', `Deleted destination ID ${id}`);
      res.status(200).json({ success: true, message: 'Destination deleted successfully.' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete destination.' });
    }
  },

  getTestimonials: async (req, res) => {
    try {
      const testimonials = await dbHelper.find(Testimonial);
      res.status(200).json({ success: true, testimonials });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch testimonials.' });
    }
  },

  approveTestimonial: async (req, res) => {
    try {
      const { id } = req.params;
      const updated = await dbHelper.findByIdAndUpdate(Testimonial, id, { isApproved: true });
      await logAdminAction(req.user.email, 'APPROVE_REVIEW', `Approved testimonial from ${updated.name}`);
      res.status(200).json({ success: true, message: 'Review approved successfully.', testimonial: updated });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to approve review.' });
    }
  },

  deleteTestimonial: async (req, res) => {
    try {
      const { id } = req.params;
      await dbHelper.findByIdAndDelete(Testimonial, id);
      await logAdminAction(req.user.email, 'DELETE_REVIEW', `Deleted testimonial ID ${id}`);
      res.status(200).json({ success: true, message: 'Review deleted successfully.' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete review.' });
    }
  },

  getEnquiries: async (req, res) => {
    try {
      const enquiries = await dbHelper.find(Enquiry);
      res.status(200).json({ success: true, enquiries });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch enquiries.' });
    }
  },

  replyEnquiry: async (req, res) => {
    try {
      const { id } = req.params;
      const { replyText } = req.body;

      if (!replyText) {
        return res.status(400).json({ success: false, message: 'Reply text is required.' });
      }

      const updated = await dbHelper.findByIdAndUpdate(Enquiry, id, {
        reply: replyText,
        status: 'replied'
      });

      console.log(`\n[EMAIL SIMULATION] Sending reply enquiry to ${updated.email}`);
      console.log(`Message: ${replyText}\n`);

      await logAdminAction(req.user.email, 'REPLY_ENQUIRY', `Replied to enquiry from ${updated.name}`);

      res.status(200).json({ success: true, message: 'Reply submitted successfully.', enquiry: updated });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to reply to enquiry.' });
    }
  },

  getActivityLogs: async (req, res) => {
    try {
      const logs = await dbHelper.find(Log);
      res.status(200).json({ success: true, logs });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch activity logs.' });
    }
  }
};

module.exports = adminController;
