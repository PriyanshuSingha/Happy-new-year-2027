import gsap from 'gsap';

/**
 * Splits elements marked with [data-split="chars"] into span.char units
 * while preserving <br> tags and spaces cleanly.
 */
export function splitAllText(root = document) {
  const nodes = root.querySelectorAll('[data-split="chars"]');
  nodes.forEach((el) => {
    if (el.dataset.splitted === 'true') return;
    el.dataset.splitted = 'true';
    const rawHTML = el.innerHTML;
    const lines = rawHTML.split(/<br\s*\/?>/i);
    el.innerHTML = '';

    lines.forEach((line, lineIdx) => {
      const text = line.replace(/\s+/g, ' ').trim();
      const lineWrap = document.createElement('span');
      lineWrap.style.display = 'inline-block';

      const words = text.split(' ');
      words.forEach((word, wordIdx) => {
        const wordWrap = document.createElement('span');
        wordWrap.style.display = 'inline-block';
        wordWrap.style.whiteSpace = 'nowrap';

        Array.from(word).forEach((ch) => {
          const span = document.createElement('span');
          span.className = 'char';
          span.textContent = ch;
          wordWrap.appendChild(span);
        });

        lineWrap.appendChild(wordWrap);
        if (wordIdx < words.length - 1) {
          const space = document.createElement('span');
          space.innerHTML = '&nbsp;';
          space.style.display = 'inline-block';
          lineWrap.appendChild(space);
        }
      });

      el.appendChild(lineWrap);
      if (lineIdx < lines.length - 1) {
        el.appendChild(document.createElement('br'));
      }
    });
  });
}

/**
 * Animates a line's characters in with Hollywood blur-to-crisp drift.
 */
export function animateCharsIn(selector, opts = {}) {
  const {
    delay = 0,
    duration = 0.9,
    stagger = 0.032,
    y = 18,
  } = opts;
  const chars = typeof selector === 'string'
    ? document.querySelectorAll(`${selector} .char`)
    : selector.querySelectorAll('.char');
  if (!chars.length) return;

  gsap.killTweensOf(chars);
  gsap.fromTo(
    chars,
    {
      opacity: 0,
      y,
      filter: 'blur(8px)',
      scale: 0.96,
    },
    {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      scale: 1,
      duration,
      stagger: { each: stagger, from: 'start' },
      delay,
      ease: 'power3.out',
      overwrite: true,
    }
  );
}

/**
 * Animates a scene container smoothly in/out.
 */
export function showSceneOverlay(el, duration = 0.6) {
  if (!el) return;
  gsap.killTweensOf(el);
  el.classList.add('is-visible');
  gsap.to(el, { opacity: 1, duration, ease: 'power2.out' });
}

export function hideSceneOverlay(el, duration = 0.7) {
  if (!el) return;
  gsap.killTweensOf(el);
  gsap.to(el, {
    opacity: 0,
    duration,
    ease: 'power2.inOut',
    onComplete: () => {
      el.classList.remove('is-visible');
    },
  });
}
