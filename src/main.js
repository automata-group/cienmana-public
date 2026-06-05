import { CinemanaAPI } from './api.js';

// DOM Elements
const brandLogo = document.getElementById('brand-logo');
const searchInput = document.getElementById('search-input');
const searchTrigger = document.getElementById('search-trigger');
const navActionsContainer = document.getElementById('nav-actions-container');
const openStatusBtn = document.getElementById('open-status-btn');
const openAuthBtn = document.getElementById('open-auth-btn');

// Filters
const filterCategory = document.getElementById('filter-category');
const filterYear = document.getElementById('filter-year');
const filterType = document.getElementById('filter-type');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

// Content Containers
const heroSliderContainer = document.getElementById('hero-slider-container');
const newlyAddedRow = document.getElementById('newly-added-row');
const searchResultsTitle = document.getElementById('search-results-title');
const searchResultsRow = document.getElementById('search-results-row');
const statusSidebar = document.getElementById('status-sidebar');
const statusComponentsList = document.getElementById('status-components-list');
const overallStatusBadge = document.getElementById('overall-status-badge');

// Details Modal Elements
const detailsModal = document.getElementById('details-modal');
const closeDetailsBtn = document.getElementById('close-details-btn');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalTitleAr = document.getElementById('modal-title-ar');
const modalTitleEn = document.getElementById('modal-title-en');
const modalRating = document.getElementById('modal-rating');
const modalYear = document.getElementById('modal-year');
const modalDuration = document.getElementById('modal-duration');
const modalKind = document.getElementById('modal-kind');
const modalStory = document.getElementById('modal-story');
const streamServersContainer = document.getElementById('stream-servers-container');
const customVideoPlayer = document.getElementById('custom-video-player');
const commentTextarea = document.getElementById('comment-textarea');
const submitCommentBtn = document.getElementById('submit-comment-btn');
const commentsListContainer = document.getElementById('comments-list-container');

// Auth Modal Elements
const authModal = document.getElementById('auth-modal');
const closeAuthBtn = document.getElementById('close-auth-btn');
const loginUsernameInput = document.getElementById('login-username');
const loginPasswordInput = document.getElementById('login-password');
const loginErrorMsg = document.getElementById('login-error-msg');
const loginSubmitBtn = document.getElementById('login-submit-btn');
const tvCodeGeneratorBtn = document.getElementById('tv-code-generator-btn');
const tvCodeDisplayArea = document.getElementById('tv-code-display-area');
const tvAuthCodeBox = document.getElementById('tv-auth-code-box');

// Global State
let currentActiveVideoId = null;
let currentBannerIndex = 0;
let bannerInterval = null;

// Initialize Application
window.addEventListener('DOMContentLoaded', async () => {
  setupUserBadge();
  setupEventListeners();
  await loadCategories();
  await loadNewlyAdded();
  await loadYears();
  await loadBanners();
  await updateSystemStatus();
});

// Event Listeners Setup
function setupEventListeners() {
  // Brand Click resets view
  brandLogo.addEventListener('click', () => {
    searchInput.value = '';
    resetFilters();
    hideSearchResults();
  });

  // Search trigger & input (Live search with debounce)
  let searchTimeout = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      handleSearch();
    }, 400);
  });

  searchTrigger.addEventListener('click', handleSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      clearTimeout(searchTimeout);
      handleSearch();
    }
  });

  // Filters change
  filterCategory.addEventListener('change', handleSearch);
  filterYear.addEventListener('change', handleSearch);
  filterType.addEventListener('change', handleSearch);
  
  // Type Pills logic
  const typePills = document.querySelectorAll('.type-pill');
  if (typePills.length > 0) {
    typePills.forEach(pill => {
      pill.addEventListener('click', () => {
        typePills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        filterType.value = pill.getAttribute('data-type-id');
        handleSearch();
      });
    });
  }

  resetFiltersBtn.addEventListener('click', () => {
    resetFilters();
    handleSearch();
  });

  // Sidebar Status Toggle
  openStatusBtn.addEventListener('click', () => {
    if (statusSidebar.style.display === 'none') {
      statusSidebar.style.display = 'block';
      statusSidebar.scrollIntoView({ behavior: 'smooth' });
    } else {
      statusSidebar.style.display = 'none';
    }
  });

  // Auth Modal Open/Close
  if (openAuthBtn) {
    openAuthBtn.addEventListener('click', () => openModal(authModal));
  }
  closeAuthBtn.addEventListener('click', () => closeModal(authModal));

  // Details Modal Close
  closeDetailsBtn.addEventListener('click', () => {
    closeModal(detailsModal);
    customVideoPlayer.pause();
    customVideoPlayer.src = '';
  });

  // Login execution
  loginSubmitBtn.addEventListener('click', handleLogin);

  // TV Device Authentication Simulator
  tvCodeGeneratorBtn.addEventListener('click', () => {
    const code = CinemanaAPI.generateTvAuthCode();
    tvAuthCodeBox.textContent = code;
    tvCodeDisplayArea.style.display = 'block';
    tvCodeGeneratorBtn.textContent = 'تحديث كود الربط الكود';
  });

  // Comment submission
  submitCommentBtn.addEventListener('click', handleAddComment);
}

