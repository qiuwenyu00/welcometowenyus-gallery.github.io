const root = document.documentElement;
const experience = document.querySelector(".experience");
const contentHeader = document.querySelector(".content-header");
const coverStage = document.querySelector(".cover-stage");
const bubbleTrigger = document.querySelector(".bubble-trigger");
const bubbleBurst = document.querySelector(".bubble-burst");
const coverNavToggle = document.querySelector(".cover-nav-toggle");
const coverNavMenu = document.querySelector(".cover-nav-menu");
const coverNavLinks = Array.from(document.querySelectorAll(".cover-nav-link"));
const contentLayer = document.querySelector(".content-layer");
const galleryShowcase = document.querySelector(".gallery-showcase");
const thankyouStage = document.querySelector(".thankyou-stage");
const thankyouBubbles = document.querySelector(".thankyou-bubbles");
const workDialog = document.querySelector(".work-dialog");
const workDialogClose = document.querySelector(".work-dialog-close");
const workDialogImage = document.querySelector(".work-dialog-image");
const workDialogTitle = document.querySelector(".work-dialog-title");
const workDialogMedium = document.querySelector(".work-dialog-medium");
const workDialogDescription = document.querySelector(".work-dialog-description");
const workDialogDownload = document.querySelector(".work-dialog-download");
const workDialogExtraWrap = document.querySelector(".work-dialog-extra-wrap");
const workDialogExtraImage = document.querySelector(".work-dialog-extra-image");
const showcaseCards = Array.from(document.querySelectorAll(".showcase-card"));
const thankyouChips = Array.from(document.querySelectorAll(".thankyou-chip"));
const bubblePopAudio = new Audio("./universfield-bubble-pop-07-487896.mp3");
const coverBubbleAudio = new Audio("./soundreality-pop-423717.mp3");
const thankyouOpenAudio = new Audio("./krnbeatz-bubble-in-water-422579.mp3");

let currentProgress = 0;
let targetProgress = 0;
let dragStartY = 0;
let dragStartProgress = 0;
let dragDistance = 0;
let isDragging = false;
let activePointerId = null;
let dragVelocity = 0;
let lastPointerY = 0;
let lastPointerTime = 0;
let bubbleParticles = [];
let thankyouBubbleTimer = null;
let thankyouBubbleActive = false;
let thankyouAudioPlayed = false;
let pointerDownY = 0;
let pointerMoved = false;
let lastFrameTime = performance.now();

const AUTO_PROGRESS_SPEED = 0.4;
const PARTICLE_TRIGGER_PROGRESS = 0.04;
const PARTICLE_SPREAD_END = 0.62;
const BUBBLE_FADE_START = 0.025;
const BUBBLE_FADE_END = 0.15;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

bubblePopAudio.preload = "auto";
bubblePopAudio.volume = 0.9;
coverBubbleAudio.preload = "auto";
coverBubbleAudio.volume = 0.9;
thankyouOpenAudio.preload = "auto";
thankyouOpenAudio.volume = 0.9;

