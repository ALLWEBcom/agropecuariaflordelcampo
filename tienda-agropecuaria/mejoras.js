/* Flor del Campo: pulido visual. Mantiene el diseño y no toca la lógica de la tienda. */
(() => {
  const css = `
  h1,h2,h3{text-wrap:balance} p{text-wrap:pretty}
  :focus-visible{outline:3px solid #c49a4a;outline-offset:3px}

  /* Portada más limpia */
  .hero-premium{min-height:calc(100vh - 82px);padding-bottom:80px}
  .hero-premium h1{font-size:clamp(42px,5vw,68px);letter-spacing:-.04em;text-shadow:none}
  .hero-logo{max-width:430px;filter:drop-shadow(0 18px 30px #0005)}
  .hero-bottom-note{display:none}
  .btn,.welcome-enter{border-radius:10px}
  .primary,.hero-premium .primary{background:#285b39;box-shadow:none}
  .welcome-glow,.welcome-screen:before,.welcome-screen:after{display:none}
  .welcome-logo{animation:none}

  /* Secciones y tarjetas */
  .section{padding-top:80px;padding-bottom:80px}
  .category-card{border-radius:12px}
  .category-card span{color:#2f7041;line-height:0}
  .category-card svg{width:30px;height:30px}
  .product-card{border:1px solid #e6e9df;border-radius:12px;box-shadow:none}
  .product-card:hover{box-shadow:0 14px 30px #12372014}
  .product-visual{color:#4f7a4a}
  .product-visual svg{width:54px;height:54px}
  .product-tag{border-radius:6px;font-size:11px}
  .product-info p,.category-card small{font-size:13px}
  .price{font-size:17px;font-variant-numeric:tabular-nums}
  .add-button{background:#214f32;color:#fff;font-size:12px}
  .story-photo,.story-photo figcaption{border-radius:12px}
  .banner-emoji{display:none}
  .owner-button{background:transparent;border-color:#ffffff40;color:#dfe8dc;font-weight:600}

  /* Menú: visible en tableta y legible en celular */
  @media(min-width:761px) and (max-width:900px){
        .brand span{display:none}
  }
  @media(max-width:760px){
    .topbar nav{background:#0d311d;top:70px}
    .mobile-menu{color:#fff;min-width:44px;min-height:44px}
    .hero-premium{min-height:0;padding:48px 22px 56px}
  }
  .product-info p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
  `;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);

  // Iconos de línea en lugar de emojis
  const icon = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const icons = {
    Todos: icon("M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"),
    Concentrados: icon("M8 3h8l-2 4c4 3 5 6 5 10a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4c0-4 1-7 5-10zM10 7h4"),
    Plaguicidas: icon("M12 21v-9M12 12C12 8 9 5 4 5c0 5 3 7 8 7zM12 15c0-3 3-6 8-6 0 4-3 6-8 6z"),
    Medicamentos: icon("M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"),
    Accesorios: icon("M14 6a4 4 0 0 0 5 5l-9 9a2.8 2.8 0 0 1-4-4l9-9a4 4 0 0 0-1-1zM14 6a4 4 0 0 1 5-3l-3 3 2 2 3-3")
  };

  document.querySelectorAll(".category-card").forEach((card) => {
    const span = card.querySelector("span");
    if (span && icons[card.dataset.category]) span.innerHTML = icons[card.dataset.category];
  });

  const grid = document.getElementById("product-grid");
  const paintProducts = () => {
    grid.querySelectorAll(".product-visual").forEach((visual) => {
      if (visual.querySelector("img, svg")) return; // respeta las fotos reales
      const tag = visual.querySelector(".product-tag");
      if (!tag) return;
      visual.innerHTML = icons[tag.textContent.trim()] || icons.Todos;
      visual.append(tag);
    });
  };
  if (grid) {
    paintProducts();
    new MutationObserver(paintProducts).observe(grid, { childList: true });
  }

  // Quita los emojis restantes de la franja de confianza
  document.querySelectorAll(".hero-bottom-note").forEach((n) => n.remove());
})();