// Load Movie Categories to filter dropdown and chips bar
async function loadCategories() {
  try {
    const categories = await CinemanaAPI.getCategories();
    const chipsBar = document.getElementById('interactive-categories-bar');
    
    // Reset dropdown
    filterCategory.innerHTML = '<option value="">جميع التصنيفات</option>';
    
    // Setup chips bar
    if (chipsBar) {
      chipsBar.innerHTML = '<button class="category-chip active" data-category-id="">الكل</button>';
    }

    categories.forEach(cat => {
      // Add to select dropdown
      const option = document.createElement('option');
      option.value = cat.nb;
      option.textContent = cat.ar_title || cat.en_title;
      filterCategory.appendChild(option);

      // Add to chips bar
      if (chipsBar) {
        const chip = document.createElement('button');
        chip.className = 'category-chip';
        chip.setAttribute('data-category-id', cat.nb);
        chip.textContent = cat.ar_title || cat.en_title;
        chipsBar.appendChild(chip);
        
        // Click handler
        chip.addEventListener('click', () => {
          document.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
          filterCategory.value = cat.nb;
          handleSearch();
        });
      }
    });

    // Also bind click event for "All" / "الكل" chip
    const allChip = chipsBar?.querySelector('[data-category-id=""]');
    if (allChip) {
      allChip.addEventListener('click', () => {
        document.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
        allChip.classList.add('active');
        filterCategory.value = "";
        handleSearch();
      });
    }

  } catch (err) {
    console.error("Error loading categories:", err);
  }
}

// Load Movie Years to filter dropdown dynamically
async function loadYears() {
  try {
    const movies = await CinemanaAPI.getNewlyAdded();
    const years = [...new Set(movies.map(m => m.year).filter(Boolean))].sort((a, b) => b - a);
    
    filterYear.innerHTML = '<option value="">جميع السنوات</option>';
    years.forEach(year => {
      const option = document.createElement('option');
      option.value = year;
      option.textContent = year;
      filterYear.appendChild(option);
    });
  } catch (err) {
    console.error("Error loading years:", err);
  }
}

// Load Hero Slider Banner Carousel
async function loadBanners() {
  try {
    const banners = await CinemanaAPI.getBanners();
    heroSliderContainer.innerHTML = '';
    
    if (banners.length === 0) {
      heroSliderContainer.style.display = 'none';
      return;
    }

    banners.forEach((banner, idx) => {
      const slide = document.createElement('div');
      slide.className = `hero-slide ${idx === 0 ? 'active' : ''}`;
      slide.style.backgroundImage = `url(${banner.imgObjUrl || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200&auto=format&fit=crop'})`;
      
      slide.innerHTML = `
        <div class="hero-overlay"></div>
        <div class="hero-content">
          <h1 class="hero-title">${banner.ar_title || banner.en_title}</h1>
          <div class="hero-meta">
            <span class="rating-badge">★ ${banner.rate || '8.5'}</span>
            <span>السنة: ${banner.year}</span>
            <span>المدة: ${banner.duration || 'غير معروف'}</span>
            <span style="background:var(--primary); padding: 0.1rem 0.5rem; border-radius: 4px; font-size: 0.8rem;">${banner.kind === 'Series' ? 'مسلسل' : 'فيلم'}</span>
          </div>
          <p class="hero-desc">${banner.ar_content || banner.en_content || 'لا يوجد وصف متاح حالياً.'}</p>
          <button class="btn-primary" id="hero-play-${banner.nb}">شاهد الآن</button>
        </div>
      `;
      heroSliderContainer.appendChild(slide);

      // Bind slide play button
      document.getElementById(`hero-play-${banner.nb}`).addEventListener('click', () => {
        openMovieDetails(banner);
      });
    });

    // Carousel rotate logic
    clearInterval(bannerInterval);
    if (banners.length > 1) {
      bannerInterval = setInterval(() => {
        const slides = document.querySelectorAll('.hero-slide');
        slides[currentBannerIndex].classList.remove('active');
        currentBannerIndex = (currentBannerIndex + 1) % slides.length;
        slides[currentBannerIndex].classList.add('active');
      }, 5000);
    }

  } catch (err) {
    console.error("Error loading banners:", err);
  }
}

