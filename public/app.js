/* =====================================================
   EduCursos — app.js  (Frontend SPA)
   ===================================================== */

const API = '/api';
let currentUser = null;
let allCourses = [];
let allCategories = [];

// ─────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  restoreSession();
  await loadCategories();
  await loadCourses();
  setupNavToggle();
  setupDropdown();
  setupPasswordStrength();

  // Si la URL tiene hash de pagina
  const hash = location.hash.replace('#', '') || 'home';
  showPage(hash, false);
});

// ─────────────────────────────────────────────────────
// SESIÓN / AUTH
// ─────────────────────────────────────────────────────
function restoreSession() {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  if (token && user) {
    currentUser = JSON.parse(user);
    updateNavForUser();
  }
}

function updateNavForUser() {
  const navAuth = document.getElementById('navAuth');
  const navUser = document.getElementById('navUser');
  const navUserName = document.getElementById('navUserName');
  const adminLink = document.getElementById('adminLink');

  if (currentUser) {
    navAuth.classList.add('hidden');
    navUser.classList.remove('hidden');
    navUserName.innerHTML = `<i class="fa-solid fa-user-circle"></i> ${currentUser.name}`;
    if (currentUser.role === 'admin') adminLink.classList.remove('hidden');
    else adminLink.classList.add('hidden');
  } else {
    navAuth.classList.remove('hidden');
    navUser.classList.add('hidden');
  }
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  currentUser = null;
  updateNavForUser();
  showPage('home');
  showToast('Sesión cerrada correctamente.', 'info');
}

function getToken() { return localStorage.getItem('token'); }

// ─────────────────────────────────────────────────────
// PAGES
// ─────────────────────────────────────────────────────
function showPage(name, pushState = true) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  const page = document.getElementById(`page-${name}`);
  if (!page) return showPage('home');

  page.classList.add('active');
  const link = document.querySelector(`[data-page="${name}"]`);
  if (link) link.classList.add('active');
  if (pushState) history.pushState({}, '', `#${name}`);

  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Acciones específicas por página
  if (name === 'courses') renderCourseGrid(allCourses, 'allCoursesGrid');
  if (name === 'dashboard') {
    if (!currentUser) { showModal('loginModal'); return; }
    loadDashboard();
  }
  if (name === 'admin') {
    if (!currentUser || currentUser.role !== 'admin') { showToast('Solo administradores.', 'error'); showPage('home'); return; }
    loadAdminTable();
  }
  if (name === 'about') {
    loadAboutWeather();
    loadApiDemo();
  }

  // Cerrar menú móvil
  document.getElementById('navLinks').classList.remove('open');
}

// ─────────────────────────────────────────────────────
// CURSOS
// ─────────────────────────────────────────────────────
async function loadCourses() {
  try {
    const res = await fetch(`${API}/courses`);
    const data = await res.json();
    allCourses = data.courses || [];
    renderFeatured();
    renderHeroCourse();
    document.getElementById('statCourses').textContent = allCourses.length;
  } catch (e) { console.error('Error cargando cursos:', e); }
}

function renderHeroCourse() {
  const card = document.getElementById('heroCourseCard');
  if (!card) return;

  if (!allCourses.length) {
    card.innerHTML = `
      <div class="course-highlight-icon"><i class="fa-solid fa-graduation-cap"></i></div>
      <span class="course-highlight-label">Catálogo disponible</span>
      <h3>Descubre tu próximo curso</h3>
      <button class="btn btn-primary btn-sm" onclick="showPage('courses')">
        Ver cursos <i class="fa-solid fa-arrow-right"></i>
      </button>`;
    return;
  }

  const course = allCourses[0];
  const levelClass = { 'Básico': 'badge-basic', 'Intermedio': 'badge-mid', 'Avanzado': 'badge-adv' };
  card.innerHTML = `
    <div class="course-highlight-icon"><i class="fa-solid fa-play"></i></div>
    <span class="course-highlight-label">Curso recomendado</span>
    <h3>${course.title}</h3>
    <p><i class="fa-solid fa-user"></i> ${course.instructor}</p>
    <div class="course-highlight-meta">
      <span class="badge ${levelClass[course.level] || ''}">${course.level}</span>
      <span><i class="fa-regular fa-clock"></i> ${course.duration}</span>
    </div>
    <button class="btn btn-primary btn-sm" onclick="showCourseDetail(${course.id})">
      Ver curso <i class="fa-solid fa-arrow-right"></i>
    </button>`;
}

