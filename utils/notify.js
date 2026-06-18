// Notification dispatcher simulation for email, WhatsApp, and Admin alerts

const sendNotifications = async (booking) => {
  const { bookingId, fullName, mobileNumber, email, pickupLocation, dropLocation, journeyDate, vehicleType, estimatedPrice } = booking;
  
  console.log(`\n=================== NOTIFICATION DISPATCHED [Booking ID: ${bookingId}] ===================`);
  
  // 1. Email Notification Simulation
  console.log(`[EMAIL SENT] To: ${email}`);
  console.log(`Subject: Booking Confirmation Request - Ooty Travel Designer`);
  console.log(`Body: Hello ${fullName}, thank you for choosing Ooty Travel Designer. Your booking reference is ${bookingId}. Journey from ${pickupLocation} to ${dropLocation} is scheduled on ${new Date(journeyDate).toLocaleDateString()} in a ${vehicleType}. Estimated Fare: ₹${estimatedPrice}. Invoice details are attached.`);
  console.log('---------------------------------------------------------------------------------');

  // 2. WhatsApp Notification Simulation
  console.log(`[WHATSAPP SENT] To: +91 ${mobileNumber}`);
  console.log(`Message: 🚗 *Ooty Travel Designer* \nHello ${fullName}, your booking request *${bookingId}* has been received!\n📍 Route: ${pickupLocation} ➡️ ${dropLocation}\n📅 Date: ${new Date(journeyDate).toLocaleDateString()}\n🚘 Car: ${vehicleType}\n💰 Est. Price: ₹${estimatedPrice}\nWe will contact you shortly with driver details. Have a pleasant day!`);
  console.log('---------------------------------------------------------------------------------');

  // 3. Admin Notification Simulation
  console.log(`[ADMIN ALERT] New Booking Request Received!`);
  console.log(`Details: Booking ${bookingId} created by ${fullName} (${mobileNumber}). Needs approval.`);
  console.log(`=========================================================================================\n`);
};

module.exports = { sendNotifications };
