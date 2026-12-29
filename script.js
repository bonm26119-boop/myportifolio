/**
 * ==============================================================================
 * PERSONAL PORTFOLIO - JAVASCRIPT CONTROLLER
 * Author: Bonsa Ahmed (IT Student Portfolio)
 * Department: Information Technology
 * Focus: Web Development & Software Engineering (HTML, CSS, Java)
 * Description: Clean, vanilla JavaScript providing interactive UI features,
 *              theme toggling, typing effect, scroll animations, project filtering,
 *              modal details popup, and contact form handling.
 * ==============================================================================
 */

const SUPABASE_URL = 'https://zjsmalwbvrckzzlvexiv.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_txcZh_gFOD77ilTRfdFVRw_tOPJtlKa';
let supabaseClient;
let revealObserver;
let scene2DFallbackStarted = false;

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initSceneFallbackGuard();
  initHeroTilt();
  initCardTiltDelegation();
  initNavbar();
  initTypewriter();
  initScrollAnimations();
  initSkillsProgress();
  initProjectFilters();
  initProjectModals();
  initContactForm();
  initClipboardCopy();
  initBackToTop();
  loadPortfolioData();
});

function startScene2DFallback() {
  if (scene2DFallbackStarted) return;
  if (window.__scene3dState === 'active') return;

  const canvas3d = document.getElementById('scene-3d-canvas');
  const canvas2d = document.getElementById('scene-canvas');
  if (!canvas2d) return;

  scene2DFallbackStarted = true;
  window.__scene3dState = 'fallback';
  if (canvas3d) canvas3d.hidden = true;
  canvas2d.hidden = false;
  initSceneBackground();
}

window.startScene2DFallback = startScene2DFallback;

function initSceneFallbackGuard() {
  const scene3dScript = document.getElementById('scene3d-script');
  if (!scene3dScript) {
    startScene2DFallback();
    return;
  }

  scene3dScript.addEventListener('error', () => {
    startScene2DFallback();
  }, { once: true });

  // Safety net only if the module script never even began executing
  window.setTimeout(() => {
    if (!window.__scene3dState) {
      startScene2DFallback();
    }
  }, 1500);
}

function initHeroTilt() {
  const stage = document.getElementById('hero-portrait-stage');
  const portrait = stage && stage.querySelector('.hero-portrait-image');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  if (!stage || !portrait || reducedMotion || coarsePointer) return;

  stage.addEventListener('pointermove', (event) => {
    const bounds = stage.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    portrait.style.setProperty('--photo-tilt-x', `${-y * 9}deg`);
    portrait.style.setProperty('--photo-tilt-y', `${x * 9}deg`);
  });

  stage.addEventListener('pointerleave', () => {
    portrait.style.setProperty('--photo-tilt-x', '0deg');
    portrait.style.setProperty('--photo-tilt-y', '0deg');
  });
}