// Load Newly Added Catalog Items
async function loadNewlyAdded() {
  try {
    const movies = await CinemanaAPI.getNewlyAdded();
    renderMovieGrid(newlyAddedRow, movies);
  } catch (err) {
    console.error("Error loading newly added movies:", err);
    newlyAddedRow.innerHTML = `
      <div style="padding: 3rem 4%; width: 100%; text-align: center; color: var(--primary);">
        <p style="font-size: 1.1rem; font-weight: bold; margin-bottom: 0.5rem;">فشل الاتصال بخوادم سينمانا الحقيقية</p>
        <p style="font-size: 0.9rem; color: var(--text-muted);">يرجى التأكد من أنك متصل بشبكة تدعم الوصول إلى خوادم شبكتي (Earthlink ISP) أو أن البروكسي يعمل بشكل صحيح.</p>
      </div>
    `;
  }
}

// Search and Filters Handler
async function handleSearch() {
  const query = searchInput.value;
  const categoryId = filterCategory.value;
  const year = filterYear.value;
  const type = filterType.value;

  if (!query && !categoryId && !year && !type) {
    hideSearchResults();
    return;
  }

  try {
    const results = await CinemanaAPI.searchMovies(query, categoryId, year, type);
    searchResultsTitle.style.display = 'flex';
    searchResultsRow.style.display = 'flex';
    renderMovieGrid(searchResultsRow, results);
    searchResultsRow.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    console.error("Error searching movies:", err);
  }
}

