/* ==========================================================================
   OOTY TRAVEL DESIGNER - ADMIN DASHBOARD CODE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('admin.html')) return;

  checkAdminAuth();
  loadAdminStats();
  loadBookings();
  loadUsers();
  loadVehicles();
  loadPackages();
  loadBlogs();
  loadDestinations();
  loadTestimonials();
  loadEnquiries();
  loadActivityLogs();

  // Attach tab triggers to refresh relevant lists
  document.querySelectorAll('button[data-bs-toggle="pill"]').forEach(tab => {
    tab.addEventListener('shown.bs.tab', (e) => {
      const targetId = e.target.getAttribute('data-bs-target');
      if (targetId === '#v-pills-dashboard') loadAdminStats();
      if (targetId === '#v-pills-bookings') loadBookings();
      if (targetId === '#v-pills-users') loadUsers();
      if (targetId === '#v-pills-fleet') loadVehicles();
      if (targetId === '#v-pills-packages') loadPackages();
      if (targetId === '#v-pills-blogs') loadBlogs();
      if (targetId === '#v-pills-destinations') loadDestinations();
      if (targetId === '#v-pills-testimonials') loadTestimonials();
      if (targetId === '#v-pills-enquiries') loadEnquiries();
      if (targetId === '#v-pills-logs') loadActivityLogs();
    });
  });

  // Bind Add Forms
  document.getElementById('addVehicleForm').addEventListener('submit', handleAddVehicle);
  document.getElementById('addPackageForm').addEventListener('submit', handleAddPackage);
  document.getElementById('addBlogForm').addEventListener('submit', handleAddBlog);
  document.getElementById('addDestinationForm').addEventListener('submit', handleAddDestination);
});

// ==========================================
// SECURITY CHECKS
// ==========================================
function checkAdminAuth() {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');

  if (!token || !userStr) {
    alert('Access Denied. Authenticated administrator login required.');
    window.location.href = '/index.html';
    return;
  }

  const user = JSON.parse(userStr);
  if (user.role !== 'admin') {
    alert('Access Denied. Administrator privileges required.');
    window.location.href = '/dashboard.html';
  }
}

function getHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('token')}`
  };
}

// ==========================================
// STATISTICS & COUNTERS
// ==========================================
async function loadAdminStats() {
  try {
    const res = await fetch('/api/admin/stats', { headers: getHeaders() });
    const data = await res.json();

    if (data.success) {
      const stats = data.stats;
      document.getElementById('statTotalUsers').textContent = stats.totalUsers;
      document.getElementById('statTotalBookings').textContent = stats.totalBookings;
      document.getElementById('statPendingBookings').textContent = stats.pendingBookings;
      document.getElementById('statCompletedTrips').textContent = stats.completedTrips;
      document.getElementById('statTotalRevenue').textContent = `₹${stats.totalRevenue}`;
      document.getElementById('statTotalPackages').textContent = stats.totalPackages;
      document.getElementById('statTotalVehicles').textContent = stats.totalVehicles;
    }
  } catch (err) {
    console.error('Failed to load admin stats', err);
  }
}

// ==========================================
// BOOKING MANAGEMENT
// ==========================================
async function loadBookings() {
  const tbody = document.getElementById('adminBookingsTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/admin/bookings', { headers: getHeaders() });
    const data = await res.json();

    if (data.success && data.bookings.length > 0) {
      tbody.innerHTML = data.bookings.map(b => {
        const dateStr = new Date(b.journeyDate).toLocaleDateString();
        
        let statusSelect = `
          <select class="form-select form-select-sm" onchange="updateBookingStatus('${b._id}', this.value)">
            <option value="pending" ${b.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="approved" ${b.status === 'approved' ? 'selected' : ''}>Approved</option>
            <option value="rejected" ${b.status === 'rejected' ? 'selected' : ''}>Rejected</option>
            <option value="completed" ${b.status === 'completed' ? 'selected' : ''}>Completed</option>
          </select>
        `;

        const payBadge = b.paymentStatus === 'paid' 
          ? '<span class="badge bg-success">Paid</span>' 
          : '<span class="badge bg-warning text-dark">Pending</span>';

        const pdfLink = b.invoicePath 
          ? `<a href="${b.invoicePath}" target="_blank" class="btn btn-sm btn-outline-primary"><i class="bi bi-file-earmark-pdf"></i> Receipt</a>`
          : `<span class="text-muted small">None</span>`;

        return `
          <tr>
            <td><strong>#${b.bookingId}</strong></td>
            <td>
              <div class="fw-semibold">${b.fullName}</div>
              <div class="small text-muted">${b.mobileNumber}</div>
            </td>
            <td>
              <div class="small">Route: ${b.pickupLocation} ➡️ ${b.dropLocation}</div>
              <div class="small">Date: ${dateStr}</div>
              <div class="small">Passengers: ${b.passengers} | Car: ${b.vehicleType}</div>
            </td>
            <td>₹${b.estimatedPrice}</td>
            <td>${statusSelect}</td>
            <td>${payBadge}</td>
            <td>${pdfLink}</td>
          </tr>
        `;
      }).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No bookings requested yet.</td></tr>`;
    }
  } catch (err) {
    console.error(err);
  }
}

window.updateBookingStatus = async (id, newStatus) => {
  try {
    const res = await fetch(`/api/admin/bookings/${id}/status`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ status: newStatus })
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      loadBookings();
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Failed to update booking status.');
  }
};

// ==========================================
// USER MANAGEMENT
// ==========================================
async function loadUsers() {
  const tbody = document.getElementById('adminUsersTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/admin/users', { headers: getHeaders() });
    const data = await res.json();

    if (data.success && data.users.length > 0) {
      tbody.innerHTML = data.users.map((u, index) => {
        const verifiedBadge = u.isVerified 
          ? '<span class="badge bg-success">Verified</span>' 
          : '<span class="badge bg-danger">Pending Verify</span>';
        
        const deleteBtn = u.role === 'admin' 
          ? '<span class="text-muted small">Protected</span>' 
          : `<button class="btn btn-sm btn-outline-danger" onclick="deleteUser('${u._id}')"><i class="bi bi-trash"></i> Delete</button>`;

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${u.fullName}</td>
            <td>${u.email}</td>
            <td>${u.mobileNumber}</td>
            <td><span class="badge bg-dark">${u.role.toUpperCase()}</span></td>
            <td>${verifiedBadge}</td>
            <td>${deleteBtn}</td>
          </tr>
        `;
      }).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center">No users registered yet.</td></tr>`;
    }
  } catch (err) {
    console.error(err);
  }
}

window.deleteUser = async (id) => {
  if (!confirm('Are you sure you want to delete this user?')) return;
  try {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      loadUsers();
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Failed to delete user.');
  }
};

// ==========================================
// VEHICLE MANAGEMENT
// ==========================================
async function loadVehicles() {
  const tbody = document.getElementById('adminVehiclesTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/fleet');
    const data = await res.json();

    if (data.success && data.vehicles.length > 0) {
      tbody.innerHTML = data.vehicles.map(v => `
        <tr>
          <td><img src="${v.image}" style="width: 50px; height: 35px; object-fit: cover;" class="rounded"></td>
          <td><strong>${v.name}</strong></td>
          <td>${v.category.toUpperCase()}</td>
          <td>${v.seatingCapacity} Seater</td>
          <td>${v.acType.toUpperCase()}</td>
          <td>₹${v.pricePerKm}/KM</td>
          <td>
            <button class="btn btn-sm btn-outline-danger" onclick="deleteVehicle('${v._id}')"><i class="bi bi-trash"></i> Delete</button>
          </td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No vehicles added to fleet yet.</td></tr>`;
    }
  } catch (err) {
    console.error(err);
  }
}

async function handleAddVehicle(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('vehName').value,
    category: document.getElementById('vehCategory').value,
    seatingCapacity: document.getElementById('vehCapacity').value,
    acType: document.getElementById('vehAcType').value,
    pricePerKm: document.getElementById('vehPrice').value,
    image: document.getElementById('vehImage').value
  };

  try {
    const res = await fetch('/api/admin/vehicles', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      alert(data.message);
      document.getElementById('addVehicleForm').reset();
      bootstrap.Modal.getInstance(document.getElementById('addVehicleModal')).hide();
      loadVehicles();
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Failed to add vehicle.');
  }
}

window.deleteVehicle = async (id) => {
  if (!confirm('Delete this vehicle from fleet?')) return;
  try {
    const res = await fetch(`/api/admin/vehicles/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      loadVehicles();
    }
  } catch (err) {
    alert('Failed to delete vehicle.');
  }
};

// ==========================================
// PACKAGE MANAGEMENT
// ==========================================
async function loadPackages() {
  const tbody = document.getElementById('adminPackagesTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/packages');
    const data = await res.json();

    if (data.success && data.packages.length > 0) {
      tbody.innerHTML = data.packages.map(p => `
        <tr>
          <td><img src="${p.image}" style="width: 50px; height: 35px; object-fit: cover;" class="rounded"></td>
          <td><strong>${p.name}</strong></td>
          <td>${p.duration}</td>
          <td>₹${p.price}</td>
          <td><div class="small text-truncate" style="max-width: 200px;">${p.inclusions.join(', ')}</div></td>
          <td>
            <button class="btn btn-sm btn-outline-danger" onclick="deletePackage('${p._id}')"><i class="bi bi-trash"></i> Delete</button>
          </td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">No tour packages available yet.</td></tr>`;
    }
  } catch (err) {
    console.error(err);
  }
}

async function handleAddPackage(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('pkgName').value,
    duration: document.getElementById('pkgDuration').value,
    price: document.getElementById('pkgPrice').value,
    inclusions: document.getElementById('pkgInclusions').value,
    image: document.getElementById('pkgImage').value,
    description: document.getElementById('pkgDescription').value
  };

  try {
    const res = await fetch('/api/admin/packages', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      alert(data.message);
      document.getElementById('addPackageForm').reset();
      bootstrap.Modal.getInstance(document.getElementById('addPackageModal')).hide();
      loadPackages();
    } else {
      alert(data.message);
    }
  } catch (err) {
    alert('Failed to add package.');
  }
}

window.deletePackage = async (id) => {
  if (!confirm('Delete this package?')) return;
  try {
    const res = await fetch(`/api/admin/packages/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      loadPackages();
    }
  } catch (err) {
    alert('Failed to delete package.');
  }
};

// ==========================================
// BLOG MANAGEMENT
// ==========================================
async function loadBlogs() {
  const tbody = document.getElementById('adminBlogsTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/blogs');
    const data = await res.json();

    if (data.success && data.blogs.length > 0) {
      tbody.innerHTML = data.blogs.map(b => `
        <tr>
          <td><img src="${b.image}" style="width: 50px; height: 35px; object-fit: cover;" class="rounded"></td>
          <td><strong>${b.title}</strong></td>
          <td>${b.category}</td>
          <td>${b.author}</td>
          <td>${new Date(b.createdAt).toLocaleDateString()}</td>
          <td>
            <button class="btn btn-sm btn-outline-danger" onclick="deleteBlog('${b._id}')"><i class="bi bi-trash"></i> Delete</button>
          </td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">No blog posts found.</td></tr>`;
    }
  } catch (err) {
    console.error(err);
  }
}

async function handleAddBlog(e) {
  e.preventDefault();
  const payload = {
    title: document.getElementById('blogTitle').value,
    image: document.getElementById('blogImage').value,
    description: document.getElementById('blogDesc').value,
    category: document.getElementById('blogCategory').value,
    author: document.getElementById('blogAuthor').value
  };

  try {
    const res = await fetch('/api/admin/blogs', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      alert(data.message);
      document.getElementById('addBlogForm').reset();
      bootstrap.Modal.getInstance(document.getElementById('addBlogModal')).hide();
      loadBlogs();
    }
  } catch (err) {
    alert('Failed to save blog post.');
  }
}

window.deleteBlog = async (id) => {
  if (!confirm('Delete this blog post?')) return;
  try {
    const res = await fetch(`/api/admin/blogs/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      loadBlogs();
    }
  } catch (err) {
    alert('Failed to delete blog.');
  }
};

// ==========================================
// DESTINATION MANAGEMENT
// ==========================================
async function loadDestinations() {
  const tbody = document.getElementById('adminDestinationsTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/destinations');
    const data = await res.json();

    if (data.success && data.destinations.length > 0) {
      tbody.innerHTML = data.destinations.map(d => `
        <tr>
          <td><img src="${d.image}" style="width: 50px; height: 35px; object-fit: cover;" class="rounded"></td>
          <td><strong>${d.name}</strong></td>
          <td><div class="small text-truncate" style="max-width: 300px;">${d.description}</div></td>
          <td>
            <button class="btn btn-sm btn-outline-danger" onclick="deleteDestination('${d._id}')"><i class="bi bi-trash"></i> Delete</button>
          </td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No destinations added yet.</td></tr>`;
    }
  } catch (err) {
    console.error(err);
  }
}

async function handleAddDestination(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('destName').value,
    image: document.getElementById('destImage').value,
    description: document.getElementById('destDesc').value
  };

  try {
    const res = await fetch('/api/admin/destinations', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      document.getElementById('addDestinationForm').reset();
      bootstrap.Modal.getInstance(document.getElementById('addDestinationModal')).hide();
      loadDestinations();
    }
  } catch (err) {
    alert('Failed to add destination.');
  }
}

window.deleteDestination = async (id) => {
  if (!confirm('Delete this destination?')) return;
  try {
    const res = await fetch(`/api/admin/destinations/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      loadDestinations();
    }
  } catch (err) {
    alert('Failed to delete destination.');
  }
};

// ==========================================
// TESTIMONIAL APPROVALS
// ==========================================
async function loadTestimonials() {
  const tbody = document.getElementById('adminTestimonialsTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/admin/testimonials', { headers: getHeaders() });
    const data = await res.json();

    if (data.success && data.testimonials.length > 0) {
      tbody.innerHTML = data.testimonials.map(t => {
        const approveBtn = t.isApproved 
          ? '<span class="badge bg-success"><i class="bi bi-check-circle"></i> Approved</span>' 
          : `<button class="btn btn-sm btn-outline-success" onclick="approveTestimonial('${t._id}')"><i class="bi bi-check-lg"></i> Approve</button>`;

        return `
          <tr>
            <td><strong>${t.name}</strong></td>
            <td>${t.rating} / 5</td>
            <td><div class="small" style="max-width: 300px;">${t.review}</div></td>
            <td>${approveBtn}</td>
            <td>
              <button class="btn btn-sm btn-outline-danger" onclick="deleteTestimonial('${t._id}')"><i class="bi bi-trash"></i> Delete</button>
            </td>
          </tr>
        `;
      }).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">No customer reviews written yet.</td></tr>`;
    }
  } catch (err) {
    console.error(err);
  }
}

window.approveTestimonial = async (id) => {
  try {
    const res = await fetch(`/api/admin/testimonials/${id}/approve`, {
      method: 'PUT',
      headers: getHeaders()
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      loadTestimonials();
    }
  } catch (err) {
    alert('Failed to approve review.');
  }
};

window.deleteTestimonial = async (id) => {
  if (!confirm('Delete this review?')) return;
  try {
    const res = await fetch(`/api/admin/testimonials/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      loadTestimonials();
    }
  } catch (err) {
    alert('Failed to delete review.');
  }
};

// ==========================================
// CONTACT ENQUIRIES
// ==========================================
async function loadEnquiries() {
  const tbody = document.getElementById('adminEnquiriesTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/admin/enquiries', { headers: getHeaders() });
    const data = await res.json();

    if (data.success && data.enquiries.length > 0) {
      tbody.innerHTML = data.enquiries.map(e => {
        const replyCell = e.status === 'replied' 
          ? `<span class="text-success small">Replied: <em>"${e.reply}"</em></span>`
          : `<button class="btn btn-sm btn-primary-custom" onclick="triggerReplyModal('${e._id}', '${e.name}', '${e.message}')"><i class="bi bi-reply"></i> Reply</button>`;

        return `
          <tr>
            <td>
              <div class="fw-bold">${e.name}</div>
              <div class="small text-muted">${e.email} | ${e.phone}</div>
            </td>
            <td><div class="small" style="max-width: 300px;">${e.message}</div></td>
            <td>${replyCell}</td>
          </tr>
        `;
      }).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="3" class="text-center text-muted">No contact messages received.</td></tr>`;
    }
  } catch (err) {
    console.error(err);
  }
}

window.triggerReplyModal = (id, name, msg) => {
  const modalHTML = `
    <div class="modal fade" id="replyEnquiryModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content glass-card p-3">
          <div class="modal-header border-0">
            <h5 class="modal-title fw-bold text-primary">Reply to Enquiry</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <p class="small bg-light border p-2 rounded text-dark"><strong>Enquiry from ${name}:</strong> "${msg}"</p>
            <div class="mb-3">
              <label class="form-label fw-semibold">Write Email Reply:</label>
              <textarea class="form-control" id="enquiryReplyText" rows="4" placeholder="Hello ${name}, thank you for contacting us..."></textarea>
            </div>
            <button type="button" class="btn btn-primary-custom w-100" id="submitEnquiryReply">Send Reply</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const old = document.getElementById('replyEnquiryModal');
  if (old) old.remove();

  document.body.insertAdjacentHTML('beforeend', modalHTML);
  const m = new bootstrap.Modal(document.getElementById('replyEnquiryModal'));
  m.show();

  document.getElementById('submitEnquiryReply').addEventListener('click', async () => {
    const text = document.getElementById('enquiryReplyText').value;
    if (!text) return alert('Reply text is empty.');
    
    try {
      const res = await fetch(`/api/admin/enquiries/${id}/reply`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ replyText: text })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        m.hide();
        loadEnquiries();
      }
    } catch (err) {
      alert('Failed to send reply.');
    }
  });
};

// ==========================================
// ACTIVITY LOGS
// ==========================================
async function loadActivityLogs() {
  const tbody = document.getElementById('adminLogsTable');
  if (!tbody) return;

  try {
    const res = await fetch('/api/admin/logs', { headers: getHeaders() });
    const data = await res.json();

    if (data.success && data.logs.length > 0) {
      // Sort newest first
      const sortedLogs = data.logs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      tbody.innerHTML = sortedLogs.map((l, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${new Date(l.createdAt).toLocaleString()}</td>
          <td>${l.adminEmail}</td>
          <td><span class="badge bg-dark">${l.action}</span></td>
          <td>${l.details}</td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">No activity logged yet.</td></tr>`;
    }
  } catch (err) {
    console.error(err);
  }
}