function initCardTiltDelegation() {
  const grids = [
    { container: document.querySelector('.projects-grid'), cardSelector: '.project-card' },
    { container: document.querySelector('.skills-categories-grid'), cardSelector: '.skill-category-card' },
    { container: document.querySelector('.future-projects-grid'), cardSelector: '.future-card' }
  ].filter((entry) => Boolean(entry.container));

  if (!grids.length) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
  const MAX_TILT_DEG = 4;

  function resetCard(card) {
    if (!card) return;
    card.classList.remove('is-tilting');
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
  }

  function clearAllTilts() {
    grids.forEach(({ container, cardSelector }) => {
      container.querySelectorAll(`${cardSelector}.is-tilting`).forEach(resetCard);
    });
  }

  grids.forEach(({ container, cardSelector }) => {
    let activeCard = null;

    container.addEventListener('pointermove', (event) => {
      if (reducedMotionQuery.matches || coarsePointerQuery.matches || event.pointerType === 'touch') {
        if (activeCard) {
          resetCard(activeCard);
          activeCard = null;
        }
        return;
      }

      const card = event.target.closest(cardSelector);
      if (!card || !container.contains(card)) {
        if (activeCard) {
          resetCard(activeCard);
          activeCard = null;
        }
        return;
      }

      // Avoid interfering with hidden cards or in-progress .reveal entrance transitions
      if (card.classList.contains('hide') || (card.classList.contains('reveal') && !card.classList.contains('active'))) {
        if (activeCard) {
          resetCard(activeCard);
          activeCard = null;
        }
        return;
      }

      if (activeCard && activeCard !== card) {
        resetCard(activeCard);
      }
      activeCard = card;

      const bounds = card.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const percentX = (event.clientX - bounds.left) / bounds.width;
      const percentY = (event.clientY - bounds.top) / bounds.height;
      const tiltX = (0.5 - percentY) * 2 * MAX_TILT_DEG;
      const tiltY = (percentX - 0.5) * 2 * MAX_TILT_DEG;

      card.classList.add('is-tilting');
      card.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
      card.style.setProperty('--glow-x', `${(percentX * 100).toFixed(1)}%`);
      card.style.setProperty('--glow-y', `${(percentY * 100).toFixed(1)}%`);
    });

    container.addEventListener('pointerout', (event) => {
      if (!activeCard) return;
      const related = event.relatedTarget;
      if (related && activeCard.contains(related)) return;
      resetCard(activeCard);
      activeCard = null;
    });

    container.addEventListener('pointerleave', () => {
      if (activeCard) {
        resetCard(activeCard);
        activeCard = null;
      }
    });
  });

  reducedMotionQuery.addEventListener('change', (event) => {
    if (event.matches) clearAllTilts();
  });
  coarsePointerQuery.addEventListener('change', (event) => {
    if (event.matches) clearAllTilts();
  });
}

/* --------------------------------------------------------------------------
   1. INTERACTIVE 3D-STYLE BACKGROUND
   -------------------------------------------------------------------------- */
function initSceneBackground() {
  const canvas = document.getElementById('scene-canvas');
  const context = canvas && canvas.getContext('2d');
  if (!canvas || !context) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0 };
  let particles = [];
  let width = 0;
  let height = 0;
  let frameId = 0;
  let primary = '#6366f1';
  let accent = '#06b6d4';

  function readThemeColors() {
    const styles = getComputedStyle(document.documentElement);
    primary = styles.getPropertyValue('--color-primary').trim() || primary;
    accent = styles.getPropertyValue('--color-accent').trim() || accent;
  }

  function resize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const count = Math.min(110, Math.max(42, Math.round(width * height / 18000)));
    particles = Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * width * 1.55,
      y: (Math.random() - 0.5) * height * 1.55,
      z: (Math.random() - 0.5) * 700,
      size: Math.random() * 1.3 + 0.5
    }));
    drawScene(0);
  }

  function drawScene(time) {
    if (!width || !height) return;

    context.clearRect(0, 0, width, height);
    const motion = reducedMotion.matches ? 0 : time * 0.00012;
    const yaw = motion + pointer.x * 0.12;
    const pitch = Math.sin(motion * 0.7) * 0.06 + pointer.y * 0.08;
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);
    const focalLength = Math.max(width, height) * 0.9;
    const projected = particles.map((particle) => {
      const rotatedX = particle.x * cosYaw - particle.z * sinYaw;
      const rotatedZ = particle.x * sinYaw + particle.z * cosYaw;
      const rotatedY = particle.y * cosPitch - rotatedZ * sinPitch;
      const depth = particle.y * sinPitch + rotatedZ * cosPitch;
      const scale = focalLength / (focalLength + depth + 500);

      return {
        x: width / 2 + rotatedX * scale,
        y: height / 2 + rotatedY * scale,
        depth,
        size: particle.size * scale
      };
    });

    for (let i = 0; i < projected.length; i += 1) {
      const point = projected[i];
      for (let j = i + 1; j < projected.length; j += 1) {
        const other = projected[j];
        const dx = point.x - other.x;
        const dy = point.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 135 && Math.abs(point.depth - other.depth) < 190) {
          context.globalAlpha = (1 - distance / 135) * 0.2;
          context.strokeStyle = primary;
          context.lineWidth = 0.7;
          context.beginPath();
          context.moveTo(point.x, point.y);
          context.lineTo(other.x, other.y);
          context.stroke();
        }
      }

      context.globalAlpha = 0.42;
      context.fillStyle = point.depth < 0 ? accent : primary;
      context.beginPath();
      context.arc(point.x, point.y, Math.max(0.5, point.size), 0, Math.PI * 2);
      context.fill();
    }

    context.globalAlpha = 1;
  }

  function animate(time) {
    drawScene(time);
    frameId = window.requestAnimationFrame(animate);
  }

  function updateMotion() {
    if (reducedMotion.matches) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
      drawScene(0);
    } else if (!frameId) {
      frameId = window.requestAnimationFrame(animate);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (event) => {
    pointer.x = (event.clientX / Math.max(width, 1) - 0.5) * 2;
    pointer.y = (event.clientY / Math.max(height, 1) - 0.5) * 2;
    if (reducedMotion.matches) drawScene(0);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    } else {
      updateMotion();
    }
  });
  reducedMotion.addEventListener('change', updateMotion);
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      readThemeColors();
      drawScene(0);
    });
  }

  readThemeColors();
  resize();
  updateMotion();
}