function renderMovieGrid(container, movies) {
  container.innerHTML = '';
  if (movies.length === 0) {
    container.innerHTML = '<div style="padding: 2rem 4%; color: var(--text-muted);">عذراً، لم يتم العثور على أي نتائج مطابقة.</div>';
    return;
  }

  movies.forEach(movie => {
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.innerHTML = `
      <img src="${movie.imgMediumThumbObjUrl || movie.imgObjUrl || 'https://images.unsplash.com/photo-1509281373149-e957c6296406?w=400&auto=format&fit=crop'}" class="movie-card-img" alt="${movie.en_title}" loading="lazy">
      <div class="movie-card-body">
        <h3 class="movie-card-title">${movie.ar_title || movie.en_title}</h3>
        <div class="movie-card-info">
          <span>★ ${movie.rate || '8.0'}</span>
          <span>${movie.year}</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => openMovieDetails(movie));
    container.appendChild(card);
  });
}

// Open Details Modal and Configure Stream/Player/Comments
async function openMovieDetails(movie) {
  currentActiveVideoId = movie.nb;
  
  modalTitleAr.textContent = movie.ar_title || movie.en_title;
  modalTitleEn.textContent = movie.en_title || '';
  modalRating.textContent = `★ ${movie.rate || '8.5'}`;
  modalYear.textContent = `سنة الإنتاج: ${movie.year || 'غير معروف'}`;
  modalDuration.textContent = `المدة: ${movie.duration || 'غير معروف'}`;
  modalKind.textContent = movie.kind === 'Series' ? 'مسلسل' : 'فيلم';
  modalStory.textContent = movie.ar_content || movie.en_content || 'لا يوجد ملخص متاح حالياً.';

  modalBackdrop.style.backgroundImage = `url(${movie.imgObjUrl || 'https://images.unsplash.com/photo-1509281373149-e957c6296406?w=1200&auto=format&fit=crop'})`;

  // Reset player
  customVideoPlayer.pause();
  customVideoPlayer.src = movie.trailer || '';
  
  // Remove previous tracks
  while (customVideoPlayer.firstChild) {
    customVideoPlayer.removeChild(customVideoPlayer.firstChild);
  }

  // Load stream server buttons (FHD, HD, SD)
  streamServersContainer.innerHTML = '';
  try {
    const servers = await CinemanaAPI.getTranscodeFiles(movie.nb);
    servers.forEach((server, idx) => {
      const btn = document.createElement('button');
      btn.className = `server-btn ${idx === 0 ? 'active' : ''}`;
      btn.textContent = server.name || `${server.resolution}p`;
      if (idx === 0) {
        customVideoPlayer.src = server.videoUrl;
      }
      btn.addEventListener('click', () => {
        const currentTime = customVideoPlayer.currentTime;
        const isPaused = customVideoPlayer.paused;
        
        document.querySelectorAll('.server-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        customVideoPlayer.src = server.videoUrl;
        
        // Wait for metadata to load, then restore currentTime
        customVideoPlayer.addEventListener('loadedmetadata', function onLoaded() {
          customVideoPlayer.currentTime = currentTime;
          if (!isPaused) {
            customVideoPlayer.play();
          }
          customVideoPlayer.removeEventListener('loadedmetadata', onLoaded);
        });
      });
      streamServersContainer.appendChild(btn);
    });
  } catch (err) {
    console.error("Error loading stream servers:", err);
    streamServersContainer.innerHTML = '<div style="color:var(--primary); font-size:0.9rem;">تعذر جلب خوادم البث لهذا الفيديو. قد تحتاج للاتصال بشبكة إيرثلينك.</div>';
  }

  // Load translation options
  const translationSelectionContainer = document.getElementById('translation-selection-container');
  const translationChipsContainer = document.getElementById('translation-chips-container');
  
  if (translationSelectionContainer && translationChipsContainer) {
    translationSelectionContainer.style.display = 'none';
    translationChipsContainer.innerHTML = '';
    
    try {
      const details = await CinemanaAPI.getVideoInfo(movie.nb);
      if (details.translations && details.translations.length > 0) {
        translationSelectionContainer.style.display = 'block';
        
        // Create "None" chip
        const noneChip = document.createElement('button');
        noneChip.className = 'trans-chip active';
        noneChip.textContent = 'بدون ترجمة';
        noneChip.addEventListener('click', () => {
          document.querySelectorAll('.trans-chip').forEach(c => c.classList.remove('active'));
          noneChip.classList.add('active');
          
          // Remove track elements
          while (customVideoPlayer.firstChild) {
            customVideoPlayer.removeChild(customVideoPlayer.firstChild);
          }
        });
        translationChipsContainer.appendChild(noneChip);
        
        // Add other tracks
        details.translations.forEach(trans => {
          const chip = document.createElement('button');
          chip.className = 'trans-chip';
          chip.textContent = `${trans.name === 'arabic' ? 'العربية' : trans.name} (${trans.extention.toUpperCase()})`;
          
          chip.addEventListener('click', () => {
            document.querySelectorAll('.trans-chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            
            // Remove previous tracks
            while (customVideoPlayer.firstChild) {
              customVideoPlayer.removeChild(customVideoPlayer.firstChild);
            }
            
            // Create new track
            const track = document.createElement('track');
            track.kind = 'subtitles';
            track.label = `${trans.name === 'arabic' ? 'العربية' : trans.name}`;
            track.srclang = trans.type || 'ar';
            track.src = trans.file;
            track.default = true;
            customVideoPlayer.appendChild(track);
            
            // Show subtitles explicitly
            if (customVideoPlayer.textTracks && customVideoPlayer.textTracks[0]) {
              customVideoPlayer.textTracks[0].mode = 'showing';
            }
          });
          translationChipsContainer.appendChild(chip);
          
          // Auto-enable first VTT/Arabic subtitle
          if (trans.type === 'ar' && trans.extention === 'vtt') {
            chip.click();
          }
        });
      }
    } catch (err) {
      console.error("Error loading translation files:", err);
    }
  }

  // Load comments list
  await renderCommentsList(movie.nb);

  openModal(detailsModal);
}

// Comments render loop
async function renderCommentsList(videoId) {
  commentsListContainer.innerHTML = '';
  try {
    const comments = await CinemanaAPI.getComments(videoId);
    if (comments.length === 0) {
      commentsListContainer.innerHTML = '<div style="color:var(--text-muted); font-size:0.9rem;">لا توجد تعليقات بعد. كن أول من يعلق!</div>';
      return;
    }
    comments.forEach(c => {
      const item = document.createElement('div');
      item.className = 'comment-item';
      item.innerHTML = `
        <div class="comment-header">
          <span class="comment-user">${c.name || 'عضو سينمانا'}</span>
          <span class="comment-date">${c.date || ''}</span>
        </div>
        <p class="comment-text">${c.text}</p>
      `;
      commentsListContainer.appendChild(item);
    });
  } catch (err) {
    console.error("Error loading comments:", err);
  }
}

// Add User Comment
async function handleAddComment() {
  const text = commentTextarea.value.trim();
  if (!text) return;

  const user = CinemanaAPI.getLoggedUser();
  if (!user) {
    alert("يرجى تسجيل الدخول أولاً لتتمكن من كتابة تعليق.");
    openModal(authModal);
    return;
  }

  const userName = `${user.firstName} ${user.lastName}`;
  const token = user.bearerToken;

  try {
    await CinemanaAPI.addComment(currentActiveVideoId, userName, text, token);
    commentTextarea.value = '';
    await renderCommentsList(currentActiveVideoId);
  } catch (err) {
    console.error("Error adding comment:", err);
    alert(err.message || "حدث خطأ أثناء إضافة التعليق.");
  }
}

// Update System Status Sidebar Widget
async function updateSystemStatus() {
  try {
    const statusData = await CinemanaAPI.getSystemStatus();
    overallStatusBadge.textContent = statusData.status;
    overallStatusBadge.className = `status-badge ${statusData.indicator === 'none' ? 'operational' : 'major'}`;
    
    statusComponentsList.innerHTML = '';
    statusData.components.forEach(comp => {
      const item = document.createElement('div');
      item.className = 'status-item';
      item.innerHTML = `
        <span class="status-comp-name">${comp.name}</span>
        <span class="status-comp-state ${comp.status === 'operational' ? 'operational' : 'major'}">
          ${comp.status === 'operational' ? 'يعمل' : 'تحت الصيانة'}
        </span>
      `;
      statusComponentsList.appendChild(item);
    });
  } catch (err) {
    console.error("Error loading system status:", err);
  }
}

// Authentication Handlers
async function handleLogin() {
  const username = loginUsernameInput.value.trim();
  const password = loginPasswordInput.value.trim();
  loginErrorMsg.style.display = 'none';

  if (!username || !password) {
    loginErrorMsg.textContent = "يرجى ملء جميع الحقول المطلوبة.";
    loginErrorMsg.style.display = 'block';
    return;
  }

  try {
    const res = await CinemanaAPI.login(username, password);
    if (res.success) {
      setupUserBadge();
      closeModal(authModal);
      loginUsernameInput.value = '';
      loginPasswordInput.value = '';
    } else {
      loginErrorMsg.textContent = res.error || "خطأ أثناء تسجيل الدخول.";
      loginErrorMsg.style.display = 'block';
    }
  } catch (err) {
    loginErrorMsg.textContent = err.message || "خطأ أثناء تسجيل الدخول.";
    loginErrorMsg.style.display = 'block';
  }
}

function setupUserBadge() {
  const user = CinemanaAPI.getLoggedUser();
  if (user) {
    navActionsContainer.innerHTML = `
      <button class="btn-secondary" id="open-status-btn-new">حالة الخدمة</button>
      <div class="user-badge" id="user-profile-badge">
        <img src="${user.avatar}" class="user-avatar" alt="${user.username}">
        <span style="font-weight: 700; font-size: 0.9rem;">${user.firstName}</span>
      </div>
      <button class="btn-secondary" id="logout-btn" style="padding: 0.4rem 1rem; font-size: 0.8rem;">خروج</button>
    `;
    
    document.getElementById('open-status-btn-new').addEventListener('click', () => {
      statusSidebar.style.display = statusSidebar.style.display === 'none' ? 'block' : 'none';
      if (statusSidebar.style.display === 'block') statusSidebar.scrollIntoView({ behavior: 'smooth' });
    });
    
    document.getElementById('logout-btn').addEventListener('click', () => {
      CinemanaAPI.logout();
      setupUserBadge();
    });
  } else {
    navActionsContainer.innerHTML = `
      <button class="btn-secondary" id="open-status-btn">حالة الخدمة</button>
      <button class="btn-primary" id="open-auth-btn">تسجيل الدخول</button>
    `;
    
    document.getElementById('open-status-btn').addEventListener('click', () => {
      statusSidebar.style.display = statusSidebar.style.display === 'none' ? 'block' : 'none';
      if (statusSidebar.style.display === 'block') statusSidebar.scrollIntoView({ behavior: 'smooth' });
    });

    document.getElementById('open-auth-btn').addEventListener('click', () => openModal(authModal));
  }
}

// Helpers
function openModal(modalEl) {
  modalEl.classList.add('active');
}

function closeModal(modalEl) {
  modalEl.classList.remove('active');
}

function resetFilters() {
  filterCategory.value = '';
  filterYear.value = '';
  filterType.value = '';
  
  // Reset category chips
  document.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
  const allChip = document.querySelector('.category-chip[data-category-id=""]');
  if (allChip) {
    allChip.classList.add('active');
  }

  // Reset type pills
  document.querySelectorAll('.type-pill').forEach(p => p.classList.remove('active'));
  const allTypePill = document.querySelector('.type-pill[data-type-id=""]');
  if (allTypePill) {
    allTypePill.classList.add('active');
  }
}

function hideSearchResults() {
  searchResultsTitle.style.display = 'none';
  searchResultsRow.style.display = 'none';
}
