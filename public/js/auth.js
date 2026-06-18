/* ==========================================================================
   OOTY TRAVEL DESIGNER - AUTHENTICATION & DASHBOARD
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Bind Login Form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) loginForm.addEventListener('submit', handleLogin);

  // Bind Register Form
  const registerForm = document.getElementById('registerForm');
  if (registerForm) registerForm.addEventListener('submit', handleRegister);

  // Bind OTP Form
  const otpForm = document.getElementById('otpForm');
  if (otpForm) otpForm.addEventListener('submit', handleOtpVerify);

  // Bind Forgot Password Form
  const forgotForm = document.getElementById('forgotForm');
  if (forgotForm) forgotForm.addEventListener('submit', handleForgot);

  // Bind Reset Password Form
  const resetForm = document.getElementById('resetForm');
  if (resetForm) resetForm.addEventListener('submit', handleResetPassword);

  // Load Dashboard Data if on dashboard page
  if (window.location.pathname.includes('dashboard.html')) {
    checkAuthAndLoadDashboard();
  }

  // Handle Home page booking submit
  const mainBookingForm = document.getElementById('mainBookingForm');
  if (mainBookingForm) {
    mainBookingForm.addEventListener('submit', handleBookingSubmit);
  }
});

// ==========================================
// LOGIN & REGISTRATION HANDLERS
// ==========================================
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (data.success) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      // Close modal
      const modal = bootstrap.Modal.getInstance(document.getElementById('authModal'));
      if (modal) modal.hide();

      alert('Logged in successfully!');
      
      if (data.user.role === 'admin') {
        window.location.href = '/admin.html';
      } else {
        window.location.href = '/dashboard.html';
      }
    } else if (data.isNotVerified) {
      alert(data.message);
      // Switch modal view to OTP
      showOtpVerification(data.email);
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Failed to login. Please try again.');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const fullName = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const mobileNumber = document.getElementById('regPhone').value;
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;

  if (password !== confirmPassword) {
    alert('Passwords do not match.');
    return;
  }

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, email, mobileNumber, password, confirmPassword })
    });
    const data = await res.json();

    if (data.success) {
      alert(data.message);
      showOtpVerification(data.email);
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Failed to register.');
  }
}

function showOtpVerification(email) {
  // Hide login/reg tab panes
  document.getElementById('login-tab-pane').classList.remove('show', 'active');
  document.getElementById('register-tab-pane').classList.remove('show', 'active');
  document.getElementById('forgot-tab-pane').classList.remove('show', 'active');
  
  // Show OTP pane
  const otpPane = document.getElementById('otp-tab-pane');
  otpPane.classList.add('show', 'active');
  document.getElementById('otpEmail').value = email;
}

async function handleOtpVerify(e) {
  e.preventDefault();
  const email = document.getElementById('otpEmail').value;
  const otp = document.getElementById('otpCode').value;

  try {
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp })
    });
    const data = await res.json();

    if (data.success) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      alert('Account verified successfully!');
      window.location.reload();
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Verification failed.');
  }
}

async function handleForgot(e) {
  e.preventDefault();
  const email = document.getElementById('forgotEmail').value;

  try {
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();

    if (data.success) {
      alert(data.message);
      // Show reset pane
      document.getElementById('forgot-tab-pane').classList.remove('show', 'active');
      const resetPane = document.getElementById('reset-tab-pane');
      resetPane.classList.add('show', 'active');
      document.getElementById('resetEmail').value = email;
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Failed to send reset code.');
  }
}

async function handleResetPassword(e) {
  e.preventDefault();
  const email = document.getElementById('resetEmail').value;
  const otp = document.getElementById('resetOtp').value;
  const password = document.getElementById('resetPasswordInput').value;
  const confirmPassword = document.getElementById('resetConfirmPasswordInput').value;

  try {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp, password, confirmPassword })
    });
    const data = await res.json();

    if (data.success) {
      alert(data.message);
      // Redirect back to login pane
      document.getElementById('reset-tab-pane').classList.remove('show', 'active');
      document.getElementById('login-tab-pane').classList.add('show', 'active');
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Password reset failed.');
  }
}

// ==========================================
// USER DASHBOARD LOGIC
// ==========================================
function checkAuthAndLoadDashboard() {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');

  if (!token || !user) {
    alert('Access denied. Please login first.');
    window.location.href = '/index.html';
    return;
  }

  // Load Profile management details
  const userData = JSON.parse(user);
  document.getElementById('dashWelcomeName').textContent = userData.fullName;
  document.getElementById('profileName').value = userData.fullName;
  document.getElementById('profilePhone').value = userData.mobileNumber;
  document.getElementById('profileEmail').value = userData.email;

  // Bind Profile form submit
  document.getElementById('profileForm').addEventListener('submit', handleProfileUpdate);

  loadUserBookings();
}

async function loadUserBookings() {
  const token = localStorage.getItem('token');
  const tbody = document.getElementById('dashboardBookingsTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/bookings/my', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();

    if (data.success && data.bookings.length > 0) {
      tbody.innerHTML = data.bookings.map(b => {
        const dateStr = new Date(b.journeyDate).toLocaleDateString();
        const payStatus = b.paymentStatus === 'paid' 
          ? `<span class="badge bg-success"><i class="bi bi-patch-check-fill"></i> Paid</span>` 
          : `<button class="btn btn-sm btn-outline-warning rounded-pill px-3" onclick="triggerCheckout('${b.bookingId}', ${b.estimatedPrice})"><i class="bi bi-wallet2"></i> Pay Now</button>`;
        
        let statusBadge = '';
        if (b.status === 'pending') statusBadge = '<span class="badge bg-warning text-dark">Pending Approval</span>';
        else if (b.status === 'approved') statusBadge = '<span class="badge bg-success">Approved</span>';
        else if (b.status === 'rejected') statusBadge = '<span class="badge bg-danger">Rejected</span>';
        else if (b.status === 'completed') statusBadge = '<span class="badge bg-primary">Completed</span>';

        const downloadInvoiceBtn = b.invoicePath 
          ? `<a href="${b.invoicePath}" target="_blank" class="btn btn-sm btn-outline-primary rounded-circle"><i class="bi bi-file-earmark-pdf"></i></a>` 
          : `<span class="text-muted small">Generating...</span>`;

        return `
          <tr>
            <td><strong>#${b.bookingId}</strong></td>
            <td>${dateStr}</td>
            <td>${b.pickupLocation} ➡️ ${b.dropLocation}</td>
            <td>${b.vehicleType}</td>
            <td>₹${b.estimatedPrice}</td>
            <td>${statusBadge}</td>
            <td>${payStatus}</td>
            <td class="text-center">${downloadInvoiceBtn}</td>
          </tr>
        `;
      }).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No bookings found. Try booking a cab from the homepage!</td></tr>`;
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-danger">Failed to load bookings. Please reload.</td></tr>`;
  }
}

async function handleProfileUpdate(e) {
  e.preventDefault();
  const token = localStorage.getItem('token');
  const fullName = document.getElementById('profileName').value;
  const mobileNumber = document.getElementById('profilePhone').value;
  const password = document.getElementById('profilePassword').value;

  try {
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ fullName, mobileNumber, password })
    });
    const data = await res.json();

    if (data.success) {
      localStorage.setItem('user', JSON.stringify(data.user));
      alert('Profile updated successfully!');
      window.location.reload();
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Failed to update profile.');
  }
}

// ==========================================
// CLIENT BOOKING SUBMISSION HANDLER
// ==========================================
async function handleBookingSubmit(e) {
  e.preventDefault();
  const token = localStorage.getItem('token');

  const payload = {
    fullName: document.getElementById('bookingName').value,
    mobileNumber: document.getElementById('bookingPhone').value,
    email: document.getElementById('bookingEmail').value,
    pickupLocation: document.getElementById('bookingPickup').value,
    dropLocation: document.getElementById('bookingDrop').value,
    journeyDate: document.getElementById('bookingDate').value,
    returnDate: document.getElementById('bookingReturnDate').value || null,
    vehicleType: document.getElementById('bookingVehicleType').value,
    passengers: document.getElementById('bookingPassengers').value,
    specialRequirements: document.getElementById('bookingSpecial').value || ''
  };

  const endpoint = token ? '/api/bookings' : '/api/bookings/guest';
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      alert(`Booking requested successfully! Booking Reference: ${data.booking.bookingId}`);
      document.getElementById('mainBookingForm').reset();
      
      if (document.getElementById('calculatorResultCard')) {
        document.getElementById('calculatorResultCard').classList.add('d-none');
      }

      // Show Payment simulation immediately for guest checkout or user
      triggerCheckout(data.booking.bookingId, data.booking.estimatedPrice);
    } else {
      alert('Error: ' + data.message);
    }
  } catch (err) {
    alert('Failed to process booking request.');
  }
}

// ==========================================
// PAYMENT CHECKOUT INTEGRATION SIMULATOR
// ==========================================
window.triggerCheckout = (bookingId, amount) => {
  const modalHTML = `
    <div class="modal fade" id="paymentCheckoutModal" tabindex="-1" data-bs-backdrop="static" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content glass-card p-3">
          <div class="modal-header border-0">
            <h5 class="modal-title fw-bold text-primary"><i class="bi bi-credit-card-2-back"></i> Secure Payment Gateway</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <div class="alert bg-light border p-3 rounded-3 mb-4">
              <div class="small text-muted">Booking Reference</div>
              <div class="fw-bold fs-5 text-dark">${bookingId}</div>
              <div class="small text-muted mt-2">Total Amount Payable</div>
              <div class="fw-extrabold fs-4 text-success">₹${amount}</div>
            </div>
            
            <h6 class="fw-semibold mb-3">Select Payment Method:</h6>
            <div class="list-group mb-4">
              <label class="list-group-item d-flex gap-3 align-items-center py-3 border-0 bg-transparent">
                <input class="form-check-input flex-shrink-0" type="radio" name="paymentOption" value="UPI" checked>
                <span>
                  <strong>UPI Checkout</strong>
                  <span class="d-block small text-muted">GPay, PhonePe, Paytm, BHIM UPI</span>
                </span>
              </label>
              <label class="list-group-item d-flex gap-3 align-items-center py-3 border-0 bg-transparent">
                <input class="form-check-input flex-shrink-0" type="radio" name="paymentOption" value="Razorpay">
                <span>
                  <strong>Razorpay Portal</strong>
                  <span class="d-block small text-muted">Credit Card / Debit Card / Net Banking</span>
                </span>
              </label>
            </div>
            
            <div id="upiSection" class="text-center p-3 mb-3 border bg-white rounded-3">
              <div class="fw-bold mb-2">Scan QR code using UPI App</div>
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=ootytravels@okaxis%26pn=OotyTravelDesigner%26am=${amount}%26cu=INR" alt="UPI QR Code" class="img-fluid border p-1 rounded bg-white" style="width: 140px;">
              <div class="small text-muted mt-2">or pay manually using UPI ID: <strong>ootytravels@okaxis</strong></div>
            </div>

            <button type="button" class="btn btn-primary-custom w-100 py-2" id="submitPaymentSim">Verify & Confirm Payment</button>
          </div>
        </div>
      </div>
    </div>
  `;

  // Clean old instances
  const old = document.getElementById('paymentCheckoutModal');
  if (old) old.remove();

  document.body.insertAdjacentHTML('beforeend', modalHTML);
  const payModal = new bootstrap.Modal(document.getElementById('paymentCheckoutModal'));
  payModal.show();

  // Watch selector checks
  document.querySelectorAll('input[name="paymentOption"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      const upiSec = document.getElementById('upiSection');
      if (e.target.value === 'UPI') {
        upiSec.classList.remove('d-none');
      } else {
        upiSec.classList.add('d-none');
      }
    });
  });

  document.getElementById('submitPaymentSim').addEventListener('click', async () => {
    const selectedOpt = document.querySelector('input[name="paymentOption"]:checked').value;
    try {
      const res = await fetch('/api/bookings/payment-simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, paymentMethod: selectedOpt })
      });
      const data = await res.json();
      
      if (data.success) {
        alert('Payment successful! Your receipt has been generated.');
        payModal.hide();
        
        // Reload dashboard bookings if we are on dashboard page
        if (window.location.pathname.includes('dashboard.html')) {
          loadUserBookings();
        } else {
          // Redirect to user dashboard if they are logged in, otherwise let them stay
          const token = localStorage.getItem('token');
          if (token) {
            window.location.href = '/dashboard.html';
          }
        }
      } else {
        alert('Payment verification failed: ' + data.message);
      }
    } catch (err) {
      alert('Checkout simulation encountered network issues.');
    }
  });
};