/* --------------------------------------------------------------------------
   2. THEME TOGGLE (DARK / LIGHT MODE)
   -------------------------------------------------------------------------- */
function initTheme() {
  const themeToggleBtn = document.getElementById('theme-toggle');
  if (!themeToggleBtn) return;

  const themeIcon = themeToggleBtn.querySelector('i');
  
  // Check stored theme in localStorage, default to dark
  const savedTheme = localStorage.getItem('portfolio-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(themeIcon, savedTheme);

  themeToggleBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('portfolio-theme', newTheme);
    updateThemeIcon(themeIcon, newTheme);
  });
}

function updateThemeIcon(iconElement, theme) {
  if (!iconElement) return;
  if (theme === 'light') {
    iconElement.className = 'fa-solid fa-moon';
    iconElement.setAttribute('title', 'Switch to Dark Mode');
  } else {
    iconElement.className = 'fa-solid fa-sun';
    iconElement.setAttribute('title', 'Switch to Light Mode');
  }
}

/* --------------------------------------------------------------------------
   3. STICKY NAVBAR, MOBILE MENU & SCROLLSPY
   -------------------------------------------------------------------------- */
function initNavbar() {
  const header = document.querySelector('.header');
  const hamburger = document.getElementById('hamburger-btn');
  const navLinks = document.getElementById('nav-links');
  const navItems = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');

  // Sticky header background blur on scroll
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    highlightActiveNav();
  });

  // Hamburger toggle on mobile
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      hamburger.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', isOpen);
    });

    // Close menu when clicking on any nav link
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        navLinks.classList.remove('open');
        hamburger.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!navLinks.contains(e.target) && !hamburger.contains(e.target) && navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        hamburger.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // ScrollSpy: Highlight active link based on scroll position
  function highlightActiveNav() {
    const scrollY = window.pageYOffset;

    sections.forEach(current => {
      const sectionHeight = current.offsetHeight;
      const sectionTop = current.offsetTop - 120;
      const sectionId = current.getAttribute('id');
      const targetNavLink = document.querySelector(`.nav-link[href*="${sectionId}"]`);

      if (targetNavLink) {
        if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
          targetNavLink.classList.add('active');
        } else {
          targetNavLink.classList.remove('active');
        }
      }
    });
  }
}

/* --------------------------------------------------------------------------
   4. TYPEWRITER EFFECT (HERO SUBTITLE)
   -------------------------------------------------------------------------- */
function initTypewriter() {
  const typewriterElement = document.getElementById('typewriter-text');
  if (!typewriterElement) return;

  const roles = [
    'IT Student @ Dept. of Information Technology',
    'Aspiring Software Engineer',
    'Web Development Enthusiast (HTML & CSS)',
    'Java Developer',
    'Problem Solver & Technology Builder'
  ];

  let roleIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  const typingSpeed = 75;
  const deletingSpeed = 35;
  const pauseEnd = 1600;

  function type() {
    const currentRole = roles[roleIndex];

    if (isDeleting) {
      charIndex--;
      typewriterElement.textContent = currentRole.substring(0, charIndex);
    } else {
      charIndex++;
      typewriterElement.textContent = currentRole.substring(0, charIndex);
    }

    let delay = isDeleting ? deletingSpeed : typingSpeed;

    if (!isDeleting && charIndex === currentRole.length) {
      delay = pauseEnd;
      isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
      delay = 400;
    }

    setTimeout(type, delay);
  }

  type();
}

