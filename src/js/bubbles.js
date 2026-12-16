// 404 page: bubbles dodge the mouse and pop when clicked or tapped.
// Purely decorative: the bubbles are aria-hidden and never block the content.
(function () {
  const section = document.querySelector(".not-found");
  if (!section) return;

  const bubbles = [...section.querySelectorAll(".bubble")];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RESPAWN_MS = 3000;
  const PARTICLES = 8;

  // ─── Pop ──────────────────────────────────────────────────────────────────────

  section.addEventListener("pointerdown", (event) => {
    const bubble = event.target.closest(".bubble");
    if (!bubble || bubble.dataset.state) return;

    if (!reduceMotion) burst(bubble);

    // Fade and grow away, then disappear and come back a few seconds later.
    bubble.dataset.state = "popped";
    setTimeout(() => {
      bubble.dataset.state = "gone";
      bubble.style.removeProperty("--flee-x");
      bubble.style.removeProperty("--flee-y");
    }, 250);
    setTimeout(() => {
      delete bubble.dataset.state;
    }, RESPAWN_MS);
  });

  // Small dots in the bubble's color that fly out from its center.
  function burst(bubble) {
    const sectionRect = section.getBoundingClientRect();
    const rect = bubble.getBoundingClientRect();
    const x = rect.left + rect.width / 2 - sectionRect.left;
    const y = rect.top + rect.height / 2 - sectionRect.top;
    const distance = Math.max(rect.width * 0.75, 24);
    const color = getComputedStyle(bubble).backgroundColor;

    for (let i = 0; i < PARTICLES; i++) {
      const angle = (i / PARTICLES) * Math.PI * 2 + Math.random() * 0.4;
      const particle = document.createElement("span");
      particle.className = "bubble-particle";
      particle.setAttribute("aria-hidden", "true");
      particle.style.left = `${x}px`;
      particle.style.top = `${y}px`;
      particle.style.background = color;
      particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
      particle.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
      particle.addEventListener("animationend", () => particle.remove(), { once: true });
      section.append(particle);
    }
  }

  // ─── Flee ─────────────────────────────────────────────────────────────────────
  // Only with a mouse or trackpad (no hover on touch screens) and when motion is welcome.

  if (reduceMotion || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const RANGE = 140; // px around a bubble's edge where it starts to dodge

  // Bubble centers relative to the section. offsetLeft/offsetTop ignore transforms,
  // so these are the resting positions. Measured once, and again on resize, so the
  // pointermove handler never has to read layout.
  let centers = [];
  let sectionTop = 0;
  let sectionLeft = 0;

  function measure() {
    const rect = section.getBoundingClientRect();
    sectionTop = rect.top + scrollY;
    sectionLeft = rect.left + scrollX;
    centers = bubbles.map((el) => {
      const radius = el.offsetWidth / 2;
      return {
        el,
        radius,
        x: el.offsetLeft + radius,
        y: el.offsetTop + radius,
        // Dodge by part of its own size, so a quick click can still catch it.
        maxPush: Math.max(radius * 0.9, 18),
      };
    });
  }

  measure();
  new ResizeObserver(measure).observe(section);

  let pointerX = null;
  let pointerY = null;
  let frameQueued = false;

  function queueUpdate() {
    if (frameQueued) return;
    frameQueued = true;
    requestAnimationFrame(update);
  }

  section.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    pointerX = event.pageX - sectionLeft;
    pointerY = event.pageY - sectionTop;
    queueUpdate();
  });

  section.addEventListener("pointerleave", () => {
    pointerX = pointerY = null;
    queueUpdate();
  });

  function update() {
    frameQueued = false;

    for (const bubble of centers) {
      let pushX = 0;
      let pushY = 0;

      if (pointerX !== null && !bubble.el.dataset.state) {
        const dx = bubble.x - pointerX;
        const dy = bubble.y - pointerY;
        const distance = Math.hypot(dx, dy) || 1;
        const reach = bubble.radius + RANGE;

        if (distance < reach) {
          const strength = 1 - distance / reach;
          pushX = (dx / distance) * strength * bubble.maxPush;
          pushY = (dy / distance) * strength * bubble.maxPush;
        }
      }

      // Only write when the value changes (reading inline style doesn't touch layout)
      const x = `${Math.round(pushX)}px`;
      const y = `${Math.round(pushY)}px`;
      const style = bubble.el.style;
      if (style.getPropertyValue("--flee-x") === x && style.getPropertyValue("--flee-y") === y) continue;

      style.setProperty("--flee-x", x);
      style.setProperty("--flee-y", y);
    }
  }
})();
