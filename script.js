// 1. Mouse Position Tracking (Used for Custom Cursor + Interactive Wave Bending)
const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, active: false };
const smoothMouse = { x: mouse.x, y: mouse.y };

// Create custom cursor elements dynamically
const cursorDot = document.createElement('div');
cursorDot.className = 'cursor-dot';
const cursorGlow = document.createElement('div');
cursorGlow.className = 'cursor-glow';
document.body.appendChild(cursorGlow);
document.body.appendChild(cursorDot);

window.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.active = true;
  cursorDot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
}, { passive: true });

// Expand cursor dot when hovering interactive buttons/links/cards
document.querySelectorAll('a, button, .skill-card, .project-card, input, textarea').forEach((el) => {
  el.addEventListener('mouseenter', () => cursorDot.classList.add('hovering'));
  el.addEventListener('mouseleave', () => cursorDot.classList.remove('hovering'));
});

// 2. Optimized Purple & Magenta Ribbon Wave Background + Mouse Repulsion
const canvas = document.getElementById('waveCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

let width, height, gradient;
let time = 0;
let speedMultiplier = 1;

function resizeCanvas() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;

  // Pre-calculate gradient only on resize (saves huge CPU/GPU work every frame)
  gradient = ctx.createLinearGradient(0, height, width, 0);
  gradient.addColorStop(0, '#ec4899');
  gradient.addColorStop(0.5, '#9333ea');
  gradient.addColorStop(1, '#4c1d95');
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function drawRibbonWave() {
  // Smoothly interpolate trailing cursor glow
  smoothMouse.x += (mouse.x - smoothMouse.x) * 0.14;
  smoothMouse.y += (mouse.y - smoothMouse.y) * 0.14;
  cursorGlow.style.transform = `translate3d(${smoothMouse.x}px, ${smoothMouse.y}px, 0)`;

  // Opaque background fill is much faster than clearRect + alpha compositing
  ctx.fillStyle = '#0d0e12';
  ctx.fillRect(0, 0, width, height);

  const lineCount = 30;
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 1.15;

  for (let i = 0; i < lineCount; i++) {
    ctx.beginPath();
    const offset = i * 5.8;
    ctx.globalAlpha = 0.25 + (i / lineCount) * 0.48;

    for (let x = -40; x <= width + 40; x += 22) {
      const progress = x / width;
      const baseLine = height * (0.95 - progress * 0.78);

      const wave1 = Math.sin(x * 0.0045 + time + i * 0.07) * (55 + i * 1.3);
      const wave2 = Math.cos(x * 0.0025 - time * 0.7 + i * 0.04) * 35;

      let y = baseLine + wave1 + wave2 - offset * 0.4;

      // Interactive Mouse Wave Bend: waves smoothly part around your cursor
      if (mouse.active) {
        const dx = x - smoothMouse.x;
        const dy = y - smoothMouse.y;
        const distSq = dx * dx + dy * dy;
        const radius = 210;
        if (distSq < radius * radius) {
          const force = (1 - Math.sqrt(distSq) / radius) * 48;
          y += dy >= 0 ? force : -force;
        }
      }

      if (x === -40) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  time += 0.012 * speedMultiplier;
  requestAnimationFrame(drawRibbonWave);
}
requestAnimationFrame(drawRibbonWave);

document.getElementById('waveBoostBtn').addEventListener('click', () => {
  speedMultiplier = speedMultiplier === 1 ? 2.5 : 1;
});

// 3. Zero-Lag Scroll Handling via IntersectionObserver + Passive Scroll
const navbar = document.getElementById('navbar');
const navLinks = document.querySelectorAll('.nav-link');

// Smooth reveal for sections & skill bars without calculating layout on scroll
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');

      // Trigger skill progress bars inside this section if present
      entry.target.querySelectorAll('.progress').forEach((bar) => {
        bar.style.width = bar.getAttribute('data-width');
      });

      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.14 });

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// Active navbar link highlighting via IntersectionObserver
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute('id');
      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
      });
    }
  });
}, { rootMargin: '-40% 0px -50% 0px' });

document.querySelectorAll('section').forEach((sec) => sectionObserver.observe(sec));

// Lightweight passive navbar scroll toggle
let scrollTicking = false;
window.addEventListener('scroll', () => {
  if (!scrollTicking) {
    requestAnimationFrame(() => {
      navbar.classList.toggle('scrolled', window.scrollY > 40);
      scrollTicking = false;
    });
    scrollTicking = true;
  }
}, { passive: true });

// 4. Smooth Anchor Click Scrolling
navLinks.forEach((link) => {
  link.addEventListener('click', (e) => {
    const targetId = link.getAttribute('href');
    if (targetId.startsWith('#')) {
      e.preventDefault();
      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });
});

// 5. Select Animation (Skill Card Selection + Project Filter Selection)
const skillCards = document.querySelectorAll('.skill-card');
skillCards.forEach((card) => {
  card.addEventListener('click', () => {
    skillCards.forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
  });
});

const filterBtns = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    const filter = btn.getAttribute('data-filter');
    projectCards.forEach((card) => {
      const category = card.getAttribute('data-category');
      card.classList.toggle('hide', !(filter === 'all' || filter === category));
    });
  });
});

// 6. Click Ripple Animation
document.querySelectorAll('.ripple-target').forEach((el) => {
  el.addEventListener('click', function (e) {
    const circle = document.createElement('span');
    const diameter = Math.max(this.clientWidth, this.clientHeight);
    const radius = diameter / 2;
    const rect = this.getBoundingClientRect();

    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${e.clientX - rect.left - radius}px`;
    circle.style.top = `${e.clientY - rect.top - radius}px`;
    circle.classList.add('ripple');

    const existingRipple = this.querySelector('.ripple');
    if (existingRipple) existingRipple.remove();

    this.appendChild(circle);
  });
});

// 7. Contact Form Submission Feedback
document.getElementById('contactForm').addEventListener('submit', (e) => {
  e.preventDefault();
  document.getElementById('formStatus').textContent = 'Thanks! Your message has been sent to Fiker Mersha.';
  e.target.reset();
});