async function loadCategories() {
  try {
    const res = await fetch(`${API}/courses/categories`);
    const data = await res.json();
    allCategories = data.categories || [];
    renderCategories();
    populateCategorySelects();
  } catch (e) { console.error('Error cargando categorías:', e); }
}

function renderFeatured() {
  const grid = document.getElementById('featuredCoursesGrid');
  grid.innerHTML = '';
  allCourses.slice(0, 4).forEach(c => grid.appendChild(createCourseCard(c)));
}

function renderCourseGrid(courses, gridId) {
  const grid = document.getElementById(gridId);
  grid.innerHTML = '';
  if (!courses.length) {
    grid.innerHTML = `<div class="empty-state"><i class="fa-solid fa-search"></i><p>No se encontraron cursos con esos filtros.</p></div>`;
    return;
  }
  courses.forEach(c => grid.appendChild(createCourseCard(c)));
  const count = document.getElementById('resultsCount');
  if (count) count.textContent = `${courses.length} curso${courses.length !== 1 ? 's' : ''} encontrado${courses.length !== 1 ? 's' : ''}`;
}

function createCourseCard(course) {
  const div = document.createElement('div');
  div.className = 'course-card';
  div.onclick = () => showCourseDetail(course.id);

  const levelBadge = { 'Básico': 'badge-basic', 'Intermedio': 'badge-mid', 'Avanzado': 'badge-adv' };
  const priceStr = course.price > 0 ? `$${course.price} MXN` : 'Gratis';
  const priceClass = course.price > 0 ? '' : 'free';

  div.innerHTML = `
    <img class="course-img" src="${course.image_url || 'https://via.placeholder.com/300x160?text=Curso'}" alt="${course.title}" onerror="this.src='https://via.placeholder.com/300x160?text=Curso'"/>
    <div class="course-body">
      <div class="course-meta">
        <span class="badge ${levelBadge[course.level] || ''}">${course.level}</span>
        <span style="color:var(--text-muted);font-size:.8rem">${course.category_name || ''}</span>
      </div>
      <div class="course-title">${course.title}</div>
      <div class="course-instructor"><i class="fa-solid fa-user" style="color:var(--primary)"></i> ${course.instructor}</div>
      <div class="course-footer">
        <span class="course-price ${priceClass}">${priceStr}</span>
        <span class="course-duration"><i class="fa-regular fa-clock"></i> ${course.duration}</span>
      </div>
    </div>`;
  return div;
}

async function showCourseDetail(id) {
  try {
    const res = await fetch(`${API}/courses/${id}`);
    const { course } = await res.json();
    const modal = document.getElementById('courseDetailModal');
    const content = document.getElementById('courseDetailContent');
    const priceStr = course.price > 0 ? `$${course.price} MXN` : 'Gratis';

    content.innerHTML = `
      <button class="modal-close" onclick="closeModal('courseDetailModal')"><i class="fa-solid fa-xmark"></i></button>
      <div class="course-detail">
        <img class="course-detail-img" src="${course.image_url || ''}" alt="${course.title}" onerror="this.style.display='none'"/>
        <h2 style="margin-bottom:.8rem">${course.title}</h2>
        <div class="detail-meta">
          <span><i class="fa-solid fa-user"></i> ${course.instructor}</span>
          <span><i class="fa-regular fa-clock"></i> ${course.duration}</span>
          <span><i class="fa-solid fa-signal"></i> ${course.level}</span>
          <span><i class="fa-solid fa-tag"></i> ${course.category_name}</span>
        </div>
        <p style="color:var(--text-muted);line-height:1.7;margin-bottom:1.5rem">${course.description}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem">
          <span class="course-price ${course.price === 0 ? 'free' : ''}" style="font-size:1.5rem">${priceStr}</span>
          <button class="btn btn-primary" onclick="enrollCourse(${course.id})">
            <i class="fa-solid fa-graduation-cap"></i> Inscribirme ahora
          </button>
        </div>
      </div>`;
    showModal('courseDetailModal');
  } catch (e) { showToast('Error al cargar el curso.', 'error'); }
}

