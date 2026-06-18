const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dbHelper = require('../utils/dbHelper');
const User = require('../models/User');
const { JWT_SECRET } = require('../middleware/auth');

const authController = {
  register: async (req, res) => {
    try {
      const { fullName, email, mobileNumber, password, confirmPassword } = req.body;

      if (!fullName || !email || !mobileNumber || !password || !confirmPassword) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
      }

      if (password !== confirmPassword) {
        return res.status(400).json({ success: false, message: 'Passwords do not match.' });
      }

      const existingUser = await dbHelper.findOne(User, { email });
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'Email already registered.' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      const totalUsers = await dbHelper.countDocuments(User);
      const role = totalUsers === 0 ? 'admin' : 'user';

      const newUser = await dbHelper.create(User, {
        fullName,
        email,
        mobileNumber,
        password: hashedPassword,
        role,
        otp,
        otpExpires,
        isVerified: false
      });

      console.log(`\n[OTP SIMULATION] Verification OTP for user ${email}: ${otp}\n`);

      res.status(201).json({
        success: true,
        message: 'Registration successful. Please verify using the OTP sent to your email/mobile.',
        email
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Registration failed.' });
    }
  },

  verifyOtp: async (req, res) => {
    try {
      const { email, otp } = req.body;

      if (!email || !otp) {
        return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
      }

      const user = await dbHelper.findOne(User, { email });
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }

      if (user.otp !== otp || new Date(user.otpExpires) < new Date()) {
        return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
      }

      await dbHelper.findByIdAndUpdate(User, user._id, {
        isVerified: true,
        otp: null,
        otpExpires: null
      });

      const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '1d' });

      res.status(200).json({
        success: true,
        message: 'OTP verified successfully.',
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          mobileNumber: user.mobileNumber,
          role: user.role
        }
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'OTP verification failed.' });
    }
  },

  resendOtp: async (req, res) => {
    try {
      const { email } = req.body;
      const user = await dbHelper.findOne(User, { email });
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }

      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      await dbHelper.findByIdAndUpdate(User, user._id, { otp, otpExpires });

      console.log(`\n[OTP SIMULATION] New Verification OTP for user ${email}: ${otp}\n`);

      res.status(200).json({ success: true, message: 'OTP resent successfully.' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to resend OTP.' });
    }
  },

  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required.' });
      }

      const user = await dbHelper.findOne(User, { email });
      if (!user) {
        return res.status(400).json({ success: false, message: 'Invalid credentials.' });
      }

      if (!user.isVerified) {
        return res.status(403).json({ success: false, isNotVerified: true, message: 'Account email is not verified yet.', email: user.email });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Invalid credentials.' });
      }

      const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '1d' });

      res.status(200).json({
        success: true,
        message: 'Login successful.',
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          mobileNumber: user.mobileNumber,
          role: user.role
        }
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Login failed.' });
    }
  },

  forgotPassword: async (req, res) => {
    try {
      const { email } = req.body;
      const user = await dbHelper.findOne(User, { email });
      if (!user) {
        return res.status(404).json({ success: false, message: 'No user registered with this email.' });
      }

      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      await dbHelper.findByIdAndUpdate(User, user._id, { otp, otpExpires });

      console.log(`\n[OTP SIMULATION] Forgot Password OTP for user ${email}: ${otp}\n`);

      res.status(200).json({ success: true, message: 'Reset password OTP sent to email.', email });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to send OTP.' });
    }
  },

  resetPassword: async (req, res) => {
    try {
      const { email, otp, password, confirmPassword } = req.body;

      if (!email || !otp || !password || !confirmPassword) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
      }

      if (password !== confirmPassword) {
        return res.status(400).json({ success: false, message: 'Passwords do not match.' });
      }

      const user = await dbHelper.findOne(User, { email });
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }

      if (user.otp !== otp || new Date(user.otpExpires) < new Date()) {
        return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      await dbHelper.findByIdAndUpdate(User, user._id, {
        password: hashedPassword,
        otp: null,
        otpExpires: null
      });

      res.status(200).json({ success: true, message: 'Password reset successful. You can now login.' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to reset password.' });
    }
  },

  getProfile: async (req, res) => {
    res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        mobileNumber: req.user.mobileNumber,
        role: req.user.role
      }
    });
  },

  updateProfile: async (req, res) => {
    try {
      const { fullName, mobileNumber, password } = req.body;
      const updateData = { fullName, mobileNumber };

      if (password) {
        const salt = await bcrypt.genSalt(10);
        updateData.password = await bcrypt.hash(password, salt);
      }

      const updatedUser = await dbHelper.findByIdAndUpdate(User, req.user._id, updateData);

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully.',
        user: {
          id: updatedUser._id,
          fullName: updatedUser.fullName,
          email: updatedUser.email,
          mobileNumber: updatedUser.mobileNumber,
          role: updatedUser.role
        }
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to update profile.' });
    }
  }
};

module.exports = authController;
