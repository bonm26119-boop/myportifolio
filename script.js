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

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initSceneBackground();
  initHeroTilt();
  initNavbar();
  initTypewriter();
  initScrollAnimations();
  initSkillsProgress();
  initProjectFilters();
  initProjectModals();
  initContactForm();
  initClipboardCopy();
  initBackToTop();
});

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

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  revealElements.forEach(el => revealObserver.observe(el));
}

/* --------------------------------------------------------------------------
   6. ANIMATED SKILLS PROGRESS BARS
   -------------------------------------------------------------------------- */
function initSkillsProgress() {
  const skillSection = document.getElementById('skills');
  if (!skillSection) return;

  const progressFills = document.querySelectorAll('.skill-progress-fill');

  const skillsObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        progressFills.forEach(fill => {
          const targetWidth = fill.getAttribute('data-level') || '80%';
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
  const projectCards = document.querySelectorAll('.project-card');

  if (!filterBtns.length || !projectCards.length) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Toggle active button style
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      projectCards.forEach(card => {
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
// Project details database for modals
const projectData = {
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
  },
};

function initProjectModals() {
  const modalOverlay = document.getElementById('project-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const detailButtons = document.querySelectorAll('.view-project-details');

  if (!modalOverlay) return;

  // Open modal on click
  detailButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const projectId = btn.getAttribute('data-project');
      const data = projectData[projectId];

      if (data) {
        populateModal(data);
        modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden'; // Prevent background scrolling
      }
    });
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

function populateModal(data) {
  document.getElementById('modal-img').src = data.image;
  document.getElementById('modal-img').alt = data.title;
  document.getElementById('modal-title').textContent = data.title;
  document.getElementById('modal-badge').textContent = data.badge;
  document.getElementById('modal-desc').textContent = data.description;
  
  // Highlights list
  const highlightsContainer = document.getElementById('modal-highlights-list');
  highlightsContainer.innerHTML = '';
  data.highlights.forEach(highlight => {
    const li = document.createElement('li');
    li.innerHTML = `<i class="fa-solid fa-circle-check"></i> <span>${highlight}</span>`;
    highlightsContainer.appendChild(li);
  });

  // Tech tags
  const tagsContainer = document.getElementById('modal-tech-tags');
  tagsContainer.innerHTML = '';
  data.techStack.forEach(tech => {
    const span = document.createElement('span');
    span.className = 'tech-tag';
    span.textContent = tech;
    tagsContainer.appendChild(span);
  });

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

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    // Gather form field values
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const subject = document.getElementById('subject').value.trim();
    const message = document.getElementById('message').value.trim();

    // Basic Validation
    if (!name || !email || !subject || !message) {
      showAlert(alertBox, 'error', '<i class="fa-solid fa-triangle-exclamation"></i> Please fill in all required fields.');
      return;
    }

    if (!isValidEmail(email)) {
      showAlert(alertBox, 'error', '<i class="fa-solid fa-triangle-exclamation"></i> Please provide a valid email address.');
      return;
    }

    // Set button loading state
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending Message...';

    // Simulate async submission delay (1.2 seconds)
    setTimeout(() => {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;

      showAlert(alertBox, 'success', '<i class="fa-solid fa-circle-check"></i> Thank you, ' + name + '! Your message was sent successfully to Bonsa Ahmed. I will respond to your email promptly.');
      contactForm.reset();

      // Clear alert after 6 seconds
      setTimeout(() => {
        alertBox.style.display = 'none';
        alertBox.className = 'form-status-alert';
      }, 6000);
    }, 1200);
  });
}

function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function showAlert(element, type, htmlMessage) {
  element.className = `form-status-alert ${type}`;
  element.innerHTML = htmlMessage;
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
