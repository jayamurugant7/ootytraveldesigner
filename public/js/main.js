/* ==========================================================================
   OOTY TRAVEL DESIGNER - CORE APPLICATION JAVASCRIPT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Preloader Fadeout
  const preloader = document.getElementById('preloader');
  if (preloader) {
    setTimeout(() => {
      preloader.classList.add('fade-out');
    }, 600);
  }

  // 2. Register Service Worker for PWA
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('Service Worker Registered successfully', reg.scope))
      .catch(err => console.warn('Service Worker registration failed', err));
  }

  // 3. Initialize Language Translator
  let currentLang = localStorage.getItem('lang') || 'en';
  loadTranslations(currentLang);

  const langSelector = document.getElementById('langSelector');
  if (langSelector) {
    langSelector.value = currentLang;
    langSelector.addEventListener('change', (e) => {
      currentLang = e.target.value;
      localStorage.setItem('lang', currentLang);
      loadTranslations(currentLang);
    });
  }

  // 4. Load Dynamic Data
  loadDestinations();
  loadServices();
  loadFleet();
  loadPackages();
  loadTestimonials();
  initLiveCabSimulation();

  // 5. Booking Distance & Price Calculator
  initBookingCalculator();

  // 6. Contact Form Handler
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', handleContactSubmit);
  }

  // 7. General Review Form Handler
  const reviewForm = document.getElementById('reviewForm');
  if (reviewForm) {
    reviewForm.addEventListener('submit', handleReviewSubmit);
  }

  // 8. Auth State Banner Check
  updateAuthNavBar();
});

// ==========================================
// TRANSLATION ENGINE
// ==========================================
async function loadTranslations(lang) {
  try {
    const res = await fetch(`/locales/${lang}.json`);
    const dict = await res.json();
    
    document.querySelectorAll('[data-translate]').forEach(el => {
      const key = el.getAttribute('data-translate');
      if (dict[key]) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
          el.placeholder = dict[key];
        } else {
          el.textContent = dict[key];
        }
      }
    });
  } catch (error) {
    console.error('Failed to load translations for ' + lang, error);
  }
}

// ==========================================
// AUTH UTILS FOR NAV BAR
// ==========================================
function updateAuthNavBar() {
  const authNav = document.getElementById('authNavLinks');
  if (!authNav) return;

  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');

  if (token && userString) {
    const user = JSON.parse(userString);
    let navHTML = '';
    
    if (user.role === 'admin') {
      navHTML += `<li class="nav-item"><a class="nav-link fw-semibold text-primary" href="/admin.html"><i class="bi bi-shield-lock-fill"></i> Admin Panel</a></li>`;
    }
    
    navHTML += `
      <li class="nav-item"><a class="nav-link fw-semibold text-success" href="/dashboard.html"><i class="bi bi-person-fill"></i> ${user.fullName.split(' ')[0]}</a></li>
      <li class="nav-item"><a class="nav-link fw-semibold text-danger" href="#" id="logoutBtn"><i class="bi bi-box-arrow-right"></i> Logout</a></li>
    `;
    
    authNav.innerHTML = navHTML;
    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.reload();
    });
  } else {
    authNav.innerHTML = `
      <li class="nav-item">
        <a class="nav-link fw-semibold btn btn-outline-primary px-3 py-1 rounded-pill ms-2 mt-1 mt-lg-0" href="#" data-bs-toggle="modal" data-bs-target="#authModal" data-translate="nav_login">Login / Register</a>
      </li>
    `;
  }
}

// ==========================================
// FETCHING DATA FOR SECTIONS
// ==========================================
async function loadDestinations() {
  const grid = document.getElementById('destinationsGrid');
  if (!grid) return;

  try {
    const res = await fetch('/api/destinations');
    const data = await res.json();

    if (data.success && data.destinations.length > 0) {
      grid.innerHTML = data.destinations.map(d => `
        <div class="col-md-6 col-lg-3 mb-4" data-aos="fade-up">
          <div class="card border-0 h-100 fleet-card">
            <div class="vehicle-img-wrapper">
              <img src="${d.image}" alt="${d.name}">
            </div>
            <div class="card-body">
              <h5 class="card-title">${d.name}</h5>
              <p class="card-text text-muted small">${d.description}</p>
              <a href="#bookingSection" class="btn btn-sm btn-outline-primary" onclick="setBookingRoute('', '${d.name}')">View Details & Book</a>
            </div>
          </div>
        </div>
      `).join('');
    }
  } catch (err) {
    console.error('Failed to load destinations', err);
  }
}

function loadServices() {
  const container = document.getElementById('servicesContainer');
  if (!container) return;

  const services = [
    { title: 'One Way Taxi', icon: 'bi-arrow-right-circle', desc: 'Comfortable point-to-point drop taxi services between major cities.' },
    { title: 'Round Trip Taxi', icon: 'bi-arrow-left-right', desc: 'Reliable multi-day roundtrip cab packages with experienced drivers.' },
    { title: 'Local Sightseeing', icon: 'bi-camera-fill', desc: 'Enjoy scenic viewpoints, lakes, and gardens in Ooty, Coonoor, and Mysore.' },
    { title: 'Ooty Tour Packages', icon: 'bi-tree-fill', desc: 'Curated 2-3 Days premium packages including hotels and travel.' },
    { title: 'Kerala Tour Packages', icon: 'bi-water', desc: 'Experience scenic tea estates of Munnar and houseboats of Alleppey.' },
    { title: 'Karnataka Tour Packages', icon: 'bi-bank', desc: 'Heritage and nature tours across Mysore, Coorg, and Bangalore.' },
    { title: 'Tempo Traveller', icon: 'bi-people-fill', desc: 'Spacious multi-seater vehicles perfect for family and group outings.' },
    { title: 'Luxury Car Rental', icon: 'bi-gem', desc: 'Premium luxury vehicles like Mercedes and BMW for corporate trips.' }
  ];

  container.innerHTML = services.map(s => `
    <div class="col-md-6 col-lg-3 mb-4" data-aos="fade-up">
      <div class="card border-0 h-100 glass-card text-center p-4">
        <div class="fs-1 text-primary mb-3"><i class="bi ${s.icon}"></i></div>
        <h5 class="fw-semibold">${s.title}</h5>
        <p class="text-muted small">${s.desc}</p>
        <div class="mt-auto">
          <button class="btn btn-sm btn-link text-primary p-0 fw-semibold" onclick="openServiceModal('${s.title}', '${s.desc}')">Read More <i class="bi bi-chevron-right"></i></button>
        </div>
      </div>
    </div>
  `).join('');
}

function openServiceModal(title, desc) {
  const modalHTML = `
    <div class="modal fade" id="dynamicServiceModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content glass-card p-3">
          <div class="modal-header border-0">
            <h5 class="modal-title fw-bold text-primary">${title}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <p>${desc}</p>
            <p>Our packages are fully customized to suit your budget and preferences. Includes modern clean cars, courteous English/Tamil/Malayalam/Kannada speaking driver guides, and transparent pricing with no hidden charges.</p>
          </div>
          <div class="modal-footer border-0">
            <button type="button" class="btn btn-primary rounded-pill btn-primary-custom" data-bs-dismiss="modal" onclick="document.getElementById('bookingSection').scrollIntoView({behavior: 'smooth'})">Book Service Now</button>
          </div>
        </div>
      </div>
    </div>
  `;
  // Clean old instance
  const old = document.getElementById('dynamicServiceModal');
  if (old) old.remove();
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
  const m = new bootstrap.Modal(document.getElementById('dynamicServiceModal'));
  m.show();
}

async function loadFleet() {
  const container = document.getElementById('fleetSlider');
  if (!container) return;

  try {
    const res = await fetch('/api/fleet');
    const data = await res.json();

    if (data.success && data.vehicles.length > 0) {
      // Setup options for select tag inside the booking form
      const selectForm = document.getElementById('bookingVehicleType');
      if (selectForm) {
        selectForm.innerHTML = '<option value="" disabled selected data-translate="form_vehicle">Select Vehicle Type</option>' + 
          data.vehicles.map(v => `<option value="${v.name}">${v.name} (${v.category.toUpperCase()}) - ₹${v.pricePerKm}/KM</option>`).join('');
      }

      container.innerHTML = data.vehicles.map(v => `
        <div class="col-md-6 col-lg-4 mb-4" data-aos="fade-up">
          <div class="card border-0 h-100 fleet-card">
            <div class="vehicle-img-wrapper">
              <img src="${v.image}" alt="${v.name}">
              <span class="category-badge">${v.category}</span>
            </div>
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h5 class="card-title mb-0 fw-bold">${v.name}</h5>
                <span class="price-tag">₹${v.pricePerKm}/KM</span>
              </div>
              <div class="d-flex gap-3 text-muted small mb-3">
                <span><i class="bi bi-people-fill text-primary"></i> ${v.seatingCapacity} Seater</span>
                <span><i class="bi bi-snow text-primary"></i> ${v.acType.toUpperCase()}</span>
                <span><i class="bi bi-check-circle-fill text-success"></i> Premium Clean</span>
              </div>
              <button class="btn btn-primary-custom w-100" onclick="setBookingVehicle('${v.name}')">Book Now</button>
            </div>
          </div>
        </div>
      `).join('');
    }
  } catch (err) {
    console.error('Failed to load fleet', err);
  }
}

async function loadPackages() {
  const container = document.getElementById('packagesContainer');
  if (!container) return;

  try {
    const res = await fetch('/api/packages');
    const data = await res.json();

    if (data.success && data.packages.length > 0) {
      container.innerHTML = data.packages.map(p => `
        <div class="col-md-6 col-lg-4 mb-4" data-aos="fade-up">
          <div class="card border-0 h-100 fleet-card">
            <div class="vehicle-img-wrapper">
              <img src="${p.image}" alt="${p.name}">
              <span class="category-badge bg-success">${p.duration}</span>
            </div>
            <div class="card-body d-flex flex-column">
              <h5 class="fw-bold mb-1">${p.name}</h5>
              <div class="price-tag mb-2">Starting at ₹${p.price}</div>
              <p class="text-muted small">${p.description}</p>
              
              <div class="mb-3">
                <h6 class="fw-semibold small mb-2 text-primary">Includes:</h6>
                <div class="d-flex flex-wrap gap-1">
                  ${p.inclusions.map(inc => `<span class="badge bg-light text-dark border small">${inc}</span>`).join('')}
                </div>
              </div>
              
              <button class="btn btn-outline-primary mt-auto w-100 rounded-pill" onclick="enquirePackage('${p.name}')">Enquire Now</button>
            </div>
          </div>
        </div>
      `).join('');
    }
  } catch (err) {
    console.error('Failed to load packages', err);
  }
}

function enquirePackage(pkgName) {
  // Autofills special notes in booking, and scroll to booking
  const specialField = document.getElementById('bookingSpecial');
  if (specialField) {
    specialField.value = `Enquiring for Tour Package: ${pkgName}. Please send customized itinerary details.`;
  }
  document.getElementById('bookingSection').scrollIntoView({ behavior: 'smooth' });
}

async function loadTestimonials() {
  const container = document.getElementById('testimonialsSlider');
  if (!container) return;

  try {
    const res = await fetch('/api/testimonials');
    const data = await res.json();

    if (data.success && data.testimonials.length > 0) {
      container.innerHTML = data.testimonials.map((t, idx) => `
        <div class="carousel-item ${idx === 0 ? 'active' : ''}">
          <div class="text-center px-4 max-w-600 mx-auto">
            <img src="${t.image || 'https://randomuser.me/api/portraits/lego/1.jpg'}" alt="${t.name}" class="rounded-circle mb-3 border border-3 border-primary" style="width: 80px; height: 80px; object-fit: cover;">
            <h5 class="fw-bold mb-1">${t.name}</h5>
            <div class="text-warning mb-3">
              ${Array.from({ length: t.rating }).map(() => '<i class="bi bi-star-fill"></i>').join('')}
              ${Array.from({ length: 5 - t.rating }).map(() => '<i class="bi bi-star"></i>').join('')}
            </div>
            <p class="fst-italic text-muted px-lg-5">"${t.review}"</p>
          </div>
        </div>
      `).join('');
    }
  } catch (err) {
    console.error('Failed to load testimonials', err);
  }
}

// Helper functions for autofills
window.setBookingRoute = (from, to) => {
  const pickup = document.getElementById('bookingPickup');
  const drop = document.getElementById('bookingDrop');
  if (pickup && from) pickup.value = from;
  if (drop && to) drop.value = to;
  document.getElementById('bookingSection').scrollIntoView({ behavior: 'smooth' });
  triggerCalculation();
};

window.setBookingVehicle = (vName) => {
  const select = document.getElementById('bookingVehicleType');
  if (select) {
    select.value = vName;
  }
  document.getElementById('bookingSection').scrollIntoView({ behavior: 'smooth' });
  triggerCalculation();
};

// ==========================================
// ROUTE & PRICE CALCULATOR
// ==========================================
function initBookingCalculator() {
  const pickup = document.getElementById('bookingPickup');
  const drop = document.getElementById('bookingDrop');
  const vehicle = document.getElementById('bookingVehicleType');
  const calcCard = document.getElementById('calculatorResultCard');

  if (!pickup || !drop || !vehicle || !calcCard) return;

  [pickup, drop, vehicle].forEach(input => {
    input.addEventListener('change', triggerCalculation);
  });

  // Calculate distance on typing departure or arrivals
  pickup.addEventListener('blur', triggerCalculation);
  drop.addEventListener('blur', triggerCalculation);
}

async function triggerCalculation() {
  const pickup = document.getElementById('bookingPickup').value;
  const drop = document.getElementById('bookingDrop').value;
  const vehicleType = document.getElementById('bookingVehicleType').value;
  const resultCard = document.getElementById('calculatorResultCard');
  
  if (!pickup || !drop || !vehicleType) {
    resultCard.classList.add('d-none');
    return;
  }

  try {
    const res = await fetch('/api/bookings/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pickup, drop, vehicleType })
    });
    const data = await res.json();
    
    if (data.success) {
      resultCard.classList.remove('d-none');
      document.getElementById('calcDistance').textContent = `${data.distance} KM`;
      document.getElementById('calcRate').textContent = `₹${data.pricePerKm}/KM`;
      document.getElementById('calcTotal').textContent = `₹${data.estimatedPrice}`;
      
      // Update form hidden fields if any or store in global
      window.currentRouteData = data;
    }
  } catch (err) {
    console.error('Error calculating fare', err);
  }
}

// ==========================================
// CONTACT SUBMISSIONS
// ==========================================
async function handleContactSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('contactName').value;
  const phone = document.getElementById('contactPhone').value;
  const email = document.getElementById('contactEmail').value;
  const message = document.getElementById('contactMessage').value;

  try {
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, email, message })
    });
    const data = await res.json();

    if (data.success) {
      alert('Thank you! Your query has been submitted successfully.');
      document.getElementById('contactForm').reset();
    } else {
      alert('Error: ' + data.message);
    }
  } catch (err) {
    alert('Something went wrong. Please check connection and try again.');
  }
}

async function handleReviewSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('reviewName').value;
  const rating = document.getElementById('reviewRating').value;
  const review = document.getElementById('reviewText').value;

  try {
    const res = await fetch('/api/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, rating, review })
    });
    const data = await res.json();

    if (data.success) {
      alert('Thank you! Your testimonial is submitted and waiting for admin review.');
      document.getElementById('reviewForm').reset();
      const m = bootstrap.Modal.getInstance(document.getElementById('reviewModal'));
      if (m) m.hide();
    } else {
      alert('Error: ' + data.message);
    }
  } catch (err) {
    alert('Failed to submit review.');
  }
}

// ==========================================
// LIVE CAB SIMULATOR MAP
// ==========================================
function initLiveCabSimulation() {
  const container = document.getElementById('liveCabMap');
  if (!container) return;

  // Let's render a custom styled SVG representing the service area
  // with paths and blinking cab icons moving along the routes
  container.innerHTML = `
    <svg viewBox="0 0 400 250" class="w-100 h-100" style="background:#15151b; border-radius:12px;">
      <!-- Routes Paths -->
      <path d="M 50 150 L 120 70 L 250 100 L 350 150 Z" stroke="#333" stroke-width="2" fill="none" stroke-dasharray="5,5"/>
      <path d="M 120 70 L 220 200 L 350 150" stroke="#333" stroke-width="2" fill="none"/>
      
      <!-- Nodes / Places -->
      <circle cx="50" cy="150" r="5" fill="#0D6EFD"/>
      <text x="40" y="140" fill="#fff" font-size="8" font-family="Outfit">Ooty</text>
      
      <circle cx="120" cy="70" r="5" fill="#198754"/>
      <text x="115" y="60" fill="#fff" font-size="8" font-family="Outfit">Mysore</text>
      
      <circle cx="250" cy="100" r="5" fill="#FFC107"/>
      <text x="245" y="90" fill="#fff" font-size="8" font-family="Outfit">Bangalore</text>
      
      <circle cx="350" cy="150" r="5" fill="#0D6EFD"/>
      <text x="340" y="140" fill="#fff" font-size="8" font-family="Outfit">Chennai</text>
      
      <circle cx="220" cy="200" r="5" fill="#dc3545"/>
      <text x="210" y="215" fill="#fff" font-size="8" font-family="Outfit">Munnar</text>

      <!-- Simulated Cars -->
      <g id="simCab1">
        <circle cx="50" cy="150" r="7" fill="#FFC107"/>
        <text x="50" y="153" fill="#000" font-size="8" font-weight="bold" text-anchor="middle">🚕</text>
      </g>

      <g id="simCab2">
        <circle cx="250" cy="100" r="7" fill="#198754"/>
        <text x="250" y="103" fill="#000" font-size="8" font-weight="bold" text-anchor="middle">🚕</text>
      </g>
    </svg>
    <div class="mt-3 text-center small text-light">
      <span class="badge bg-success me-2">● Live</span>
      <span id="liveStats">Simulating 14 active trips across TN, Kerala & Karnataka</span>
    </div>
  `;

  // Animating the icons on the SVG using basic offsets
  const cab1 = document.getElementById('simCab1');
  const cab2 = document.getElementById('simCab2');
  
  let t = 0;
  setInterval(() => {
    t += 0.005;
    
    // Cab 1 moves between Ooty (50,150) and Mysore (120,70)
    const ratio1 = (Math.sin(t * 2 * Math.PI) + 1) / 2;
    const x1 = 50 + (120 - 50) * ratio1;
    const y1 = 150 + (70 - 150) * ratio1;
    if (cab1) cab1.setAttribute('transform', `translate(${x1 - 50}, ${y1 - 150})`);
    
    // Cab 2 moves between Bangalore (250,100) and Munnar (220,200)
    const ratio2 = (Math.cos(t * 1.5 * Math.PI) + 1) / 2;
    const x2 = 250 + (220 - 250) * ratio2;
    const y2 = 100 + (200 - 100) * ratio2;
    if (cab2) cab2.setAttribute('transform', `translate(${x2 - 250}, ${y2 - 100})`);
    
  }, 50);
}
