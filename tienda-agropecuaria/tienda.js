import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Completa estos datos en Firebase Console. Nunca publiques claves privadas o contraseñas aquí.
const firebaseConfig = {
  apiKey: "AIzaSyD5yTwqYxLxR6_eyaPQHj0_kdpCy5GEacM",
  authDomain: "agropecuaria-flor-del-campo.firebaseapp.com",
  projectId: "agropecuaria-flor-del-campo",
  storageBucket: "agropecuaria-flor-del-campo.firebasestorage.app",
  messagingSenderId: "1074633763555",
  appId: "1:1074633763555:web:77ea500d7abfa8afdd33d6"
};
const OWNER_EMAIL = "Agropecuariaflordelcampo1@gmail.com";
// Pega aquí la URL de implementación de Google Apps Script después de desplegarla como aplicación web.
const DRIVE_UPLOAD_URL = "https://script.google.com/macros/s/AKfycbw9AAf2xxfuiJnps9gfKpnOIB0Y8iAGoOj__FA2PyrvNXCypD-aXYjsp6NF63d5R4iA/exec";
const DRIVE_FOLDER_ID = "14IIFIG11nqAKzoqgfI-qYZS8M7FNldpt";
const WHATSAPP_NUMBER = "573000999837"; // WhatsApp de Agropecuaria Flor del Campo.

