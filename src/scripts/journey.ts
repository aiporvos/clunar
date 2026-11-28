// La home como un solo recorrido: después de las 7 escenas (world.ts) siguen los capítulos.
// Todo el estado "final" vive en el HTML/CSS: si no hay JS o el usuario pidió menos movimiento,
// cada capítulo se ve completo y estático. GSAP solo agrega el camino hacia ese estado.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function initJourney() {
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add(
    {
      desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
      mobile: '(max-width: 1023px) and (prefers-reduced-motion: no-preference)',
    },
    (ctx) => {
      const { desktop, mobile } = ctx.conditions as { desktop: boolean; mobile: boolean };
      if (!desktop && !mobile) return;
      const cleanups: Array<() => void> = [];
      reveals();
      cleanups.push(metodo(desktop));
      quien(desktop);
      cleanups.push(arquitecturas(desktop));
      biblioteca();
      paraQuien(desktop);
      avion(desktop);
      return () => cleanups.forEach((fn) => fn());
    },
  );

  // Capítulo activo en Para quién: también con movimiento reducido (es solo un cambio de color).
  $$('[data-pq-item]').forEach((item) =>
    ScrollTrigger.create({ trigger: item, start: 'top 55%', end: 'bottom 55%', toggleClass: { targets: item, className: 'is-active' } }),
  );

  rail();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}

function reveals() {
  $$('[data-j-reveal]').forEach((el) =>
    gsap.from(el, { y: 36, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' } }),
  );
}

// 02 · Método: la sección se fija y el scroll pasa por los 4 pasos.
function metodo(desktop: boolean) {
  const sec = $('[data-metodo]');
  if (!sec || !desktop) return () => {};
  const steps = $$('[data-metodo-step]', sec);
  const imgs = $$('[data-metodo-img]', sec);
  const bars = $$('[data-metodo-bar]', sec);
  const chip = $('[data-metodo-chip]', sec);
  const labels = steps.map((s) => `${$('.metodo-n', s)?.textContent ?? ''} · ${$('h3', s)?.textContent ?? ''}`);
  sec.classList.add('is-pinned');
  let cur = -1;
  const set = (i: number) => {
    if (i === cur) return;
    cur = i;
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    imgs.forEach((img, k) => img.classList.toggle('is-active', k === i));
    if (chip) chip.textContent = labels[i];
  };
  set(0);
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: () => `+=${window.innerHeight * 1.2}`,
    pin: true,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => {
      const p = self.progress * steps.length;
      set(Math.min(steps.length - 1, Math.floor(p)));
      bars.forEach((b, k) => (b.style.transform = `scaleX(${clamp01(p - k)})`));
    },
  });
  return () => {
    sec.classList.remove('is-pinned');
    bars.forEach((b) => (b.style.transform = ''));
  };
}