function pageAtTop() {
  return window.scrollY <= 2;
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function setProgress(value) {
  const clamped = clamp(value, 0, 1);
  root.style.setProperty("--progress", clamped.toFixed(4));
  experience.dataset.state = clamped > 0.55 ? "open" : "closed";
  bubbleTrigger.setAttribute("aria-expanded", String(clamped > 0.55));
  bubbleTrigger.classList.toggle("is-idle", clamped < 0.015 && !bubbleParticles.length && !isDragging);
  document.body.style.overflowY = clamped >= 0.995 ? "auto" : "hidden";

  const shellStrength = 1 - clamp((clamped - BUBBLE_FADE_START) / (BUBBLE_FADE_END - BUBBLE_FADE_START), 0, 1);
  const shellScale = 0.52 + shellStrength * 0.48;
  const ringOpacity = shellStrength * 0.34;
  const ringScale = 0.58 + shellStrength * 0.42;

  root.style.setProperty("--bubble-shell-opacity", shellStrength.toFixed(3));
  root.style.setProperty("--bubble-shell-scale", shellScale.toFixed(3));
  root.style.setProperty("--bubble-ring-opacity", ringOpacity.toFixed(3));
  root.style.setProperty("--bubble-ring-scale", ringScale.toFixed(3));
}

function clearParticles() {
  bubbleParticles.forEach((particle) => particle.el.remove());
  bubbleParticles = [];
  bubbleTrigger.classList.toggle("is-idle", currentProgress < 0.015 && !isDragging);
}

function playBubblePopAudio() {
  bubblePopAudio.currentTime = 0;
  bubblePopAudio.play().catch(() => {});
}

function playCoverBubbleAudio() {
  coverBubbleAudio.currentTime = 0;
  coverBubbleAudio.play().catch(() => {});
}

function playThankyouOpenAudio() {
  thankyouOpenAudio.currentTime = 0;
  thankyouOpenAudio.play().catch(() => {});
}

function createParticles(strength) {
  if (bubbleParticles.length) {
    return;
  }

  playCoverBubbleAudio();
  bubbleTrigger.classList.add("is-bursting");
  bubbleTrigger.classList.remove("is-idle");
  clearParticles();

  const coverRect = coverStage.getBoundingClientRect();
  const rect = bubbleTrigger.getBoundingClientRect();
  const centerX = rect.left - coverRect.left + rect.width / 2;
  const centerY = rect.top - coverRect.top + rect.height / 2;
  const total = 16;

  for (let index = 0; index < total; index += 1) {
    const bubble = document.createElement("span");
    const angle = Math.random() * Math.PI * 2;
    const size = 12 + Math.random() * 20;
    const lateral = Math.cos(angle) * (34 + Math.random() * 120) * strength;
    const rise = (-140 - Math.random() * 280 - Math.abs(Math.sin(angle) * 30)) * strength;
    const scale = 0.76 + Math.random() * 0.48;
    const wobble = 3 + Math.random() * 9;
    const phase = Math.random() * Math.PI * 2;

    bubble.className = "burst-bubble";
    bubble.style.setProperty("--x", `${centerX}px`);
    bubble.style.setProperty("--y", `${centerY}px`);
    bubble.style.setProperty("--size", `${size}px`);
    bubble.style.width = `${size}px`;
    bubble.style.height = `${size}px`;
    bubbleBurst.appendChild(bubble);
    bubbleParticles.push({
      el: bubble,
      dx: lateral,
      dy: rise,
      scale,
      wobble,
      phase,
    });
  }

  window.setTimeout(() => {
    bubbleTrigger.classList.remove("is-bursting");
  }, 1450);
}

function ensureParticles(progress, velocity = 0) {
  if (progress <= PARTICLE_TRIGGER_PROGRESS || bubbleParticles.length) {
    return;
  }

  const strength = clamp(0.95 + Math.abs(velocity) * 0.3, 1, 1.6);
  createParticles(strength);
}

function updateTarget(nextProgress, velocity = 0) {
  targetProgress = clamp(nextProgress, 0, 1);
  ensureParticles(targetProgress, velocity);
}

function openCover() {
  createParticles(1.08);
  window.scrollTo({ top: 0, behavior: "auto" });
  targetProgress = 1;
}

function closeCover() {
  window.scrollTo({ top: 0, behavior: "smooth" });
  targetProgress = 0;
}

function setCoverNavOpen(isOpen) {
  if (!coverNavToggle || !coverNavMenu) {
    return;
  }

  coverNavToggle.setAttribute("aria-expanded", String(isOpen));
  coverNavMenu.hidden = !isOpen;
}

function jumpToSection(section) {
  if (section === "about") {
    openCover();
    window.setTimeout(() => {
      contentLayer?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 240);
    return;
  }

  if (section === "works") {
    openCover();
    window.setTimeout(() => {
      galleryShowcase?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 240);
    return;
  }

  if (section === "contact") {
    openCover();
    window.setTimeout(() => {
      thankyouStage?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 240);
  }
}

function openWorkDialog(card) {
  if (!workDialog) {
    return;
  }

  workDialogImage.src = card.dataset.workImage || "";
  workDialogImage.alt = card.dataset.workTitle || "Work image";
  workDialogTitle.textContent = card.dataset.workTitle || "";
  workDialogMedium.textContent = card.dataset.workMedium || "";
  workDialogDescription.textContent = card.dataset.workDescription || "";
  if (workDialogDownload) {
    workDialogDownload.href = card.dataset.workImage || "";
    workDialogDownload.setAttribute("download", (card.dataset.workTitle || "artwork").replace(/[\\/:*?\"<>|]+/g, "-"));
  }

  const extraImage = card.dataset.workExtraImage || "";
  if (extraImage && workDialogExtraWrap && workDialogExtraImage) {
    workDialogExtraImage.src = extraImage;
    workDialogExtraImage.alt = `${card.dataset.workTitle || "Work"} reference image`;
    workDialogExtraWrap.hidden = false;
  } else if (workDialogExtraWrap && workDialogExtraImage) {
    workDialogExtraImage.src = "";
    workDialogExtraImage.alt = "";
    workDialogExtraWrap.hidden = true;
  }

  if (typeof workDialog.showModal === "function") {
    workDialog.showModal();
  }
}

function closeWorkDialog() {
  if (workDialog?.open) {
    workDialog.close();
  }
}

function spawnThankyouBubble() {
  if (!thankyouBubbles || !thankyouBubbleActive) {
    return;
  }

  const bubble = document.createElement("span");
  const size = 6 + Math.random() * 16;
  const x = `${4 + Math.random() * 92}%`;
  const drift = `${-30 + Math.random() * 60}px`;
  const duration = `${4.8 + Math.random() * 3.8}s`;

  bubble.className = "thankyou-bubble";
  bubble.style.setProperty("--bubble-size", `${size.toFixed(2)}px`);
  bubble.style.setProperty("--bubble-x", x);
  bubble.style.setProperty("--bubble-drift", drift);
  bubble.style.setProperty("--bubble-duration", duration);
  thankyouBubbles.appendChild(bubble);

  window.setTimeout(() => {
    bubble.remove();
  }, (parseFloat(duration) + 0.2) * 1000);
}

function startThankyouBubbles() {
  if (thankyouBubbleActive || !thankyouBubbles) {
    return;
  }

  thankyouBubbleActive = true;

  const tick = () => {
    if (!thankyouBubbleActive) {
      return;
    }

    const batch = 2 + Math.floor(Math.random() * 4);
    for (let index = 0; index < batch; index += 1) {
      spawnThankyouBubble();
    }

    thankyouBubbleTimer = window.setTimeout(tick, 180 + Math.random() * 180);
  };

  tick();
}

function stopThankyouBubbles() {
  thankyouBubbleActive = false;

  if (thankyouBubbleTimer) {
    window.clearTimeout(thankyouBubbleTimer);
    thankyouBubbleTimer = null;
  }

  thankyouBubbles?.replaceChildren();
}

function animate() {
  const now = performance.now();
  const deltaTime = Math.min((now - lastFrameTime) / 1000, 0.05);
  lastFrameTime = now;

  if (isDragging) {
    currentProgress = targetProgress;
  } else {
    const difference = targetProgress - currentProgress;
    const step = AUTO_PROGRESS_SPEED * deltaTime;

    if (Math.abs(difference) <= step) {
      currentProgress = targetProgress;
    } else {
      currentProgress += Math.sign(difference) * step;
    }
  }

  setProgress(currentProgress);

  if (bubbleParticles.length) {
    const spread = easeOutCubic(
      clamp((currentProgress - PARTICLE_TRIGGER_PROGRESS) / (PARTICLE_SPREAD_END - PARTICLE_TRIGGER_PROGRESS), 0, 1)
    );

    bubbleParticles.forEach((particle) => {
      const wobble = Math.sin(performance.now() * 0.0012 + particle.phase) * particle.wobble * spread;
      const x = particle.dx * spread + wobble;
      const y = particle.dy * spread;
      const scale = 0.12 + spread * particle.scale;
      const opacity = clamp(spread * 0.96, 0, 0.94);

      particle.el.style.transform = `translate(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px)) scale(${scale.toFixed(3)})`;
      particle.el.style.opacity = opacity.toFixed(3);
    });

    if (currentProgress <= 0.01 && targetProgress === 0) {
      clearParticles();
    }
  }

  requestAnimationFrame(animate);
}

function onPointerDown(event) {
  const dragZone = event.target.closest("[data-drag-zone]");
  const canCloseFromTop = pageAtTop() && targetProgress > 0.92;

  if (!dragZone && !canCloseFromTop) {
    return;
  }

  if (
    dragZone?.dataset.dragZone !== "cover" &&
    dragZone?.dataset.dragZone !== "bubble" &&
    !(dragZone?.dataset.dragZone === "content-top" && canCloseFromTop)
  ) {
    return;
  }

  activePointerId = event.pointerId;
  pointerDownY = event.clientY;
  pointerMoved = false;
  dragVelocity = 0;
  dragStartY = event.clientY;
  dragStartProgress = currentProgress;
  targetProgress = currentProgress;
  dragDistance = window.innerHeight * 0.72;
  lastPointerY = event.clientY;
  lastPointerTime = event.timeStamp;
}

function onPointerMove(event) {
  if (event.pointerId !== activePointerId) {
    return;
  }

  const totalMove = Math.abs(event.clientY - pointerDownY);

  if (!isDragging && totalMove > 8) {
    isDragging = true;
    pointerMoved = true;
  }

  if (!isDragging) {
    return;
  }

  const elapsed = Math.max(event.timeStamp - lastPointerTime, 1);
  dragVelocity = (lastPointerY - event.clientY) / elapsed;
  lastPointerY = event.clientY;
  lastPointerTime = event.timeStamp;

  const delta = dragStartY - event.clientY;
  const next = dragStartProgress + delta / dragDistance;
  updateTarget(next, dragVelocity);
}

function onPointerUp(event) {
  if (event.pointerId !== activePointerId) {
    return;
  }

  if (!isDragging) {
    activePointerId = null;
    pointerMoved = false;
    return;
  }

  isDragging = false;
  activePointerId = null;
  dragVelocity = 0;
  pointerMoved = false;

  if (targetProgress > 0.48) {
    targetProgress = 1;
  } else {
    targetProgress = 0;
  }
}

coverStage.addEventListener("pointerdown", onPointerDown);
bubbleTrigger.addEventListener("pointerdown", onPointerDown);
contentHeader.addEventListener("pointerdown", onPointerDown);
window.addEventListener("pointermove", onPointerMove);
window.addEventListener("pointerup", onPointerUp);
window.addEventListener("pointercancel", onPointerUp);

window.addEventListener(
  "wheel",
  (event) => {
    const canControlCover = targetProgress < 1 || pageAtTop();

    if (!canControlCover) {
      return;
    }

    event.preventDefault();
    updateTarget(targetProgress + event.deltaY * 0.00065, event.deltaY * 0.0065);

    if (Math.abs(targetProgress - 1) < 0.001 && event.deltaY > 0) {
      window.scrollBy({ top: event.deltaY * 0.9, behavior: "auto" });
    }
  },
  { passive: false }
);

bubbleTrigger.addEventListener("click", () => {
  if (pointerMoved) {
    return;
  }

  if (targetProgress > 0.96 && pageAtTop()) {
    closeCover();
  } else if (targetProgress < 0.96) {
    openCover();
  }
});

coverNavToggle?.addEventListener("click", () => {
  const expanded = coverNavToggle.getAttribute("aria-expanded") === "true";
  playBubblePopAudio();
  setCoverNavOpen(!expanded);
});

coverNavLinks.forEach((link) => {
  link.addEventListener("click", () => {
    playBubblePopAudio();
    setCoverNavOpen(false);
    jumpToSection(link.dataset.jumpTarget || "");
  });
});

thankyouChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    playBubblePopAudio();
  });
});

window.addEventListener("scroll", () => {
  if (!pageAtTop() && targetProgress < 1) {
    targetProgress = 1;
  }

  if (thankyouStage) {
    const rect = thankyouStage.getBoundingClientRect();
    const visibleHeight = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
    const isVisible = visibleHeight > window.innerHeight * 0.38;

    if (isVisible) {
      if (!thankyouAudioPlayed) {
        playThankyouOpenAudio();
        thankyouAudioPlayed = true;
      }
      startThankyouBubbles();
    } else {
      thankyouAudioPlayed = false;
      stopThankyouBubbles();
    }
  }
});

window.addEventListener("click", (event) => {
  if (!coverNavToggle || !coverNavMenu) {
    return;
  }

  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (!target.closest(".cover-nav")) {
    setCoverNavOpen(false);
  }
});

showcaseCards.forEach((card) => {
  card.addEventListener("click", () => {
    openWorkDialog(card);
  });
});

workDialogClose?.addEventListener("click", closeWorkDialog);

workDialog?.addEventListener("click", (event) => {
  const rect = workDialog.getBoundingClientRect();
  const inside =
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom;

  if (!inside) {
    closeWorkDialog();
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeWorkDialog();
  }
});

setProgress(0);
setCoverNavOpen(false);
stopThankyouBubbles();
requestAnimationFrame(animate);