const $ = id => document.getElementById(id);
const money = value => new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(Number(value)||0);
const sampleProducts = [
 {id:"demo-1",name:"Concentrado para bovinos",reference:"CON-001",category:"Concentrados",price:85000,stock:12,description:"Alimento balanceado para nutrición bovina.",icon:"🌾"},
 {id:"demo-2",name:"Suplemento vitamínico",reference:"MED-001",category:"Medicamentos",price:35000,stock:8,description:"Apoyo nutricional para animales. Consulta indicaciones.",icon:"🩺"},
 {id:"demo-3",name:"Protección para cultivos",reference:"PLA-001",category:"Plaguicidas",price:45000,stock:6,description:"Producto agrícola. Uso según etiqueta y registro aplicable.",icon:"🌱"},
 {id:"demo-4",name:"Accesorios para finca",reference:"ACC-001",category:"Accesorios",price:28000,stock:10,description:"Implementos útiles para las labores del campo.",icon:"🧰"}
];
let app=null,auth=null,db=null,products=[...sampleProducts],cart=[],activeCategory="Todos",unsubscribe=null,unsubscribePublic=null,editingId=null;
const firebaseReady = /^AIza[\w-]{20,}$/.test(firebaseConfig.apiKey) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(OWNER_EMAIL) && Boolean(firebaseConfig.projectId);
if(firebaseReady){try{app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);unsubscribePublic=onSnapshot(query(collection(db,"agroProducts"),where("active","==",true),orderBy("createdAt","desc")),snap=>{products=snap.docs.map(d=>({id:d.id,...d.data()}));renderProducts();},err=>{console.error("Firestore catálogo:",err);toast("No se pudo cargar el catálogo. Verifica tu conexión e inténtalo de nuevo.");});}catch(err){console.error("Firebase inicialización:",err);app=auth=db=null;}}
function toast(message){$("toast").textContent=message;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2600);}
function renderProducts(){const term=$("search").value.trim().toLowerCase();const list=products.filter(p=>p.active!==false&&(activeCategory==="Todos"||p.category===activeCategory)&&[p.name,p.reference,p.description,p.category].join(" ").toLowerCase().includes(term));$("product-grid").innerHTML=list.length?list.map(p=>`<article class="product-card"><div class="product-visual">${p.imageUrl?`<img src="${escapeHtml(normalizeImageUrl(p.imageUrl))}" alt="${escapeHtml(p.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="fotoAlterna(this)">`:p.icon||"🌿"}<span class="product-tag">${escapeHtml(p.category)}</span></div><div class="product-info"><small>${escapeHtml(p.reference||"CONSULTAR REFERENCIA")}</small><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description||"Consulta más información por WhatsApp.")}</p><div class="product-foot"><span class="price">${money(p.price)}</span><button class="add-button" data-add="${escapeHtml(p.id)}">Agregar +</button></div></div></article>`).join(""):'<p>No encontramos productos en esta categoría.</p>';}
function normalizeImageUrl(value=""){const raw=String(value).trim();if(!raw)return "";const match=raw.match(/(?:drive\.google\.com\/file\/d\/|drive\.google\.com\/open\?id=|[?&]id=)([a-zA-Z0-9_-]+)/);return match?"https://lh3.googleusercontent.com/d/"+match[1]+"=w1200":raw;}
// Si la foto de Drive no carga por una vía, intenta por la otra.
window.fotoAlterna=img=>{const id=img.src.match(/googleusercontent\.com\/d\/([\w-]+)/)?.[1];if(id)img.src="https://drive.google.com/thumbnail?id="+id+"&sz=w1200";else img.replaceWith(document.createTextNode("🌿"));};
function escapeHtml(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderCart(){$("cart-count").textContent=cart.reduce((n,i)=>n+i.qty,0);$("cart-items").innerHTML=cart.length?cart.map(i=>`<div class="cart-line"><div><b>${escapeHtml(i.name)}</b><small>${money(i.price)} · Ref. ${escapeHtml(i.reference||"N/D")}</small></div><div class="qty"><button data-qty="${escapeHtml(i.id)}" data-delta="-1">−</button><b>${i.qty}</b><button data-qty="${i.id}" data-delta="1">+</button></div></div>`).join(""):'<p>Tu carrito está vacío. Agrega productos para preparar tu solicitud.</p>';$("cart-total").textContent=money(cart.reduce((n,i)=>n+i.qty*i.price,0));}
function sendWhatsApp(){if(!cart.length){toast("Agrega al menos un producto.");return;}if(!/^\d{10,15}$/.test(WHATSAPP_NUMBER)||WHATSAPP_NUMBER.includes("X")){toast("Falta configurar el WhatsApp de la agropecuaria.");return;}const lines=cart.map(i=>`• ${i.name} (Ref. ${i.reference||"N/D"}) x ${i.qty} — ${money(i.price)}`);const msg=["Hola, Agropecuaria Flor del Campo. Quiero cotizar estos productos:",...lines,"",`Subtotal estimado: ${money(cart.reduce((n,i)=>n+i.qty*i.price,0))}`,"Por favor confirmen disponibilidad y precio final."];window.open("https://wa.me/"+WHATSAPP_NUMBER+"?text="+encodeURIComponent(msg.join("\n")),"_blank","noopener");}
$("product-grid").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;const p=products.find(x=>x.id===b.dataset.add);if(!p)return;const found=cart.find(x=>x.id===p.id);if(found)found.qty++;else cart.push({...p,qty:1});renderCart();toast("Producto agregado al carrito.");});
$("cart-items").addEventListener("click",e=>{const b=e.target.closest("[data-qty]");if(!b)return;const item=cart.find(x=>x.id===b.dataset.qty);if(!item)return;item.qty+=Number(b.dataset.delta);if(item.qty<=0)cart=cart.filter(x=>x.id!==item.id);renderCart();});
$("category-grid").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;activeCategory=b.dataset.category;document.querySelectorAll(".category-card").forEach(x=>x.classList.toggle("active",x===b));renderProducts();});
$("search").addEventListener("input",renderProducts);
$("open-cart").onclick=()=>$("cart-overlay").hidden=false;$("close-cart").onclick=()=>$("cart-overlay").hidden=true;$("send-order").onclick=sendWhatsApp;$("contact-whatsapp").onclick=e=>{e.preventDefault();if(cart.length)sendWhatsApp();else if(/^\d{10,15}$/.test(WHATSAPP_NUMBER)&&!WHATSAPP_NUMBER.includes("X"))window.open("https://wa.me/"+WHATSAPP_NUMBER,"_blank","noopener");else toast("Falta configurar el WhatsApp de contacto.");};
$("mobile-menu").onclick=()=>$("nav").classList.toggle("open");$("year").textContent=new Date().getFullYear();
function resetForm(){$("product-form").reset();$("product-id").value="";$("product-active").checked=true;editingId=null;$("cancel-edit").hidden=true;$("photo-upload-status").textContent="";}

