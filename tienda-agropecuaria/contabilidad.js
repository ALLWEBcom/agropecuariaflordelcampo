import { getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, onSnapshot, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const OWNER = "agropecuariaflordelcampo1@gmail.com";
const app = getApps()[0];
const $ = id => document.getElementById(id);
const money = v => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(v || 0);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const dia = d => d.toLocaleDateString("en-CA");
let db, productos = [], costos = {}, ventas = [], cortar = [];

const panel = document.createElement("dialog");
panel.id = "conta";
panel.innerHTML = `<header><h2>Contabilidad</h2><button type="button" id="c-cerrar">Cerrar</button></header>
<p id="c-msg" role="status"></p>
<label>Periodo <select id="c-periodo"><option value="hoy">Hoy</option><option value="mes" selected>Este mes</option><option value="todo">Todo</option></select></label>
<div id="c-resumen" class="c-cifras"></div>
<h3>Registrar venta</h3>
<div class="c-venta"><select id="c-producto" aria-label="Producto"></select><input id="c-cant" type="number" min="1" value="1" aria-label="Cantidad"><button type="button" id="c-vender">Registrar venta</button></div>
<h3>Precios y ganancia por producto</h3><div class="c-tabla"><table><thead><tr><th>Producto</th><th>Stock</th><th>Costo</th><th>Venta</th><th>Ganancia unidad</th><th>Margen</th></tr></thead><tbody id="c-precios"></tbody></table></div>
<h3>Ventas del periodo</h3><button type="button" id="c-csv">Descargar para Excel</button><div class="c-tabla"><table><thead><tr><th>Fecha</th><th>Producto</th><th>Cant.</th><th>Venta</th><th>Costo</th><th>Ganancia</th><th></th></tr></thead><tbody id="c-ventas"></tbody></table></div>`;
document.body.appendChild(panel);

const botones = [[".header-actions", "owner-button"], ["#nav", "mobile-owner-link"]].map(([sitio, clase]) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = clase; b.textContent = "📊 Contabilidad"; b.hidden = true; b.dataset.conta = "";
  b.onclick = () => { $("nav").classList.remove("open"); pintar(); panel.showModal(); };
  document.querySelector(sitio)?.appendChild(b);
  return b;
});

const delPeriodo = () => {
  const p = $("c-periodo").value, hoy = dia(new Date());
  return ventas.filter(v => p === "todo" || (p === "hoy" ? v.fecha === hoy : v.fecha.slice(0, 7) === hoy.slice(0, 7)));
};

function pintar() {
  const lista = delPeriodo();
  const total = k => lista.reduce((n, v) => n + v[k] * v.cantidad, 0);
  const conCosto = productos.filter(p => costos[p.id] != null);
  const inventario = conCosto.reduce((n, p) => n + costos[p.id] * (Number(p.stock) || 0), 0);
  const posible = conCosto.reduce((n, p) => n + (p.price - costos[p.id]) * (Number(p.stock) || 0), 0);
  $("c-resumen").innerHTML = [["Ventas", total("precio")], ["Costo de lo vendido", total("costo")], ["Ganancia bruta", total("precio") - total("costo")], ["Invertido en inventario", inventario], ["Ganancia por vender", posible]]
    .map(([t, v]) => `<div><span>${t}</span><b>${money(v)}</b></div>`).join("");
  const elegido = $("c-producto").value;
  $("c-producto").innerHTML = productos.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("");
  if (productos.some(p => p.id === elegido)) $("c-producto").value = elegido;
  if (!$("c-precios").contains(document.activeElement)) $("c-precios").innerHTML = productos.map(p => {
    const c = costos[p.id], g = c == null ? null : p.price - c;
    return `<tr><td>${esc(p.name)}</td><td>${Number(p.stock) || 0}</td><td><input type="number" min="0" data-costo="${esc(p.id)}" value="${c ?? ""}" aria-label="Costo de ${esc(p.name)}"></td><td>${money(p.price)}</td><td>${g == null ? "Falta costo" : money(g)}</td><td>${g == null || !p.price ? "" : Math.round(g / p.price * 100) + " %"}</td></tr>`;
  }).join("");
  $("c-ventas").innerHTML = lista.map(v => `<tr><td>${esc(v.fecha)}</td><td>${esc(v.nombre)}</td><td>${v.cantidad}</td><td>${money(v.precio * v.cantidad)}</td><td>${money(v.costo * v.cantidad)}</td><td>${money((v.precio - v.costo) * v.cantidad)}</td><td><button type="button" data-anular="${esc(v.id)}">Anular</button></td></tr>`).join("") || `<tr><td colspan="7">Aún no hay ventas en este periodo.</td></tr>`;
}

