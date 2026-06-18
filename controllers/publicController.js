const dbHelper = require('../utils/dbHelper');
const Vehicle = require('../models/Vehicle');
const Package = require('../models/Package');
const Blog = require('../models/Blog');
const Destination = require('../models/Destination');
const Testimonial = require('../models/Testimonial');
const Enquiry = require('../models/Enquiry');

const publicController = {
  getFleet: async (req, res) => {
    try {
      const vehicles = await dbHelper.find(Vehicle, { isAvailable: true });
      res.status(200).json({ success: true, vehicles });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to fetch vehicles.' });
    }
  },

  getPackages: async (req, res) => {
    try {
      const packages = await dbHelper.find(Package);
      res.status(200).json({ success: true, packages });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to fetch packages.' });
    }
  },

  getDestinations: async (req, res) => {
    try {
      const destinations = await dbHelper.find(Destination);
      res.status(200).json({ success: true, destinations });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to fetch destinations.' });
    }
  },

  getTestimonials: async (req, res) => {
    try {
      const testimonials = await dbHelper.find(Testimonial, { isApproved: true });
      res.status(200).json({ success: true, testimonials });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to fetch reviews.' });
    }
  },

  submitTestimonial: async (req, res) => {
    try {
      const { name, rating, review, image } = req.body;
      if (!name || !rating || !review) {
        return res.status(400).json({ success: false, message: 'Name, rating and review are required fields.' });
      }

      const newReview = await dbHelper.create(Testimonial, {
        name,
        rating: parseInt(rating, 10),
        review,
        image: image || '/images/default-user.jpg',
        isApproved: false
      });

      res.status(201).json({
        success: true,
        message: 'Review submitted successfully. It will appear after administrator approval.',
        testimonial: newReview
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to submit review.' });
    }
  },

  getBlogs: async (req, res) => {
    try {
      const { search, category } = req.query;
      let blogs = await dbHelper.find(Blog);

      if (search) {
        const query = search.toLowerCase();
        blogs = blogs.filter(b => 
          b.title.toLowerCase().includes(query) || 
          b.description.toLowerCase().includes(query)
        );
      }

      if (category) {
        blogs = blogs.filter(b => b.category === category);
      }

      res.status(200).json({ success: true, blogs });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to fetch blogs.' });
    }
  },

  getBlogDetails: async (req, res) => {
    try {
      const { id } = req.params;
      const blog = await dbHelper.findById(Blog, id);
      if (!blog) {
        return res.status(404).json({ success: false, message: 'Blog not found.' });
      }
      res.status(200).json({ success: true, blog });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to fetch blog details.' });
    }
  },

  submitEnquiry: async (req, res) => {
    try {
      const { name, phone, email, message } = req.body;
      if (!name || !phone || !email || !message) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
      }

      const newEnquiry = await dbHelper.create(Enquiry, { name, phone, email, message });

      console.log(`\n[ADMIN ALERT] New Contact Enquiry from ${name} (${phone})`);
      console.log(`Message: ${message}\n`);

      res.status(201).json({
        success: true,
        message: 'Your enquiry has been submitted. Our team will contact you shortly.',
        enquiry: newEnquiry
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to submit enquiry.' });
    }
  }
};

module.exports = publicController;