// 03 · Quién soy: la cámara se aleja de la maqueta y aparece él.
function quien(desktop: boolean) {
  const frame = $('[data-quien-frame]');
  if (!frame) return;
  gsap.fromTo($('[data-quien-maqueta]', frame), { scale: 1.4 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom 35%', scrub: true } });
  gsap.fromTo(
    $('[data-quien-face]', frame),
    { yPercent: 40, opacity: 0 },
    { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: frame, start: desktop ? 'top 80%' : 'top 90%', end: 'center 55%', scrub: true } },
  );
  gsap.from($('[data-quien-tag]', frame), { y: -20, opacity: 0, duration: 0.8, ease: 'back.out(2)', scrollTrigger: { trigger: frame, start: 'top 60%' } });
  const pills = $$('[data-quien-pill]');
  if (pills.length)
    gsap.from(pills, { y: 18, opacity: 0, duration: 0.6, stagger: 0.045, ease: 'back.out(2)', scrollTrigger: { trigger: pills[0].parentElement, start: 'top 88%' } });
}

// Dibuja el flujo de datos de una tarjeta (línea + paquete + nodos que se encienden).
function flujo(card: HTMLElement) {
  const line = $<SVGPathElement>('[data-arq-line]', card)!;
  const packet = $<SVGCircleElement>('[data-arq-packet]', card)!;
  const nodes = $$('[data-arq-node]', card);
  const len = line.getTotalLength();
  const o = { t: 0 };
  const upd = () => {
    line.style.strokeDashoffset = String(1 - o.t);
    const pt = line.getPointAtLength(o.t * len);
    packet.setAttribute('cx', pt.x.toFixed(1));
    packet.setAttribute('cy', pt.y.toFixed(1));
    packet.style.opacity = o.t > 0.002 ? '1' : '0';
    nodes.forEach((n, k) => n.classList.toggle('is-on', o.t > 0.002 && o.t >= k / (nodes.length - 1) - 0.002));
  };
  upd();
  const reset = () => {
    line.style.strokeDashoffset = '';
    packet.style.opacity = '';
    nodes.forEach((n) => n.classList.add('is-on'));
  };
  return { o, upd, reset };
}

// 05 · Arquitecturas: tarjetas apiladas; cada una entra sobre la anterior y dibuja su flujo.
function arquitecturas(desktop: boolean) {
  const sec = $('[data-arq]');
  if (!sec) return () => {};
  const cards = $$('[data-arq-card]', sec);
  const flows = cards.map(flujo);
  if (desktop) {
    sec.classList.add('is-pinned');
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: $('[data-arq-stage]', sec),
        start: 'top top',
        end: () => `+=${window.innerHeight * 2}`,
        pin: true,
        scrub: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });
    cards.forEach((card, i) => {
      if (i > 0) {
        tl.fromTo(card, { yPercent: 115 }, { yPercent: 0, duration: 1, ease: 'power1.inOut' });
        tl.to(cards[i - 1], { scale: 0.94, y: -28, duration: 1, ease: 'power1.inOut' }, '<');
      }
      tl.to(flows[i].o, { t: 1, duration: 1.3, ease: 'none', onUpdate: flows[i].upd });
    });
    tl.to({}, { duration: 0.15 });
  } else {
    cards.forEach((card, i) => {
      const diagram = $('[data-arq-diagram]', card)!;
      gsap.to(flows[i].o, { t: 1, ease: 'none', onUpdate: flows[i].upd, scrollTrigger: { trigger: diagram, start: 'top 80%', end: 'bottom 60%', scrub: true } });
    });
  }
  return () => {
    sec.classList.remove('is-pinned');
    flows.forEach((f) => f.reset());
  };
}

// 06 · Biblioteca: los libros suben al estante con el scroll.
function biblioteca() {
  const books = $$('[data-book]');
  if (!books.length) return;
  gsap.from(books, {
    y: 90,
    opacity: 0,
    rotate: (i: number) => (i % 2 ? 4 : -4),
    stagger: 0.08,
    ease: 'power2.out',
    scrollTrigger: { trigger: books[0].parentElement, start: 'top 90%', end: 'top 50%', scrub: true },
  });
}

// 07 · Para quién: la frase se enciende palabra por palabra; la vitrina se acerca.
function paraQuien(desktop: boolean) {
  const quote = $('[data-pq-quote]');
  if (quote)
    gsap.fromTo($$('[data-pq-word]', quote), { opacity: 0.15 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: quote, start: 'top 85%', end: 'top 45%', scrub: true } });
  const img = $('[data-pq-img]');
  if (img && desktop)
    gsap.fromTo(img, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '[data-pq]', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

// 08 · Contacto: el avión de papel de la última escena aterriza junto al formulario.
function avion(desktop: boolean) {
  const plane = $('[data-contacto-plane]');
  if (!plane) return;
  gsap.fromTo(
    plane,
    { x: () => -window.innerWidth * (desktop ? 0.75 : 0.6), y: desktop ? 260 : 140, rotate: 22, scale: 0.55 },
    {
      x: 0, y: 0, rotate: -6, scale: 1, ease: 'power2.out',
      scrollTrigger: { trigger: '[data-contacto]', start: 'top bottom', end: desktop ? 'top 20%' : 'top 35%', scrub: true, invalidateOnRefresh: true },
    },
  );
}

// Riel global: escena o capítulo activo + progreso de toda la página.
function rail() {
  const nav = $('[data-jrail]');
  if (!nav) return;
  const links = $$<HTMLAnchorElement>('[data-jrail-link]', nav);
  const fill = $('[data-jrail-fill]', nav);
  const setCurrent = (i: number) => links.forEach((l, k) => l.setAttribute('aria-current', String(k === i)));
  links.forEach((link, i) => {
    const target = document.getElementById(link.dataset.target ?? '');
    if (!target) return;
    ScrollTrigger.create({ trigger: target, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && setCurrent(i) });
  });
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => fill && (fill.style.transform = `scaleY(${self.progress.toFixed(4)})`),
  });
  const world = document.getElementById('recorrido');
  if (world) ScrollTrigger.create({ trigger: world, start: 'top 50%', end: 'bottom 50%', toggleClass: { targets: nav, className: 'on-paper' } });
}
