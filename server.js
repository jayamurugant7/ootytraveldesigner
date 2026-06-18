require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const connectDB = require('./config/db');
const apiRoutes = require('./routes/api');
const dbHelper = require('./utils/dbHelper');

// Models for Seeding
const Vehicle = require('./models/Vehicle');
const Package = require('./models/Package');
const Destination = require('./models/Destination');
const Testimonial = require('./models/Testimonial');
const Blog = require('./models/Blog');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 5000;

// Security and Parsers
app.use(helmet({
  contentSecurityPolicy: false, // Turn off CSP for easy loading of external fonts/icons in sandbox
  crossOriginEmbedderPolicy: false
}));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure public/invoices folder exists
const invoiceDir = path.join(__dirname, 'public/invoices');
if (!fs.existsSync(invoiceDir)) {
  fs.mkdirSync(invoiceDir, { recursive: true });
}

// Serve Frontend Static files from consolidated public directory
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api', apiRoutes);

// Database Seed Function
const seedDatabase = async () => {
  try {
    // 1. Seed Vehicles
    const vehicleCount = await dbHelper.countDocuments(Vehicle);
    if (vehicleCount === 0) {
      console.log('Seeding initial vehicles...');
      const vehicles = [
        { name: 'Swift', category: 'hatchback', seatingCapacity: 4, acType: 'ac', pricePerKm: 12, image: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=400&q=80' },
        { name: 'WagonR', category: 'hatchback', seatingCapacity: 4, acType: 'ac', pricePerKm: 11, image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=400&q=80' },
        { name: 'Dzire', category: 'sedan', seatingCapacity: 4, acType: 'ac', pricePerKm: 14, image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=400&q=80' },
        { name: 'Etios', category: 'sedan', seatingCapacity: 4, acType: 'ac', pricePerKm: 15, image: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=400&q=80' },
        { name: 'Innova Crysta', category: 'suv', seatingCapacity: 7, acType: 'ac', pricePerKm: 20, image: 'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=400&q=80' },
        { name: 'Ertiga', category: 'suv', seatingCapacity: 6, acType: 'ac', pricePerKm: 16, image: 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=400&q=80' },
        { name: 'BMW 5 Series', category: 'luxury', seatingCapacity: 4, acType: 'ac', pricePerKm: 35, image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=400&q=80' },
        { name: 'Mercedes E-Class', category: 'luxury', seatingCapacity: 4, acType: 'ac', pricePerKm: 40, image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=400&q=80' },
        { name: 'Audi A6', category: 'luxury', seatingCapacity: 4, acType: 'ac', pricePerKm: 38, image: 'https://images.unsplash.com/photo-1606896328312-74e1758e7de7?auto=format&fit=crop&w=400&q=80' }
      ];
      for (const v of vehicles) {
        await dbHelper.create(Vehicle, v);
      }
    }

    // 2. Seed Tour Packages
    const packageCount = await dbHelper.countDocuments(Package);
    if (packageCount === 0) {
      console.log('Seeding initial tour packages...');
      const packages = [
        { name: 'Ooty 2 Days Package', duration: '2 Days / 1 Night', price: 4999, inclusions: ['Sightseeing Private Cab', 'Comfortable Hotel Room', 'Tea Estates Entry', 'Ooty Lake Boating'], image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80', description: 'A brief yet refreshing trip to the beautiful hill station of Ooty. Ideal for weekend getaways.' },
        { name: 'Ooty 3 Days Package', duration: '3 Days / 2 Nights', price: 7499, inclusions: ['Full Cab Sightseeing Ooty & Coonoor', 'Premium 3-Star Hotel', 'Daily Complimentary Breakfast', 'Toy Train Experience'], image: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=600&q=80', description: 'Explore both Ooty and Coonoor at leisure. Travel comfortably with our experienced tour driver.' },
        { name: 'Kerala 5 Days Package', duration: '5 Days / 4 Nights', price: 14999, inclusions: ['Munnar Tea Hills Tour', 'Alleppey Houseboat Stay', 'All Entry Tickets Included', 'Driver Allowance & Tolls'], image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=600&q=80', description: 'Unravel the wonders of God\'s Own Country. Explore mist-filled valleys, houseboats, and scenic backwaters.' },
        { name: 'Coorg Scenic Tour Package', duration: '3 Days / 2 Nights', price: 8999, inclusions: ['Abbey Falls & Talakaveri Visit', 'Premium Forest Resort Room', 'Estate Coffee Tasting', 'Airport Pick & Drop Cab'], image: 'https://images.unsplash.com/photo-1628155930542-3c7a64e2c833?auto=format&fit=crop&w=600&q=80', description: 'Visit the Scotland of India. Breathe in the crisp mountain air and stroll through lush green coffee gardens.' },
        { name: 'Heritage Mysore Package', duration: '2 Days / 1 Night', price: 3999, inclusions: ['Mysore Palace Tickets', 'Brindavan Gardens Cab Sightseeing', 'Hotel Accommodation', 'English Speaking Guide Driver'], image: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=600&q=80', description: 'Immerse yourself in history and royal grandeur. Experience the beautiful illuminated palace gates.' }
      ];
      for (const p of packages) {
        await dbHelper.create(Package, p);
      }
    }

    // 3. Seed Destinations
    const destCount = await dbHelper.countDocuments(Destination);
    if (destCount === 0) {
      console.log('Seeding initial destinations...');
      const destinations = [
        { name: 'Ooty', image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=400&q=80', description: 'The Queen of Hill Stations, known for tea estates and scenic hills.' },
        { name: 'Coonoor', image: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=400&q=80', description: 'A quiet hill station with panoramic tea valleys and Sim\'s Park.' },
        { name: 'Kodaikanal', image: 'https://images.unsplash.com/photo-1622308644420-b44c330f81d1?auto=format&fit=crop&w=400&q=80', description: 'Princess of Hill Stations, featuring beautiful lakes and pine forests.' },
        { name: 'Mysore', image: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=400&q=80', description: 'The City of Palaces, rich in cultural heritage and royal grandeur.' },
        { name: 'Coorg', image: 'https://images.unsplash.com/photo-1628155930542-3c7a64e2c833?auto=format&fit=crop&w=400&q=80', description: 'Scotland of India, famous for coffee estates and misty weather.' },
        { name: 'Wayanad', image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=400&q=80', description: 'Land of paddy fields, offering caves, waterfalls and wildlife.' },
        { name: 'Munnar', image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=400&q=80', description: 'Scenic hills of Kerala, filled with tea gardens and mist.' },
        { name: 'Kochi', image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=400&q=80', description: 'Vibrant port city blending history with modern coastal charm.' },
        { name: 'Bangalore', image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=400&q=80', description: 'Garden City and Silicon Valley of India, filled with parks and nightlife.' },
        { name: 'Chennai', image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=400&q=80', description: 'Cultural gateway to South India with the famous Marina Beach.' }
      ];
      for (const d of destinations) {
        await dbHelper.create(Destination, d);
      }
    }

    // 4. Seed Testimonials
    const testCount = await dbHelper.countDocuments(Testimonial);
    if (testCount === 0) {
      console.log('Seeding initial testimonials...');
      const testimonials = [
        { name: 'Rajesh Kumar', rating: 5, review: 'Had an amazing family trip to Ooty. The Innova cab was extremely clean, and the driver was very polite and knew all the local spots.', image: 'https://randomuser.me/api/portraits/men/32.jpg', isApproved: true },
        { name: 'Anjali Menon', rating: 5, review: 'Booked a Kerala honeymoon package. Everything from hotels to houseboats and taxi transport was meticulously planned. Superb service!', image: 'https://randomuser.me/api/portraits/women/44.jpg', isApproved: true },
        { name: 'Arjun Gowda', rating: 4, review: 'Excellent taxi service in Bangalore and Mysore. Driver arrived on time and pricing was completely transparent. Will hire again.', image: 'https://randomuser.me/api/portraits/men/85.jpg', isApproved: true }
      ];
      for (const t of testimonials) {
        await dbHelper.create(Testimonial, t);
      }
    }

    // 5. Seed Blogs
    const blogCount = await dbHelper.countDocuments(Blog);
    if (blogCount === 0) {
      console.log('Seeding initial blogs...');
      const blogs = [
        { title: 'Top 10 Attractions in Ooty for First-Time Travelers', image: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=600&q=80', description: 'Explore Ooty\'s best landmarks including Ooty Lake, Doddabetta Peak, Pykara Falls, and the famous Toy Train ride. Plan your weekend trip easily with these key insights.', category: 'Travel Guide', author: 'Ooty Travel Designer Admin' },
        { title: 'A Guide to Booking the Perfect Cab Package in South India', image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80', description: 'Understanding travel fares, selecting the right vehicles (Hatchbacks vs. SUVs), and planning optimal itineraries for scenic road trips across Tamil Nadu, Kerala, and Karnataka.', category: 'Tips & Hacks', author: 'Ooty Travel Designer Admin' }
      ];
      for (const b of blogs) {
        await dbHelper.create(Blog, b);
      }
    }
  } catch (error) {
    console.error('Error seeding initial data:', error);
  }
};

// Start Server
const startServer = async () => {
  await connectDB();
  await seedDatabase();
  
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