async function intentar(accion, listo) {
  try { await accion(); $("c-msg").textContent = listo; }
  catch (e) { $("c-msg").textContent = e.code === "permission-denied" ? "Firebase negó el permiso. Revisa las reglas de Firestore." : e.message; }
}

$("c-cerrar").onclick = () => panel.close();
$("c-periodo").onchange = pintar;
$("c-precios").onchange = e => {
  const id = e.target.dataset.costo, costo = Number(e.target.value);
  if (!id || e.target.value === "" || costo < 0) return;
  e.target.blur();
  intentar(() => setDoc(doc(db, "agroCostos", id), { costo }), "Costo guardado.");
};
$("c-vender").onclick = async () => {
  const boton = $("c-vender"), id = $("c-producto").value, cantidad = Number($("c-cant").value);
  boton.disabled = true;
  await intentar(async () => {
    if (!id || !Number.isInteger(cantidad) || cantidad < 1) throw new Error("Elige un producto y una cantidad válida.");
    if (costos[id] == null) throw new Error("Primero escribe el precio de costo de ese producto.");
    await runTransaction(db, async t => {
      const ref = doc(db, "agroProducts", id), p = (await t.get(ref)).data();
      if (!p || (Number(p.stock) || 0) < cantidad) throw new Error("No hay suficiente stock.");
      t.update(ref, { stock: p.stock - cantidad });
      t.set(doc(collection(db, "agroVentas")), { productoId: id, nombre: p.name, cantidad, precio: Number(p.price), costo: costos[id], fecha: dia(new Date()), creado: serverTimestamp() });
    });
  }, "Venta registrada y stock actualizado.");
  boton.disabled = false;
};
$("c-ventas").onclick = e => {
  const v = ventas.find(x => x.id === e.target.dataset.anular);
  if (!v) return;
  if (e.target.textContent === "Anular") { e.target.textContent = "Confirmar"; return; }
  e.target.disabled = true;
  intentar(() => runTransaction(db, async t => {
    const venta = doc(db, "agroVentas", v.id), ref = doc(db, "agroProducts", v.productoId);
    const actual = await t.get(venta), p = await t.get(ref);
    if (!actual.exists()) return;
    if (p.exists()) t.update(ref, { stock: (Number(p.data().stock) || 0) + v.cantidad });
    t.delete(venta);
  }), "Venta anulada.");
};
$("c-csv").onclick = () => {
  const filas = [["Fecha", "Producto", "Cantidad", "Precio venta", "Precio costo", "Ganancia"], ...delPeriodo().map(v => [v.fecha, v.nombre, v.cantidad, v.precio, v.costo, (v.precio - v.costo) * v.cantidad])];
  const csv = filas.map(f => f.map(x => `"${String(x).replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  a.download = "ventas.csv"; a.click(); URL.revokeObjectURL(a.href);
};

if (app) {
  db = getFirestore(app);
  onAuthStateChanged(getAuth(app), user => {
    const admin = user?.email?.toLowerCase() === OWNER;
    botones.forEach(b => b.hidden = !admin);
    cortar.forEach(f => f()); cortar = []; productos = []; costos = {}; ventas = [];
    if (!admin) { panel.close(); pintar(); return; }
    const oir = (nombre, usar) => cortar.push(onSnapshot(collection(db, nombre), s => { usar(s.docs); pintar(); },
      () => $("c-msg").textContent = "No se pudo leer " + nombre + ". Revisa las reglas de Firestore."));
    oir("agroProducts", d => productos = d.map(x => ({ id: x.id, ...x.data() })));
    oir("agroCostos", d => costos = Object.fromEntries(d.map(x => [x.id, x.data().costo])));
    oir("agroVentas", d => ventas = d.map(x => ({ id: x.id, ...x.data() })).sort((a, b) => (b.creado?.seconds || 0) - (a.creado?.seconds || 0)));
  });
}