async function enrollCourse(courseId) {
  if (!currentUser) { closeModal('courseDetailModal'); showModal('loginModal'); return; }
  const token = getToken();
  try {
    const res = await fetch(`${API}/courses/${courseId}/enroll`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) {
      showToast(data.message, 'success');
      closeModal('courseDetailModal');
    } else {
      showToast(data.error, 'error');
    }
  } catch (e) { showToast('Error de conexión.', 'error'); }
}

// ─────────────────────────────────────────────────────
// FILTROS
// ─────────────────────────────────────────────────────
function filterCourses() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const category = document.getElementById('filterCategory').value;
  const level = document.getElementById('filterLevel').value;

  const filtered = allCourses.filter(c => {
    const matchSearch = !search || c.title.toLowerCase().includes(search) || c.instructor.toLowerCase().includes(search) || c.description.toLowerCase().includes(search);
    const matchCat = !category || c.category_name === category;
    const matchLevel = !level || c.level === level;
    return matchSearch && matchCat && matchLevel;
  });
  renderCourseGrid(filtered, 'allCoursesGrid');
}

function clearFilters() {
  document.getElementById('searchInput').value = '';
  document.getElementById('filterCategory').value = '';
  document.getElementById('filterLevel').value = '';
  filterCourses();
}

function renderCategories() {
  const grid = document.getElementById('categoriesGrid');
  const icons = { 'Programación': 'fa-code', 'Diseño': 'fa-palette', 'Marketing': 'fa-chart-line', 'Bases de Datos': 'fa-database', 'DevOps': 'fa-server' };
  grid.innerHTML = '';
  allCategories.forEach(cat => {
    const chip = document.createElement('div');
    chip.className = 'category-chip';
    chip.innerHTML = `<i class="fa-solid ${icons[cat.name] || 'fa-folder'}"></i> ${cat.name}`;
    chip.onclick = () => { showPage('courses'); document.getElementById('filterCategory').value = cat.name; filterCourses(); };
    grid.appendChild(chip);
  });
}

function populateCategorySelects() {
  const selFilter = document.getElementById('filterCategory');
  const selAdmin = document.getElementById('courseCategoryId');
  allCategories.forEach(cat => {
    selFilter.innerHTML += `<option value="${cat.name}">${cat.name}</option>`;
    selAdmin.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
  });
}