/* --------------------------------------------------------------------------
   5. SCROLL REVEAL ANIMATIONS (INTERSECTION OBSERVER)
   -------------------------------------------------------------------------- */
function initScrollAnimations() {
  const revealElements = document.querySelectorAll('.reveal');
  if (!revealElements.length) return;

  const observerOptions = {
    root: null,
    threshold: 0.15,
    rootMargin: '0px 0px -50px 0px'
  };

  revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  revealElements.forEach(el => revealObserver.observe(el));
}

function observeRevealElements(container) {
  if (!revealObserver) return;
  container.querySelectorAll('.reveal:not(.active)').forEach(element => revealObserver.observe(element));
}

/* --------------------------------------------------------------------------
   6. ANIMATED SKILLS PROGRESS BARS
   -------------------------------------------------------------------------- */
function initSkillsProgress() {
  const skillSection = document.getElementById('skills');
  if (!skillSection) return;

  const skillsObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        skillSection.dataset.skillsVisible = 'true';
        skillSection.querySelectorAll('.skill-progress-fill[data-level]').forEach(fill => {
          const targetWidth = fill.getAttribute('data-level');
          fill.style.width = targetWidth;
        });
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.25 });

  skillsObserver.observe(skillSection);
}

/* --------------------------------------------------------------------------
   7. PROJECTS FILTERING
   -------------------------------------------------------------------------- */
function initProjectFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectGrid = document.querySelector('.projects-grid');
  if (!filterBtns.length || !projectGrid) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Toggle active button style
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      projectGrid.querySelectorAll('.project-card').forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        if (filterValue === 'all' || cardCategory === filterValue) {
          card.classList.remove('hide');
          card.style.animation = 'fadeInCard 0.4s ease forwards';
        } else {
          card.classList.add('hide');
        }
      });
    });
  });
}

/* --------------------------------------------------------------------------
   8. PROJECT DETAILS MODAL
   -------------------------------------------------------------------------- */
const projectData = Object.assign(Object.create(null), {
  'project-1': {
    title: 'Campus Network Traffic Analyzer',
    badge: 'Python & Network Systems',
    image: 'assets/images/project-1.svg',
    description: 'A real-time network traffic packet inspection and anomaly detection utility engineered with Python and Wireshark/Scapy APIs. Developed to analyze protocol handshakes, compute bandwidth utilization, and detect unencrypted transmissions in university lab subnets.',
    highlights: [
      'Engineered multi-threaded packet capture and analysis pipeline in Python.',
      'Identified unencrypted protocol payloads (plaintext HTTP, FTP, Telnet).',
      'Generated live throughput telemetry graphs and automated security audit logs.',
      'Designed with strict adherence to campus IT security monitoring guidelines.'
    ],
    techStack: ['Python', 'Scapy', 'Wireshark/TShark', 'Linux CLI', 'Matplotlib'],
    liveUrl: '#',
    githubUrl: 'https://github.com/bonm26119-boop'
  },
  'project-2': {
    title: 'Student Portal & Course Dashboard',
    badge: 'Full-Stack Web Development',
    image: 'assets/images/project-2.svg',
    description: 'A responsive institutional web portal engineered with modern semantic HTML5, CSS3, and JavaScript backed by a structured database. Allows students and faculty to track course registration, attendance rates, and assignment feedback seamlessly.',
    highlights: [
      'Clean, accessible responsive UI crafted with semantic HTML5 and modern CSS Grid/Flexbox.',
      'Role-based dashboard navigation for students and department professors.',
      'Interactive attendance analytics and dynamic grade calculation widgets.',
      'Cross-device verified across mobile phones, tablets, and high-resolution monitors.'
    ],
    techStack: ['HTML5', 'CSS3', 'JavaScript', 'SQL Database', 'REST API'],
    liveUrl: '#',
    githubUrl: 'https://github.com/bonm26119-boop'
  },
  'project-3': {
    title: 'Cloud Infrastructure Auto-Backup Tool',
    badge: 'Software Engineering & Automation',
    image: 'assets/images/project-3.svg',
    description: 'An automated IT backup utility written in Python that archives server directories, code repositories, and local database dumps to secure cloud storage buckets with AES-256 client-side encryption.',
    highlights: [
      'Automated scheduled backup tasks using configurable cron jobs and Python subprocesses.',
      'Client-side AES-256 file encryption prior to network transmission.',
      'Webhook notification triggers sent to Slack/Discord channels upon backup status.',
      'Incremental file differencing to optimize network bandwidth and cloud storage costs.'
    ],
    techStack: ['Python', 'AWS S3', 'Boto3', 'Docker', 'Bash Scripting'],
    liveUrl: '#',
    githubUrl: 'https://github.com/bonm26119-boop'
  },
  'project-4': {
    title: 'Java Enterprise Order Processing Engine',
    badge: 'Software Engineering & Java',
    image: 'assets/images/project-4.svg',
    description: 'An object-oriented Java software application implementing scalable design patterns, inventory management, user authentication, and transaction handling with clean RESTful endpoints and a responsive HTML/CSS web frontend.',
    highlights: [
      'Structured with Object-Oriented Programming (OOP) principles and MVC architecture in Java.',
      'Comprehensive unit testing and transaction integrity validation.',
      'Responsive web client interface built with modern HTML5 and customized CSS styling.',
      'Containerized with Docker for rapid local deployment and consistent execution.'
    ],
    techStack: ['Java', 'Spring Boot', 'HTML5', 'CSS3', 'MySQL', 'Docker'],
    liveUrl: '#',
    githubUrl: 'https://github.com/bonm26119-boop'
  }
});