// Convierte cualquier foto (también las muy grandes del celular) en un JPG liviano.
async function reducirFoto(file){
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const k=Math.min(1,1400/Math.max(img.naturalWidth,img.naturalHeight));
  const c=document.createElement("canvas");c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.82));
  if(!blob)throw new Error("sin imagen");
  return new File([blob],"foto.jpg",{type:"image/jpeg"});
 }catch{
  if(["image/jpeg","image/png","image/webp","image/gif"].includes(file.type))return file;
  throw new Error("Tu celular guardó la foto en un formato que no se puede leer. Cambia la cámara a JPG e inténtalo de nuevo.");
 }finally{URL.revokeObjectURL(url);}
}
async function uploadPhotoToDrive(file){
 if(file)file=await reducirFoto(file);
 if(!DRIVE_UPLOAD_URL.startsWith("https://script.google.com/"))throw new Error("Falta conectar Google Drive: configura la URL de Apps Script.");
 if(!file||!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type))throw new Error("Selecciona una imagen JPG, PNG, WebP o GIF.");
 if(file.size>5*1024*1024)throw new Error("La fotografía debe pesar máximo 5 MB.");
 const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("No se pudo leer la fotografía."));reader.readAsDataURL(file);});
 const frame=document.createElement("iframe"),target="drive-upload-"+Date.now();frame.name=target;frame.style.display="none";document.body.appendChild(frame);
 const form=document.createElement("form");form.method="POST";form.enctype="application/x-www-form-urlencoded";form.action=DRIVE_UPLOAD_URL;form.target=target;form.style.display="none";
 if(!auth?.currentUser)throw new Error("La sesión del propietario expiró. Ingresa nuevamente.");
 const idToken=await auth.currentUser.getIdToken();if(!idToken)throw new Error("No fue posible validar tu sesión. Ingresa nuevamente.");
 const fields={requestId:target,photoBase64:String(dataUrl).split(",")[1],mimeType:file.type,productName:$("product-name").value.trim()||"producto",idToken};
 Object.entries(fields).forEach(([key,value])=>{const input=document.createElement("input");input.type="hidden";input.name=key;input.value=value;form.appendChild(input);});document.body.appendChild(form);
 return new Promise((resolve,reject)=>{
  const finish=(err,data)=>{clearTimeout(timer);window.removeEventListener("message",listener);form.remove();frame.remove();err?reject(err):resolve(data.url);};
  const timer=setTimeout(()=>finish(new Error("Google Drive no respondió. Revisa que Apps Script tenga publicada la nueva versión.")),150000);
  const listener=e=>{if(!/^https:\/\/([a-z0-9-]+\.)*googleusercontent\.com$/i.test(e.origin)||e.data?.type!=="drive-photo-upload"||e.data.requestId!==target)return;if(e.data.ok&&e.data.url)finish(null,e.data);else finish(new Error(e.data.error||"No se pudo guardar la fotografía en Drive."));};
  window.addEventListener("message",listener);form.submit();
 });
}
let subiendoFoto=false;
async function handlePhotoSelection(input){
 const file=input.files?.[0];if(!file)return;
 const guardar=$("product-form").querySelector("button:not([type])");
 subiendoFoto=true;guardar.disabled=true;
 $("photo-upload-status").textContent="Subiendo fotografía… espera antes de guardar.";
 try{$("product-image-url").value=await uploadPhotoToDrive(file);$("photo-upload-status").textContent="✅ Fotografía guardada. Ya puedes guardar el producto.";}
 catch(err){$("photo-upload-status").textContent="❌ "+err.message;}
 finally{input.value="";subiendoFoto=false;guardar.disabled=false;}
}
$("product-photo-camera").addEventListener("change",e=>handlePhotoSelection(e.target));
$("product-photo-file").addEventListener("change",e=>handlePhotoSelection(e.target));

