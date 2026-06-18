const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const bookingController = require('../controllers/bookingController');
const adminController = require('../controllers/adminController');
const publicController = require('../controllers/publicController');

const { auth, adminAuth } = require('../middleware/auth');

// ==========================================
// PUBLIC ROUTES
// ==========================================
router.get('/fleet', publicController.getFleet);
router.get('/packages', publicController.getPackages);
router.get('/destinations', publicController.getDestinations);
router.get('/testimonials', publicController.getTestimonials);
router.post('/testimonials', publicController.submitTestimonial);
router.get('/blogs', publicController.getBlogs);
router.get('/blogs/:id', publicController.getBlogDetails);
router.post('/enquiries', publicController.submitEnquiry);

// Route Calculator (Dynamic pricing)
router.post('/bookings/calculate', bookingController.calculateRoute);

// Guest Booking Submission
router.post('/bookings/guest', bookingController.submitBooking);

// ==========================================
// USER AUTHENTICATION ROUTES
// ==========================================
router.post('/auth/register', authController.register);
router.post('/auth/verify-otp', authController.verifyOtp);
router.post('/auth/resend-otp', authController.resendOtp);
router.post('/auth/login', authController.login);
router.post('/auth/forgot-password', authController.forgotPassword);
router.post('/auth/reset-password', authController.resetPassword);

// Authenticated User Profile Routes
router.get('/auth/profile', auth, authController.getProfile);
router.put('/auth/profile', auth, authController.updateProfile);

// Authenticated User Booking Routes
router.post('/bookings', auth, bookingController.submitBooking);
router.get('/bookings/my', auth, bookingController.getMyBookings);
router.post('/bookings/payment-simulate', bookingController.simulatePayment); // public/user simulate payment API

// ==========================================
// ADMIN DASHBOARD ROUTES (JWT + Admin Role check)
// ==========================================
router.get('/admin/stats', auth, adminAuth, adminController.getStats);
router.get('/admin/logs', auth, adminAuth, adminController.getActivityLogs);

// Booking Management
router.get('/admin/bookings', auth, adminAuth, adminController.getBookings);
router.put('/admin/bookings/:id/status', auth, adminAuth, adminController.updateBookingStatus);

// User Management
router.get('/admin/users', auth, adminAuth, adminController.getUsers);
router.delete('/admin/users/:id', auth, adminAuth, adminController.deleteUser);

// Vehicle Management
router.post('/admin/vehicles', auth, adminAuth, adminController.addVehicle);
router.put('/admin/vehicles/:id', auth, adminAuth, adminController.updateVehicle);
router.delete('/admin/vehicles/:id', auth, adminAuth, adminController.deleteVehicle);

// Package Management
router.post('/admin/packages', auth, adminAuth, adminController.addPackage);
router.put('/admin/packages/:id', auth, adminAuth, adminController.updatePackage);
router.delete('/admin/packages/:id', auth, adminAuth, adminController.deletePackage);

// Blog Management
router.post('/admin/blogs', auth, adminAuth, adminController.addBlog);
router.put('/admin/blogs/:id', auth, adminAuth, adminController.updateBlog);
router.delete('/admin/blogs/:id', auth, adminAuth, adminController.deleteBlog);

// Destination Management
router.post('/admin/destinations', auth, adminAuth, adminController.addDestination);
router.put('/admin/destinations/:id', auth, adminAuth, adminController.updateDestination);
router.delete('/admin/destinations/:id', auth, adminAuth, adminController.deleteDestination);

// Testimonial Approvals
router.get('/admin/testimonials', auth, adminAuth, adminController.getTestimonials);
router.put('/admin/testimonials/:id/approve', auth, adminAuth, adminController.approveTestimonial);
router.delete('/admin/testimonials/:id', auth, adminAuth, adminController.deleteTestimonial);

// Contact Enquiries
router.get('/admin/enquiries', auth, adminAuth, adminController.getEnquiries);
router.post('/admin/enquiries/:id/reply', auth, adminAuth, adminController.replyEnquiry);

module.exports = router;