function initProjectModals() {
  const modalOverlay = document.getElementById('project-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const projectGrid = document.querySelector('.projects-grid');

  if (!modalOverlay || !projectGrid) return;

  projectGrid.addEventListener('click', (event) => {
    const detailButton = event.target.closest('.view-project-details');
    if (!detailButton || !projectGrid.contains(detailButton)) return;

    event.preventDefault();
    const data = projectData[detailButton.getAttribute('data-project')];
    if (!data) return;

    populateModal(data);
    modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  });

  // Close modal function
  function closeModal() {
    modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
  }

  // Close when clicking overlay backdrop
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
      closeModal();
    }
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
      closeModal();
    }
  });
}

async function loadPortfolioData() {
  const sections = [
    { table: 'projects', selector: '#projects', render: renderProjects },
    { table: 'future_projects', selector: '#future-projects', render: renderFutureProjects },
    { table: 'skills', selector: '#skills', render: renderSkills }
  ];

  await Promise.all(sections.map(async (section) => {
    try {
      const { data, error } = await getSupabaseClient()
        .from(section.table)
        .select('*')
        .order('id', { ascending: true });

      if (error) throw error;
      if (!data || !data.length) throw new Error(`The ${section.table} table returned no rows.`);
      section.render(data);
    } catch (error) {
      console.error(`Unable to load ${section.table} from Supabase.`, error);
      showDataLoadWarning(section.selector);
    }
  }));
}

function getSupabaseClient() {
  if (!supabaseClient) {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      throw new Error('Supabase client library did not load.');
    }
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  }
  return supabaseClient;
}

function showDataLoadWarning(sectionSelector) {
  const section = document.querySelector(sectionSelector);
  const header = section && section.querySelector('.section-header');
  if (!header || section.querySelector('.data-load-warning')) return;

  const warning = document.createElement('p');
  warning.className = 'form-status-alert error data-load-warning';
  warning.setAttribute('role', 'alert');
  warning.textContent = 'Live data could not be loaded. Showing the included portfolio content instead.';
  header.after(warning);
}

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = text;
  return element;
}

function createIcon(className) {
  const icon = document.createElement('i');
  icon.className = className;
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function safeResourceUrl(value) {
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '#';
  } catch {
    return '#';
  }
}

function appendTags(container, values, className) {
  (Array.isArray(values) ? values : []).forEach((value) => {
    container.appendChild(createTextElement('span', className, value));
  });
}