function renderAdmin(){const list=products.filter(p=>!p.id.startsWith("demo-"));$("admin-products").innerHTML=list.map(p=>`<div class="admin-row"><span><b>${escapeHtml(p.name)}</b><br><small>${escapeHtml(p.reference||"")} · ${money(p.price)}</small></span><span><button data-edit="${escapeHtml(p.id)}">Editar</button> <button data-delete="${escapeHtml(p.id)}">Eliminar</button></span></div>`).join("")||"<small>Aún no hay productos guardados.</small>";}
$("admin-products").addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]");const del=e.target.closest("[data-delete]");if(edit){const p=products.find(x=>x.id===edit.dataset.edit);if(!p)return;editingId=p.id;$("product-id").value=p.id;$("product-name").value=p.name;$("product-ref").value=p.reference||"";$("product-category").value=p.category;$("product-price").value=p.price;$("product-stock").value=p.stock||0;$("product-description").value=p.description||"";$("product-image-url").value=p.imageUrl||"";$("product-photo-camera").value="";$("product-photo-file").value="";$("product-active").checked=p.active!==false;$("cancel-edit").hidden=false;return;}if(del&&confirm("¿Eliminar este producto del catálogo?")){try{await deleteDoc(doc(db,"agroProducts",del.dataset.delete));toast("Producto eliminado.");}catch(err){toast("No fue posible eliminar: "+err.message);}}});
$("owner-open").onclick=()=>{$("owner-modal").hidden=false;};$("owner-open-mobile").onclick=()=>{$("nav").classList.remove("open");$("owner-modal").hidden=false;};$("owner-close").onclick=()=>$("owner-modal").hidden=true;$("cancel-edit").onclick=resetForm;
$("login-form").addEventListener("submit",async e=>{e.preventDefault();if(!firebaseReady){$("login-message").textContent="La conexión Firebase aún no está configurada. Revisa tienda-agropecuaria/tienda.js.";return;}try{const credential=await signInWithEmailAndPassword(auth,$("owner-email").value,$("owner-password").value);if(credential.user.email.toLowerCase()!==OWNER_EMAIL.toLowerCase()){await signOut(auth);throw new Error("Esta cuenta no está autorizada como propietaria.");}$("login-message").textContent="";}catch(err){$("login-message").textContent="No se pudo iniciar sesión: "+err.message;}});
if(firebaseReady)onAuthStateChanged(auth,user=>{const allowed=user&&user.email.toLowerCase()===OWNER_EMAIL.toLowerCase();$("owner-login").hidden=!!allowed;$("owner-panel").hidden=!allowed;if(allowed){$("owner-session").textContent="Sesión: "+user.email;if(unsubscribePublic){unsubscribePublic();unsubscribePublic=null;}if(unsubscribe)unsubscribe();unsubscribe=onSnapshot(query(collection(db,"agroProducts"),orderBy("createdAt","desc")),snap=>{products=snap.docs.map(d=>({id:d.id,...d.data()}));renderProducts();renderAdmin();},err=>toast("Error cargando catálogo: "+err.message));}else{if(unsubscribe){unsubscribe();unsubscribe=null;}if(firebaseReady&&!unsubscribePublic)unsubscribePublic=onSnapshot(query(collection(db,"agroProducts"),where("active","==",true),orderBy("createdAt","desc")),snap=>{products=snap.docs.map(d=>({id:d.id,...d.data()}));renderProducts();},err=>toast("No se pudo cargar el catálogo: "+err.message));else if(!firebaseReady){products=[...sampleProducts];renderProducts();}}});
$("logout").onclick=()=>signOut(auth);
$("product-form").addEventListener("submit",async e=>{e.preventDefault();if(!auth?.currentUser||auth.currentUser.email.toLowerCase()!==OWNER_EMAIL.toLowerCase())return;const message=$("product-message");if(subiendoFoto){message.textContent="Espera a que termine de subir la fotografía.";return;}message.textContent="Guardando…";try{const imageUrl=normalizeImageUrl($("product-image-url").value);const name=$("product-name").value.trim(),price=Number($("product-price").value),stock=Number($("product-stock").value);if(name.length<2||name.length>100)throw new Error("El nombre debe tener entre 2 y 100 caracteres.");if(!Number.isFinite(price)||price<0)throw new Error("Ingresa un precio válido, igual o superior a cero.");if(!Number.isInteger(stock)||stock<0)throw new Error("Las existencias deben ser un número entero igual o superior a cero.");const data={name,reference:$("product-ref").value.trim().slice(0,40),category:$("product-category").value,price,stock,description:$("product-description").value.trim().slice(0,500),active:$("product-active").checked,imageUrl,updatedAt:serverTimestamp()};if(editingId)await updateDoc(doc(db,"agroProducts",editingId),data);else await addDoc(collection(db,"agroProducts"),{...data,createdAt:serverTimestamp()});message.textContent="Producto guardado correctamente.";resetForm();}catch(err){message.textContent="No se pudo guardar: "+err.message;}});
renderProducts();renderCart();


