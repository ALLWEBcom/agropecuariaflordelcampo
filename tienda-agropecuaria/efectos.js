(() => {
  const hero = document.querySelector(".hero-premium");
  if (!hero) return;
  const crear = (tag, clase) => {
    const el = document.createElement(tag);
    el.className = clase; el.setAttribute("aria-hidden", "true");
    hero.prepend(el); return el;
  };
  const imagen = getComputedStyle(hero).backgroundImage.match(/url\([^)]+\)/);
  const fondo = crear("div", "fx-fondo");
  if (imagen) fondo.style.backgroundImage = imagen[0];
  crear("div", "fx-sol");
  const amanecer = () => { hero.classList.remove("fx-amanecer"); void hero.offsetWidth; hero.classList.add("fx-amanecer"); };
  amanecer();
  document.getElementById("welcome-enter")?.addEventListener("click", amanecer);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Polen dorado flotando
  const lienzo = crear("canvas", "fx-polen"), ctx = lienzo.getContext("2d");
  let w = 0, h = 0, motas = [], cuadro = 0;
  const medir = () => {
    w = lienzo.width = hero.clientWidth; h = lienzo.height = hero.clientHeight;
    motas = Array.from({ length: w < 700 ? 25 : 60 }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2.2 + .6,
      v: Math.random() * .35 + .1, f: Math.random() * 6.3
    }));
  };
  const pintar = t => {
    ctx.clearRect(0, 0, w, h);
    ctx.shadowColor = "#ffd47a"; ctx.shadowBlur = 8;
    for (const m of motas) {
      m.y -= m.v; m.x += Math.sin(t / 1600 + m.f) * .25;
      if (m.y < -5) { m.y = h + 5; m.x = Math.random() * w; }
      ctx.fillStyle = `rgba(255,220,140,${.35 + .3 * Math.sin(t / 900 + m.f)})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill();
    }
    cuadro = requestAnimationFrame(pintar);
  };
  medir(); addEventListener("resize", medir);
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(cuadro);
    if (e.isIntersecting) cuadro = requestAnimationFrame(pintar);
  }).observe(hero);

  // El logo se inclina siguiendo el cursor
  const logo = hero.querySelector(".hero-logo");
  if (logo && matchMedia("(hover: hover)").matches) {
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      logo.style.transform = `perspective(800px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) scale(1.03)`;
    });
    hero.addEventListener("pointerleave", () => logo.style.transform = "");
  }
})();
