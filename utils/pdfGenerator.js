const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const generateBookingInvoice = (booking, outputPath) => {
  return new Promise((resolve, reject) => {
    try {
      // Ensure directory exists
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const doc = new PDFDocument({ margin: 50 });
      const writeStream = fs.createWriteStream(outputPath);

      doc.pipe(writeStream);

      // Header Banner (Primary Color Box)
      doc
        .rect(0, 0, 612, 100)
        .fill('#0D6EFD');

      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(24)
        .text('OOTY TRAVEL DESIGNER', 50, 35);

      doc
        .fontSize(10)
        .font('Helvetica')
        .text('Trusted Cab Services & Tour Packages', 50, 65);

      doc
        .text('Contact: +91 98765 43210  |  info@ootytraveldesigner.com', 300, 45, { align: 'right', width: 262 });

      // Title & Date
      doc
        .fillColor('#333333')
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('BOOKING RECEIPT', 50, 130);

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Date Issued: ${new Date().toLocaleDateString()}`, 50, 150)
        .text(`Booking ID: ${booking.bookingId}`, 50, 165);

      // Status Badges
      const statusColor = booking.status === 'approved' ? '#198754' : booking.status === 'pending' ? '#FFC107' : '#DC3545';
      doc
        .fillColor(statusColor)
        .font('Helvetica-Bold')
        .text(`Status: ${booking.status.toUpperCase()}`, 350, 130, { align: 'right', width: 212 });

      const payColor = booking.paymentStatus === 'paid' ? '#198754' : '#DC3545';
      doc
        .fillColor(payColor)
        .text(`Payment: ${booking.paymentStatus.toUpperCase()}`, 350, 145, { align: 'right', width: 212 });

      // Line Separator
      doc
        .moveTo(50, 190)
        .lineTo(562, 190)
        .strokeColor('#EEEEEE')
        .stroke();

      // Customer Details
      doc
        .fillColor('#333333')
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('Customer Information', 50, 205);

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Full Name: ${booking.fullName}`, 55, 225)
        .text(`Mobile: ${booking.mobileNumber}`, 55, 240)
        .text(`Email: ${booking.email}`, 55, 255);

      // Journey Details
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('Journey Information', 320, 205);

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Vehicle: ${booking.vehicleType} (${booking.vehicleCategory.toUpperCase()})`, 325, 225)
        .text(`Passengers: ${booking.passengers}`, 325, 240)
        .text(`Journey Date: ${new Date(booking.journeyDate).toLocaleDateString()}`, 325, 255);
      
      if (booking.returnDate) {
        doc.text(`Return Date: ${new Date(booking.returnDate).toLocaleDateString()}`, 325, 270);
      }

      // Route Details
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('Route Details', 50, 295);

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Pickup: ${booking.pickupLocation}`, 55, 315)
        .text(`Drop: ${booking.dropLocation}`, 55, 330)
        .text(`Est. Distance: ${booking.estimatedDistance} KM`, 55, 345);

      // Pricing details Table-like representation
      doc
        .rect(50, 380, 512, 30)
        .fill('#F8F9FA');

      doc
        .fillColor('#333333')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text('Pricing Summary', 60, 390);

      doc
        .text('Amount', 450, 390, { align: 'right', width: 100 });

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Estimated Travel Fare (${booking.estimatedDistance} KM x ₹${(booking.estimatedPrice / (booking.estimatedDistance || 1)).toFixed(2)}/KM avg)`, 60, 425);
      doc
        .text(`₹${booking.estimatedPrice.toFixed(2)}`, 450, 425, { align: 'right', width: 100 });

      doc
        .text('GST & Toll Charges (Included)', 60, 445);
      doc
        .text('₹0.00', 450, 445, { align: 'right', width: 100 });

      // Total Line
      doc
        .moveTo(50, 470)
        .lineTo(562, 470)
        .strokeColor('#DDDDDD')
        .stroke();

      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('Total Amount Payable', 60, 485);
      doc
        .fontSize(14)
        .fillColor('#0D6EFD')
        .text(`₹${booking.estimatedPrice.toFixed(2)}`, 450, 483, { align: 'right', width: 100 });

      // Special Requirements (if any)
      if (booking.specialRequirements) {
        doc
          .fillColor('#333333')
          .font('Helvetica-Bold')
          .fontSize(10)
          .text('Special Requirements / Notes:', 50, 525);
        doc
          .font('Helvetica')
          .fontSize(9)
          .text(booking.specialRequirements, 55, 540, { width: 500 });
      }

      // Footer Notes
      doc
        .fillColor('#777777')
        .font('Helvetica-Oblique')
        .fontSize(8)
        .text('Thank you for booking with Ooty Travel Designer! Have a safe and happy journey.', 50, 700, { align: 'center', width: 512 });

      doc
        .text('This is a computer-generated receipt and does not require a physical signature.', 50, 715, { align: 'center', width: 512 });

      doc.end();

      writeStream.on('finish', () => {
        resolve();
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = { generateBookingInvoice };