function renderProjects(rows) {
  const grid = document.querySelector('#projects .projects-grid');
  if (!grid) return;

  grid.replaceChildren();
  rows.forEach((row) => {
    projectData[row.slug] = {
      title: row.details_title,
      badge: row.details_badge,
      image: safeResourceUrl(row.image_path),
      description: row.details_description,
      highlights: row.highlights,
      techStack: row.details_technologies,
      liveUrl: safeResourceUrl(row.live_url),
      githubUrl: safeResourceUrl(row.github_url)
    };

    const card = createTextElement('article', 'project-card reveal');
    card.dataset.category = row.category;
    const thumbnail = createTextElement('div', 'project-thumbnail-wrapper');
    const image = createTextElement('img', 'project-thumbnail-img');
    image.src = safeResourceUrl(row.image_path);
    image.alt = `${row.title} Preview`;
    image.width = 600;
    image.height = 380;
    thumbnail.append(image, createTextElement('span', 'project-badge', row.badge));

    const body = createTextElement('div', 'project-card-body');
    body.append(
      createTextElement('h3', 'project-title', row.title),
      createTextElement('p', 'project-summary', row.summary)
    );
    const tags = createTextElement('div', 'project-tech-tags');
    appendTags(tags, row.technologies, 'tech-tag');
    const actions = createTextElement('div', 'project-actions');
    const detailsButton = createTextElement('button', 'btn btn-sm btn-secondary btn-card view-project-details');
    detailsButton.type = 'button';
    detailsButton.dataset.project = row.slug;
    detailsButton.append(createIcon('fa-solid fa-circle-info'), createTextElement('span', '', 'Details'));

    const codeLink = createTextElement('a', 'btn btn-sm btn-outline btn-card');
    codeLink.href = safeResourceUrl(row.github_url);
    codeLink.target = '_blank';
    codeLink.rel = 'noopener noreferrer';
    codeLink.append(createIcon('fa-brands fa-github'), createTextElement('span', '', 'Code'));

    actions.append(detailsButton, codeLink);
    body.append(tags, actions);
    card.append(thumbnail, body);
    const activeFilter = document.querySelector('.filter-btn.active');
    if (activeFilter && activeFilter.dataset.filter !== 'all' && activeFilter.dataset.filter !== row.category) {
      card.classList.add('hide');
    }
    grid.appendChild(card);
  });
  observeRevealElements(grid);
}