// ─────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────
async function loadDashboard() {
  document.getElementById('dashboardWelcome').textContent = `Bienvenido, ${currentUser.name}`;
  const token = getToken();
  try {
    const res = await fetch(`${API}/courses/my/enrollments`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    const courses = data.courses || [];
    document.getElementById('enrolledCount').textContent = courses.length;
    const grid = document.getElementById('myCoursesGrid');
    grid.innerHTML = '';
    if (!courses.length) {
      grid.innerHTML = `<div class="empty-state"><i class="fa-solid fa-inbox"></i><p>No estás inscrito en ningún curso aún.<br/><a href="#" onclick="showPage('courses')">Explorar cursos</a></p></div>`;
    } else {
      courses.forEach(c => grid.appendChild(createCourseCard(c)));
    }
  } catch (e) { showToast('Error cargando tus cursos.', 'error'); }
}

// ─────────────────────────────────────────────────────
// ADMIN
// ─────────────────────────────────────────────────────
async function loadAdminTable() {
  const res = await fetch(`${API}/courses`);
  const data = await res.json();
  const tbody = document.getElementById('adminTableBody');
  tbody.innerHTML = '';
  data.courses.forEach(c => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${c.id}</td>
      <td>${c.title}</td>
      <td>${c.instructor}</td>
      <td><span class="badge ${c.level === 'Básico' ? 'badge-basic' : c.level === 'Intermedio' ? 'badge-mid' : 'badge-adv'}">${c.level}</span></td>
      <td>${c.category_name}</td>
      <td>${c.price > 0 ? '$' + c.price : 'Gratis'}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-outline btn-sm" onclick='openEditCourse(${JSON.stringify(c)})'><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-danger btn-sm" onclick="deleteCourse(${c.id})"><i class="fa-solid fa-trash"></i></button>
        </div>
      </td>`;
    tbody.appendChild(tr);
  });
}

function openEditCourse(course) {
  document.getElementById('courseModalTitle').textContent = 'Editar Curso';
  document.getElementById('courseId').value = course.id;
  document.getElementById('courseTitle').value = course.title;
  document.getElementById('courseInstructor').value = course.instructor;
  document.getElementById('courseDescription').value = course.description;
  document.getElementById('courseDuration').value = course.duration;
  document.getElementById('courseLevel').value = course.level;
  document.getElementById('courseCategoryId').value = course.category_id;
  document.getElementById('coursePrice').value = course.price;
  document.getElementById('courseImageUrl').value = course.image_url || '';
  showModal('courseModal');
}

async function handleSaveCourse(e) {
  e.preventDefault();
  const id = document.getElementById('courseId').value;
  const token = getToken();
  const body = {
    title: document.getElementById('courseTitle').value,
    instructor: document.getElementById('courseInstructor').value,
    description: document.getElementById('courseDescription').value,
    duration: document.getElementById('courseDuration').value,
    level: document.getElementById('courseLevel').value,
    category_id: document.getElementById('courseCategoryId').value,
    price: parseFloat(document.getElementById('coursePrice').value) || 0,
    image_url: document.getElementById('courseImageUrl').value,
  };

  const btn = document.getElementById('saveCourseBtn');
  btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';

  try {
    const url = id ? `${API}/courses/${id}` : `${API}/courses`;
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(data.message, 'success');
      closeModal('courseModal');
      document.getElementById('courseForm').reset();
      document.getElementById('courseId').value = '';
      document.getElementById('courseModalTitle').textContent = 'Nuevo Curso';
      await loadCourses();
      loadAdminTable();
    } else {
      showToast(data.error, 'error');
    }
  } catch (err) { showToast('Error de conexión.', 'error'); }
  finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar Curso'; }
}

async function deleteCourse(id) {
  if (!confirm('¿Seguro que deseas eliminar este curso?')) return;
  const token = getToken();
  try {
    const res = await fetch(`${API}/courses/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) { showToast(data.message, 'success'); loadAdminTable(); loadCourses(); }
    else showToast(data.error, 'error');
  } catch (e) { showToast('Error de conexión.', 'error'); }
}

// ─────────────────────────────────────────────────────
// AUTH HANDLERS
// ─────────────────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const btn = document.getElementById('loginBtn');

  btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Entrando...';
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      currentUser = data.user;
      updateNavForUser();
      closeModal('loginModal');
      showToast(data.message, 'success');
      document.getElementById('loginForm').reset();
    } else {
      showToast(data.error, 'error');
    }
  } catch (err) { showToast('Error de conexión con el servidor.', 'error'); }
  finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Entrar'; }
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;
  const btn = document.getElementById('registerBtn');

  btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Registrando...';
  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      currentUser = data.user;
      updateNavForUser();
      closeModal('registerModal');
      showToast(`¡Cuenta creada! Bienvenido, ${data.user.name}`, 'success');
      document.getElementById('registerForm').reset();
    } else {
      showToast(data.error, 'error');
    }
  } catch (err) { showToast('Error de conexión con el servidor.', 'error'); }
  finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-user-plus"></i> Registrarme'; }
}

// ─────────────────────────────────────────────────────
// WEATHER (API de terceros)
// ─────────────────────────────────────────────────────
async function loadWeatherWidget() {
  try {
    const res = await fetch(`${API}/weather`);
    const w = await res.json();
    renderWeatherCard(w, 'weatherCard');
  } catch (e) {
    document.getElementById('weatherCard').innerHTML = '<div class="weather-loading">Clima no disponible</div>';
  }
}

async function loadAboutWeather() {
  try {
    const res = await fetch(`${API}/weather`);
    const w = await res.json();
    renderWeatherDetail(w, 'aboutWeatherCard');
  } catch (e) { }
}

