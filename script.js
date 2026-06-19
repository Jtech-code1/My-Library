/* ================================================================
   MY LIBRARY PRO — script.js
   Vanilla JS, no dependencies, localStorage persistence
   ================================================================ */

/* ── DATA STATE ──────────────────────────────────────────────── */
let books = JSON.parse(localStorage.getItem('myLibrary_data')) || [
  {
    id: 1,
    title: 'The Midnight Library',
    author: 'Matt Haig',
    genre: 'Fiction',
    status: 'read',
    rating: 5,
    notes: 'Heartwarming and deeply philosophical. One of the best books I have ever read.',
    added: Date.now() - 500000
  },
  {
    id: 2,
    title: 'Project Hail Mary',
    author: 'Andy Weir',
    genre: 'Sci-Fi',
    status: 'reading',
    rating: 0,
    notes: 'The science detail is incredible. Completely hooked from page one.',
    added: Date.now() - 300000
  },
  {
    id: 3,
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    genre: 'Non-Fiction',
    status: 'read',
    rating: 4,
    notes: 'A sweeping view of human history that changes how you see everything.',
    added: Date.now() - 700000
  },
  {
    id: 4,
    title: 'The Name of the Wind',
    author: 'Patrick Rothfuss',
    genre: 'Fantasy',
    status: 'want',
    rating: 0,
    notes: 'On my list after friends would not stop recommending it.',
    added: Date.now() - 100000
  },
  {
    id: 5,
    title: 'Educated',
    author: 'Tara Westover',
    genre: 'Biography',
    status: 'read',
    rating: 5,
    notes: 'Absolutely gripping memoir. Could not put it down.',
    added: Date.now() - 900000
  },
  {
    id: 6,
    title: 'The Thursday Murder Club',
    author: 'Richard Osman',
    genre: 'Mystery',
    status: 'want',
    rating: 0,
    notes: 'Looks like a delightful cozy mystery.',
    added: Date.now() - 200000
  }
];

let currentFilter = 'all';
let currentRating = 0;
let currentGenre  = null;
let currentView   = 'grid';
let editingId     = null;

/* ── CONSTANTS ───────────────────────────────────────────────── */
const GENRE_EMOJI = {
  'Fiction':    '📖',
  'Non-Fiction':'📰',
  'Sci-Fi':     '🚀',
  'Mystery':    '🔍',
  'Biography':  '👤',
  'History':    '🏛️',
  'Fantasy':    '🧙'
};

const GENRE_SPINE = {
  'Fiction':    'spine-fiction',
  'Non-Fiction':'spine-nonfiction',
  'Sci-Fi':     'spine-scifi',
  'Mystery':    'spine-mystery',
  'Biography':  'spine-biography',
  'History':    'spine-history',
  'Fantasy':    'spine-fantasy'
};

const STATUS_CONFIG = {
  read:    { label: 'Finished',   cls: 'status-read',    spineColor: '#2a6b50' },
  reading: { label: 'Reading',    cls: 'status-reading', spineColor: '#b07d3a' },
  want:    { label: 'Wishlist',   cls: 'status-want',    spineColor: '#4a5568' }
};