function renderSkills(rows) {
  const grid = document.querySelector('#skills .skills-categories-grid');
  if (!grid) return;

  const categoryVisuals = {
    HTML5: { icon: 'fa-brands fa-html5', background: 'rgba(249, 115, 22, 0.12)', color: '#f97316' },
    CSS3: { icon: 'fa-brands fa-css3-alt', background: 'rgba(6, 182, 212, 0.12)', color: '#06b6d4' },
    Java: { icon: 'fa-brands fa-java', background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' }
  };
  const categories = new Map();
  rows.forEach((row) => {
    if (!categories.has(row.category)) categories.set(row.category, []);
    categories.get(row.category).push(row);
  });

  grid.replaceChildren();
  categories.forEach((skills, category) => {
    const visual = categoryVisuals[category] || {
      icon: 'fa-solid fa-code',
      background: 'rgba(99, 102, 241, 0.12)',
      color: '#6366f1'
    };
    const card = createTextElement('div', 'skill-category-card reveal');
    const header = createTextElement('div', 'category-header');
    const iconBox = createTextElement('div', 'category-icon-box');
    iconBox.style.background = visual.background;
    iconBox.style.color = visual.color;
    iconBox.appendChild(createIcon(visual.icon));
    const heading = document.createElement('div');
    heading.append(
      createTextElement('h3', 'category-title', category),
      createTextElement('p', '', skills[0].category_description)
    );
    heading.lastChild.style.fontSize = '0.8rem';
    heading.lastChild.style.color = 'var(--text-muted)';
    header.append(iconBox, heading);

    const skillList = createTextElement('div', 'skills-list');
    skills.forEach((skill) => {
      const percent = Math.max(0, Math.min(100, Number(skill.proficiency_percent) || 0));
      const item = createTextElement('div', 'skill-item');
      const itemHeader = createTextElement('div', 'skill-item-header');
      const name = createTextElement('span', 'skill-name-wrap', skill.skill_name);
      const percentage = createTextElement('span', 'skill-pct', `${percent}%`);
      itemHeader.append(name, percentage);

      const track = createTextElement('div', 'skill-progress-track');
      const fill = createTextElement('div', 'skill-progress-fill');
      fill.dataset.level = `${percent}%`;
      track.appendChild(fill);
      item.append(itemHeader, track);
      skillList.appendChild(item);
    });
    if (document.getElementById('skills').dataset.skillsVisible === 'true') {
      skillList.querySelectorAll('.skill-progress-fill[data-level]').forEach((fill) => {
        fill.style.width = fill.dataset.level;
      });
    }

    const techPills = createTextElement('div', 'tech-pills-cloud');
    appendTags(techPills, skills[0].tech_tags, 'tech-chip');
    card.append(header, skillList, techPills);
    grid.appendChild(card);
  });
  observeRevealElements(grid);
}

function renderFutureProjects(rows) {
  const grid = document.querySelector('#future-projects .future-projects-grid');
  if (!grid) return;

  const visuals = {
    'enterprise-campus-academic-suite': {
      icon: 'fa-brands fa-java',
      background: 'rgba(239, 68, 68, 0.12)',
      color: '#ef4444',
      statusClass: 'status-prototyping',
      gradient: 'linear-gradient(135deg, #ef4444, #f97316)'
    },
    'intelligent-code-review-study-assistant': {
      icon: 'fa-brands fa-python',
      background: 'rgba(56, 189, 248, 0.12)',
      color: '#38bdf8',
      statusClass: 'status-planning',
      gradient: 'linear-gradient(135deg, #38bdf8, #818cf8)'
    },
    'modular-it-content-platform-tech-blog': {
      icon: 'fa-solid fa-globe',
      background: 'rgba(6, 182, 212, 0.12)',
      color: '#06b6d4',
      statusClass: 'status-research',
      gradient: 'linear-gradient(135deg, #06b6d4, #10b981)'
    }
  };

  grid.replaceChildren();
  rows.forEach((row) => {
    const visual = visuals[row.slug] || {
      icon: 'fa-solid fa-code',
      background: 'rgba(99, 102, 241, 0.12)',
      color: '#6366f1',
      statusClass: 'status-planning',
      gradient: 'var(--gradient-primary)'
    };
    const percent = Math.max(0, Math.min(100, Number(row.progress_percent) || 0));
    const card = createTextElement('div', 'future-card reveal');
    const top = createTextElement('div', 'future-card-top');
    const iconWrap = createTextElement('div', 'future-icon-wrap');
    iconWrap.style.background = visual.background;
    iconWrap.style.color = visual.color;
    iconWrap.appendChild(createIcon(visual.icon));
    top.append(iconWrap, createTextElement('span', `future-status-pill ${visual.statusClass}`, row.status));

    const objectives = createTextElement('div', 'future-objectives');
    const objectiveTitle = createTextElement('h5', '', 'Key Engineering Goals:');
    const objectiveList = document.createElement('ul');
    (Array.isArray(row.objectives) ? row.objectives : []).forEach((objective) => {
      const item = document.createElement('li');
      item.append(createIcon('fa-solid fa-arrow-right'), document.createTextNode(` ${objective}`));
      objectiveList.appendChild(item);
    });
    objectives.append(objectiveTitle, objectiveList);

    const techTags = createTextElement('div', 'project-tech-tags');
    techTags.style.marginBottom = '1.2rem';
    appendTags(techTags, row.technologies, 'tech-tag');

    const progressSection = createTextElement('div', 'future-progress-section');
    const progressInfo = createTextElement('div', 'progress-info');
    progressInfo.append(
      createTextElement('span', '', `Phase: ${row.phase}`),
      createTextElement('span', '', `${percent}% Complete`)
    );
    const track = createTextElement('div', 'skill-progress-track');
    const fill = createTextElement('div', 'skill-progress-fill');
    fill.style.width = `${percent}%`;
    fill.style.background = visual.gradient;
    track.appendChild(fill);
    progressSection.append(progressInfo, track);

    card.append(
      top,
      createTextElement('h3', 'future-card-title', row.title),
      createTextElement('p', 'future-card-desc', row.description),
      objectives,
      techTags,
      progressSection
    );
    grid.appendChild(card);
  });
  observeRevealElements(grid);
}

function populateModal(data) {
  document.getElementById('modal-img').src = data.image;
  document.getElementById('modal-img').alt = data.title;
  document.getElementById('modal-title').textContent = data.title;
  document.getElementById('modal-badge').textContent = data.badge;
  document.getElementById('modal-desc').textContent = data.description;
  
  // Highlights list
  const highlightsContainer = document.getElementById('modal-highlights-list');
  highlightsContainer.replaceChildren();
  data.highlights.forEach(highlight => {
    const li = document.createElement('li');
    li.append(createIcon('fa-solid fa-circle-check'), createTextElement('span', '', highlight));
    highlightsContainer.appendChild(li);
  });

  // Tech tags
  const tagsContainer = document.getElementById('modal-tech-tags');
  tagsContainer.replaceChildren();
  appendTags(tagsContainer, data.techStack, 'tech-tag');

  // Links
  document.getElementById('modal-demo-btn').href = data.liveUrl;
  document.getElementById('modal-github-btn').href = data.githubUrl;
}

/* --------------------------------------------------------------------------
   9. CONTACT FORM SUBMISSION & VALIDATION
   -------------------------------------------------------------------------- */
function initContactForm() {
  const contactForm = document.getElementById('contact-form');
  const alertBox = document.getElementById('form-status-alert');
  const submitBtn = document.getElementById('submit-btn');

  if (!contactForm || !alertBox || !submitBtn) return;

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Gather form field values
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const subject = document.getElementById('subject').value.trim();
    const message = document.getElementById('message').value.trim();

    // Basic Validation
    if (!name || !email || !subject || !message) {
      showAlert(alertBox, 'error', 'Please fill in all required fields.');
      return;
    }

    if (!isValidEmail(email)) {
      showAlert(alertBox, 'error', 'Please provide a valid email address.');
      return;
    }

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.replaceChildren(createIcon('fa-solid fa-spinner fa-spin'), createTextElement('span', '', 'Sending Message...'));

    try {
      const { error } = await getSupabaseClient()
        .from('contact_messages')
        .insert({ name, email, subject, message });
      if (error) throw error;

      showAlert(alertBox, 'success', `Thank you, ${name}! Your message has been sent.`);
      contactForm.reset();
      setTimeout(() => {
        alertBox.style.display = 'none';
        alertBox.className = 'form-status-alert';
      }, 6000);
    } catch (error) {
      console.error('Unable to submit the contact message to Supabase.', error);
      showAlert(alertBox, 'error', 'Your message could not be sent. Please try again later.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }
  });
}

function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function showAlert(element, type, message) {
  element.className = `form-status-alert ${type}`;
  const icon = type === 'success' ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation';
  element.replaceChildren(createIcon(icon), createTextElement('span', '', message));
  element.style.display = 'flex';
}

/* --------------------------------------------------------------------------
   10. QUICK EMAIL CLIPBOARD COPY
   -------------------------------------------------------------------------- */
function initClipboardCopy() {
  const copyBtn = document.getElementById('copy-email-btn');
  const emailAddress = 'bonm26119@gmail.com';

  if (!copyBtn) return;

  copyBtn.addEventListener('click', () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(emailAddress).then(() => {
        showToast('Email copied to clipboard: ' + emailAddress);
      }).catch(() => {
        fallbackCopy(emailAddress);
      });
    } else {
      fallbackCopy(emailAddress);
    }
  });

  function fallbackCopy(text) {
    const tempInput = document.createElement('input');
    tempInput.value = text;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
    showToast('Email copied to clipboard: ' + text);
  }
}

function showToast(message) {
  let toast = document.getElementById('toast-notice');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast-notice';
    toast.className = 'toast-notice';
    document.body.appendChild(toast);
  }

  toast.innerHTML = `<i class="fa-solid fa-check"></i> ${message}`;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

/* --------------------------------------------------------------------------
   11. SCROLL-TO-TOP BUTTON
   -------------------------------------------------------------------------- */
function initBackToTop() {
  const backToTopBtn = document.getElementById('back-to-top');
  if (!backToTopBtn) return;

  window.addEventListener('scroll', () => {
    if (window.pageYOffset > 400) {
      backToTopBtn.classList.add('visible');
    } else {
      backToTopBtn.classList.remove('visible');
    }
  });

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });
}