function renderWeatherCard(w, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const iconUrl = w.demo ? '☀️' : `<img class="weather-icon" src="https://openweathermap.org/img/wn/${w.icon}@2x.png" alt="${w.description}"/>`;
  el.innerHTML = `
    <div class="city"><i class="fa-solid fa-location-dot"></i> ${w.city}, ${w.country || ''}</div>
    ${w.icon ? `<img class="weather-icon" src="https://openweathermap.org/img/wn/${w.icon}@2x.png" alt="${w.description}" style="display:block;margin:auto"/>` : '<div style="font-size:2.5rem;text-align:center">☀️</div>'}
    <div class="temp">${w.temp}°C</div>
    <div class="desc">${w.description}</div>
    <div class="details">
      <span><i class="fa-solid fa-droplet"></i> ${w.humidity}%</span>
      <span><i class="fa-solid fa-wind"></i> ${w.wind_speed} m/s</span>
    </div>
    ${w.demo ? '<small style="color:var(--accent);display:block;margin-top:.5rem;font-size:.75rem">⚠️ Modo demo — configura tu API Key</small>' : ''}`;
}

function renderWeatherDetail(w, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `
    <div>
      ${w.icon ? `<img src="https://openweathermap.org/img/wn/${w.icon}@2x.png" width="80"/>` : '<div style="font-size:3rem">☀️</div>'}
      <div class="temp-big">${w.temp}°C</div>
    </div>
    <div class="info-col">
      <div class="info-row"><i class="fa-solid fa-location-dot"></i> ${w.city}, ${w.country || 'MX'}</div>
      <div class="info-row"><i class="fa-solid fa-cloud"></i> ${w.description}</div>
      <div class="info-row"><i class="fa-solid fa-temperature-half"></i> Sensación: ${w.feels_like}°C</div>
      <div class="info-row"><i class="fa-solid fa-droplet"></i> Humedad: ${w.humidity}%</div>
      <div class="info-row"><i class="fa-solid fa-wind"></i> Viento: ${w.wind_speed} m/s</div>
      ${w.demo ? '<div style="color:var(--accent);font-size:.8rem">⚠️ Modo demo — configura OPENWEATHER_API_KEY en .env</div>' : '<div style="color:var(--success);font-size:.8rem">✅ Datos en tiempo real de OpenWeatherMap</div>'}
    </div>`;
}

async function loadApiDemo() {
  try {
    const res = await fetch(`${API}/courses?limit=2`);
    const data = await res.json();
    document.getElementById('apiResponseDemo').textContent = JSON.stringify(data, null, 2);
  } catch (e) {
    document.getElementById('apiResponseDemo').textContent = 'Error al cargar la API.';
  }
}

// ─────────────────────────────────────────────────────
// UI HELPERS
// ─────────────────────────────────────────────────────
function showModal(id) {
  document.getElementById(id).classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
  document.body.style.overflow = '';
}
function closeModalOutside(e, id) {
  if (e.target.id === id) closeModal(id);
}
function switchModal(closeId, openId) {
  closeModal(closeId); showModal(openId);
}
function togglePass(id) {
  const inp = document.getElementById(id);
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

let toastTimer;
function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  const icons = { success: 'fa-check-circle', error: 'fa-circle-xmark', info: 'fa-circle-info' };
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type]}"></i> ${msg}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 4000);
}

function setupNavToggle() {
  document.getElementById('navToggle').addEventListener('click', () => {
    document.getElementById('navLinks').classList.toggle('open');
  });
}

function setupDropdown() {
  const btn = document.getElementById('dropdownBtn');
  const menu = document.getElementById('dropdownMenu');
  if (btn) {
    btn.addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('show'); });
    document.addEventListener('click', () => menu.classList.remove('show'));
  }
}

function setupPasswordStrength() {
  const passInput = document.getElementById('regPassword');
  const strengthBar = document.getElementById('passStrength');
  if (!passInput) return;
  passInput.addEventListener('input', () => {
    const val = passInput.value;
    let strength = 0;
    if (val.length >= 8) strength++;
    if (/[A-Z]/.test(val)) strength++;
    if (/[0-9]/.test(val)) strength++;
    if (/[^A-Za-z0-9]/.test(val)) strength++;
    strengthBar.className = 'password-strength';
    if (strength <= 1) strengthBar.classList.add('strength-weak');
    else if (strength <= 2) strengthBar.classList.add('strength-medium');
    else strengthBar.classList.add('strength-strong');
  });
}

window.addEventListener('popstate', () => {
  const hash = location.hash.replace('#', '') || 'home';
  showPage(hash, false);
});