/* ── CORE RENDER ─────────────────────────────────────────────── */
function render() {
  const container = document.getElementById('booksGrid');
  const search    = (document.getElementById('globalSearch').value || '').toLowerCase().trim();
  const sort      = document.getElementById('sortOrder').value;

  /* Filter */
  let filtered = books.filter(b => {
    const matchSearch = !search
      || b.title.toLowerCase().includes(search)
      || (b.author || '').toLowerCase().includes(search)
      || (b.genre  || '').toLowerCase().includes(search);
    const matchStatus = currentFilter === 'all' || b.status === currentFilter;
    const matchRating = currentRating === 0 || b.rating >= currentRating;
    const matchGenre  = !currentGenre || b.genre === currentGenre;
    return matchSearch && matchStatus && matchRating && matchGenre;
  });

  /* Sort */
  filtered.sort((a, b) => {
    if (sort === 'title')  return a.title.localeCompare(b.title);
    if (sort === 'rating') return b.rating - a.rating;
    return b.added - a.added; /* newest */
  });

  /* Swap class */
  container.className = `books-container ${currentView === 'grid' ? 'books-grid' : 'books-list'}`;

  /* Result count */
  const rc = document.getElementById('resultCount');
  rc.textContent = filtered.length ? `${filtered.length} book${filtered.length !== 1 ? 's' : ''}` : '';

  /* Render cards */
  if (filtered.length === 0) {
    const noSearch = !search && currentFilter === 'all' && !currentGenre && !currentRating;
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📚</span>
        <h3>${noSearch ? 'Your library is empty' : 'No books found'}</h3>
        <p>${noSearch ? 'Start by adding your first book to the collection.' : 'Try adjusting your search or filters.'}</p>
        ${noSearch ? `<button class="btn btn-primary" onclick="openModal()"><span class="btn-plus">+</span> Add First Book</button>` : ''}
      </div>`;
  } else {
    container.innerHTML = currentView === 'grid'
      ? filtered.map(buildGridCard).join('')
      : filtered.map(buildListCard).join('');
  }

  updateStats();
  updateGenreNav();
  saveToStorage();
}

/* ── CARD BUILDERS ───────────────────────────────────────────── */
function buildGridCard(book) {
  const emoji     = GENRE_EMOJI[book.genre] || '📑';
  const spineClass = GENRE_SPINE[book.genre] || 'spine-default';
  const starsHtml = starString(book.rating);
  const cfg       = STATUS_CONFIG[book.status] || STATUS_CONFIG.want;

  return `
    <div class="book-card" data-id="${book.id}">
      <div class="genre-accent ${spineClass}"></div>
      <div class="card-content">
        <span class="book-emoji">${emoji}</span>
        <span class="book-tag">${escapeHTML(book.genre || 'General')}</span>
        <h3 class="book-title">${escapeHTML(book.title)}</h3>
        <p class="book-author">by ${escapeHTML(book.author || 'Unknown Author')}</p>
        <div class="card-stars">${starsHtml}</div>
        ${book.notes ? `<p class="card-notes">${escapeHTML(book.notes)}</p>` : ''}
      </div>
      <div class="card-footer">
        <button class="status-pill ${cfg.cls}" onclick="cycleStatus(${book.id})" title="Click to change status">
          ${cfg.label}
        </button>
        <div class="card-actions">
          <button class="btn-icon-sm" onclick="editBook(${book.id})" title="Edit book" aria-label="Edit">✏️</button>
          <button class="btn-icon-sm danger" onclick="deleteBook(${book.id})" title="Delete book" aria-label="Delete">🗑️</button>
        </div>
      </div>
    </div>`;
}

function buildListCard(book) {
  const emoji      = GENRE_EMOJI[book.genre] || '📑';
  const spineClass = GENRE_SPINE[book.genre] || 'spine-default';
  const starsHtml  = starString(book.rating);
  const cfg        = STATUS_CONFIG[book.status] || STATUS_CONFIG.want;

  return `
    <div class="book-row" data-id="${book.id}">
      <div class="row-spine ${spineClass}"></div>
      <div class="row-emoji-wrap">${emoji}</div>
      <div class="row-info">
        <div class="row-title">${escapeHTML(book.title)}</div>
        <div class="row-meta">
          ${book.author ? `<span class="row-meta-item">👤 ${escapeHTML(book.author)}</span>` : ''}
          ${book.genre  ? `<span class="row-meta-item">📂 ${escapeHTML(book.genre)}</span>`  : ''}
          ${book.rating ? `<span class="row-stars">${starsHtml}</span>` : ''}
        </div>
        ${book.notes ? `<p class="row-notes">${escapeHTML(book.notes)}</p>` : ''}
      </div>
      <div class="row-actions">
        <button class="status-pill ${cfg.cls}" onclick="cycleStatus(${book.id})" title="Click to change status">
          ${cfg.label}
        </button>
        <button class="btn-icon-sm" onclick="editBook(${book.id})" title="Edit book" aria-label="Edit">✏️</button>
        <button class="btn-icon-sm danger" onclick="deleteBook(${book.id})" title="Delete book" aria-label="Delete">🗑️</button>
      </div>
    </div>`;
}

/* ── STATS ───────────────────────────────────────────────────── */
function updateStats() {
  const total   = books.length;
  const readCnt = books.filter(b => b.status === 'read').length;
  const wish    = books.filter(b => b.status === 'want').length;
  const rdg     = books.filter(b => b.status === 'reading').length;
  const rated   = books.filter(b => b.rating > 0);
  const avg     = rated.length
    ? (rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(1)
    : '0.0';

  /* Stats bar */
  document.getElementById('stat-total').textContent  = total;
  document.getElementById('stat-read').textContent   = readCnt;
  document.getElementById('stat-rating').textContent = avg + (rated.length ? '★' : '');
  document.getElementById('stat-wish').textContent   = wish;

  /* Sidebar counts */
  document.getElementById('cnt-all').textContent     = total;
  document.getElementById('cnt-read').textContent    = readCnt;
  document.getElementById('cnt-reading').textContent = rdg;
  document.getElementById('cnt-want').textContent    = wish;

  /* Reading progress */
  const pct  = total ? Math.round((readCnt / total) * 100) : 0;
  document.getElementById('progressPct').textContent  = pct + '%';
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('progressSub').textContent  = `${readCnt} of ${total} book${total !== 1 ? 's' : ''} read`;
}

/* ── GENRE NAV ───────────────────────────────────────────────── */
function updateGenreNav() {
  const genres = [...new Set(books.map(b => b.genre).filter(Boolean))].sort();
  const counts = {};
  books.forEach(b => { if (b.genre) counts[b.genre] = (counts[b.genre] || 0) + 1; });

  document.getElementById('dynamicGenres').innerHTML = genres.map(g => `
    <div class="nav-item ${currentGenre === g ? 'active' : ''}" onclick="setGenre('${g}')">
      <span class="nav-icon">${GENRE_EMOJI[g] || '📑'}</span>
      <span class="nav-text">${g}</span>
      <span class="nav-count">${counts[g] || 0}</span>
    </div>`).join('');
}

/* ── FORM SUBMISSION ─────────────────────────────────────────── */
function handleFormSubmit(e) {
  e.preventDefault();

  const titleEl = document.getElementById('f-title');
  const title   = titleEl.value.trim();

  if (!title) {
    titleEl.classList.add('invalid');
    titleEl.focus();
    showToast('Book title is required', '⚠️');
    return;
  }

  titleEl.classList.remove('invalid');

  const bookData = {
    id:     editingId || Date.now(),
    title,
    author: document.getElementById('f-author').value.trim(),
    genre:  document.getElementById('f-genre').value,
    status: document.getElementById('f-status').value,
    rating: parseInt(document.getElementById('f-rating').value, 10),
    notes:  document.getElementById('f-notes').value.trim(),
    added:  editingId
      ? (books.find(b => b.id === editingId) || {}).added || Date.now()
      : Date.now()
  };

  if (editingId) {
    books = books.map(b => b.id === editingId ? bookData : b);
    showToast('Book updated successfully', '✅');
  } else {
    books.unshift(bookData);
    showToast('Book added to your library', '📚');
  }

  closeModal();
  render();
}

/* ── ACTIONS ─────────────────────────────────────────────────── */
function deleteBook(id) {
  const book = books.find(b => b.id === id);
  if (!book) return;
  if (!confirm(`Remove "${book.title}" from your library? This cannot be undone.`)) return;
  books = books.filter(b => b.id !== id);
  render();
  showToast('Book removed from library', '🗑️');
}

function cycleStatus(id) {
  const sequence = ['want', 'reading', 'read'];
  books = books.map(b => {
    if (b.id !== id) return b;
    const next = (sequence.indexOf(b.status) + 1) % sequence.length;
    return { ...b, status: sequence[next] };
  });
  render();
  const updated = books.find(b => b.id === id);
  if (updated) {
    const cfg = STATUS_CONFIG[updated.status];
    showToast(`Marked as "${cfg.label}"`, '🔄');
  }
}

function editBook(id) {
  const b = books.find(book => book.id === id);
  if (!b) return;

  editingId = id;
  document.getElementById('modalTitle').textContent = 'Edit Book Details';
  document.getElementById('f-title').value  = b.title;
  document.getElementById('f-author').value = b.author || '';
  document.getElementById('f-genre').value  = b.genre  || 'Fiction';
  document.getElementById('f-status').value = b.status || 'want';
  document.getElementById('f-rating').value = b.rating || 0;
  document.getElementById('f-notes').value  = b.notes  || '';
  document.getElementById('f-title').classList.remove('invalid');
  document.getElementById('saveBtn').textContent = 'Update Book';
  document.getElementById('modalOverlay').classList.add('active');
}

/* ── FILTERS ─────────────────────────────────────────────────── */
function updateFilter(f, el) {
  currentFilter = f;
  currentGenre  = null;
  currentRating = 0;

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  el.classList.add('active');

  const labels = {
    all:     'All Collection',
    reading: 'Reading Now',
    read:    'Finished',
    want:    'Wishlist'
  };
  document.getElementById('viewTitle').textContent = labels[f] || 'All Collection';
  render();
  if (window.innerWidth < 768) closeSidebar();
}

function updateRatingFilter(r, el) {
  currentRating = (currentRating === r) ? 0 : r;
  document.querySelectorAll('.nav-item[data-rating]').forEach(n => n.classList.remove('active'));
  if (currentRating > 0) el.classList.add('active');
  document.getElementById('viewTitle').textContent = currentRating > 0
    ? `${currentRating}+ Star Books`
    : 'All Collection';
  render();
  if (window.innerWidth < 768) closeSidebar();
}

function setGenre(g) {
  currentGenre  = (currentGenre === g) ? null : g;
  currentFilter = 'all';
  currentRating = 0;
  document.querySelectorAll('.nav-item[data-filter]').forEach(n => n.classList.remove('active'));
  if (!currentGenre) {
    document.querySelector('.nav-item[data-filter="all"]').classList.add('active');
  }
  document.getElementById('viewTitle').textContent = currentGenre || 'All Collection';
  render();
  if (window.innerWidth < 768) closeSidebar();
}

/* ── VIEW ────────────────────────────────────────────────────── */
function setView(v) {
  currentView = v;
  document.getElementById('btnGrid').classList.toggle('active', v === 'grid');
  document.getElementById('btnList').classList.toggle('active', v === 'list');
  render();
}

/* ── MODAL ───────────────────────────────────────────────────── */
function openModal() {
  editingId = null;
  document.getElementById('bookForm').reset();
  document.getElementById('modalTitle').textContent = 'Add New Book';
  document.getElementById('saveBtn').textContent    = 'Save Book';
  document.getElementById('f-title').classList.remove('invalid');
  document.getElementById('modalOverlay').classList.add('active');
  setTimeout(() => document.getElementById('f-title').focus(), 80);
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
  editingId = null;
}

function overlayClose(e) {
  if (e.target === document.getElementById('modalOverlay')) closeModal();
}

/* ── SIDEBAR ─────────────────────────────────────────────────── */
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  const isOpen  = sidebar.classList.contains('active');

  sidebar.classList.toggle('active');
  overlay.classList.toggle('active', !isOpen);
  document.body.style.overflow = isOpen ? '' : 'hidden';
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('active');
  document.getElementById('sidebarOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

/* ── SEARCH ──────────────────────────────────────────────────── */
function handleSearch() { render(); }

/* ── TOAST ───────────────────────────────────────────────────── */
let toastTimer = null;

function showToast(msg, icon = '✅') {
  const toast = document.getElementById('toast');
  document.getElementById('toastMsg').textContent  = msg;
  document.getElementById('toastIcon').textContent = icon;
  toast.classList.add('active');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('active'), 3000);
}

/* ── STORAGE ─────────────────────────────────────────────────── */
function saveToStorage() {
  try { localStorage.setItem('myLibrary_data', JSON.stringify(books)); } catch (e) { /* quota exceeded */ }
}

/* ── UTILITIES ───────────────────────────────────────────────── */
function starString(rating) {
  if (!rating) return '';
  return '★'.repeat(rating) + '☆'.repeat(5 - rating);
}

function escapeHTML(str) {
  return (str || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

/* ── KEYBOARD SHORTCUTS ──────────────────────────────────────── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal();
    closeSidebar();
  }
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault();
    document.getElementById('globalSearch').focus();
  }
  if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
    if (!document.getElementById('modalOverlay').classList.contains('active')) {
      e.preventDefault();
      openModal();
    }
  }
});

/* ── RESPONSIVE: close sidebar on resize to desktop ─────────── */
window.addEventListener('resize', () => {
  if (window.innerWidth > 768) closeSidebar();
});

/* ── INIT ────────────────────────────────────────────────────── */
render();