// GSAP / ScrollTrigger: parallax suave y expansión de fotografía al entrar en pantalla.
function initScrollExperience(){
  if(!window.gsap || !window.ScrollTrigger || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const gsap=window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  gsap.from(".hero-copy > *",{y:26,opacity:0,duration:.85,stagger:.1,ease:"power3.out",delay:.12});
  gsap.to(".hero-art",{yPercent:14,ease:"none",scrollTrigger:{trigger:".hero",start:"top top",end:"bottom top",scrub:1}});
  document.querySelectorAll(".story-photo").forEach((figure)=>{
    const photo=figure.querySelector("img");
    gsap.fromTo(photo,{scale:1.24},{scale:1,duration:1,ease:"none",scrollTrigger:{trigger:figure,start:"top 88%",end:"bottom 18%",scrub:1.15}});
    gsap.fromTo(figure,{clipPath:"inset(9% 7% 9% 7% round 22px)"},{clipPath:"inset(0% 0% 0% 0% round 22px)",ease:"none",scrollTrigger:{trigger:figure,start:"top 88%",end:"center 48%",scrub:1}});
  });
  gsap.from(".story-heading > *",{y:34,opacity:0,duration:.8,stagger:.12,ease:"power3.out",scrollTrigger:{trigger:".field-story",start:"top 72%"}});
  gsap.utils.toArray(".category-card,.product-card,.banner-section > div,.contact-section > *").forEach((el)=>{
    gsap.from(el,{y:28,opacity:0,duration:.65,ease:"power2.out",scrollTrigger:{trigger:el,start:"top 92%",once:true}});
  });
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",()=>setTimeout(initScrollExperience,80),{once:true});
else setTimeout(initScrollExperience,80);




// Firma sonora corporativa: cálida, breve y espacial (estéreo 8D).
// Se reproduce una sola vez cuando el visitante pulsa "Ingresar a la tienda".
function playWelcomeSound(){
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return;
 const ctx=new AC(), start=ctx.currentTime;
 const master=ctx.createGain();
 master.gain.setValueAtTime(.0001,start);
 master.gain.linearRampToValueAtTime(.12,start+.65);
 master.gain.setValueAtTime(.12,start+4.2);
 master.gain.exponentialRampToValueAtTime(.0001,start+6.4);
 master.connect(ctx.destination);

 // Acorde cálido y elegante, con movimiento suave entre canales.
 const pad=ctx.createGain();
 pad.gain.setValueAtTime(.0001,start);
 pad.gain.linearRampToValueAtTime(.30,start+1);
 pad.gain.exponentialRampToValueAtTime(.0001,start+6.1);
 pad.connect(master);
 [196,246.94,293.66,392].forEach((hz,index)=>{
  const osc=ctx.createOscillator(), voice=ctx.createGain(), pan=ctx.createStereoPanner();
  osc.type="sine";osc.frequency.setValueAtTime(hz,start);osc.detune.value=index%2?5:-5;
  voice.gain.value=index===0?.19:.10;
  pan.pan.setValueAtTime(index%2?-.72:.72,start);
  pan.pan.linearRampToValueAtTime(index%2?.5:-.5,start+5.6);
  osc.connect(voice);voice.connect(pan);pan.connect(pad);
  osc.start(start);osc.stop(start+6.3);
 });

 // Campanas cristalinas ascendentes con paneo alternado.
 [587.33,739.99,880,1174.66].forEach((hz,index)=>{
  const t=start+.5+index*.48;
  const osc=ctx.createOscillator(), overtone=ctx.createOscillator();
  const env=ctx.createGain(), pan=ctx.createStereoPanner(), overtoneGain=ctx.createGain();
  osc.type="sine";osc.frequency.setValueAtTime(hz,t);
  overtone.type="sine";overtone.frequency.setValueAtTime(hz*2.01,t);
  overtoneGain.gain.value=.10;
  env.gain.setValueAtTime(.0001,t);
  env.gain.exponentialRampToValueAtTime(index===3?.11:.07,t+.035);
  env.gain.exponentialRampToValueAtTime(.0001,t+1.6);
  pan.pan.setValueAtTime(index%2?-.95:.95,t);
  pan.pan.linearRampToValueAtTime(index%2?.65:-.65,t+1.2);
  osc.connect(env);overtone.connect(overtoneGain);overtoneGain.connect(env);
  env.connect(pan);pan.connect(master);
  osc.start(t);overtone.start(t);osc.stop(t+1.7);overtone.stop(t+1.7);
 });

 // Nota grave discreta para dar profundidad a la firma sonora.
 const bass=ctx.createOscillator(), bassEnv=ctx.createGain(), low=ctx.createBiquadFilter();
 bass.type="sine";bass.frequency.setValueAtTime(98,start+.1);
 low.type="lowpass";low.frequency.value=170;
 bassEnv.gain.setValueAtTime(.0001,start);
 bassEnv.gain.linearRampToValueAtTime(.075,start+.18);
 bassEnv.gain.exponentialRampToValueAtTime(.0001,start+2.1);
 bass.connect(low);low.connect(bassEnv);bassEnv.connect(master);
 bass.start(start);bass.stop(start+2.2);
 setTimeout(()=>ctx.close().catch(()=>{}),7000);
}
const welcomeScreen=document.getElementById("welcome-screen");
document.body.classList.add("welcome-active");
document.getElementById("welcome-enter").addEventListener("click",()=>{
 playWelcomeSound();
 welcomeScreen.classList.add("is-leaving");
 document.body.classList.remove("welcome-active");
 setTimeout(()=>welcomeScreen.remove(),1000);
},{once:true});


// Tocar la foto de un producto la amplía y muestra la descripción completa.
const visor=document.createElement("dialog");visor.id="visor";
visor.innerHTML='<button type="button" class="close" aria-label="Cerrar">×</button><img alt="" referrerpolicy="no-referrer"><h3></h3><p></p>';
document.body.appendChild(visor);
visor.addEventListener("click",e=>{if(e.target===visor||e.target.closest(".close"))visor.close();});
$("product-grid").addEventListener("click",e=>{
 const foto=e.target.closest(".product-visual img");if(!foto)return;
 const id=foto.closest(".product-card").querySelector("[data-add]").dataset.add,p=products.find(x=>x.id===id);if(!p)return;
 const grande=visor.querySelector("img");grande.src=foto.src;grande.alt=p.name;
 visor.querySelector("h3").textContent=p.name;
 visor.querySelector("p").textContent=p.description||"Consulta más información por WhatsApp.";
 visor.showModal();
});
