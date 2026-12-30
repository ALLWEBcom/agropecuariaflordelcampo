const FOLDER_ID = "14IIFIG11nqAKzoqgfI-qYZS8M7FNldpt";
const OWNER_EMAIL = "Agropecuariaflordelcampo1@gmail.com";
const FIREBASE_API_KEY = "AIzaSyD5yTwqYxLxR6_eyaPQHj0_kdpCy5GEacM";
function doPost(e) {
  const requestId = String((e && e.parameter && e.parameter.requestId) || "");
  try {
    const p = e.parameter || {};
    if (!p.idToken) throw new Error("Debes iniciar sesión como administrador.");
    const verify = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_API_KEY, {
      method:"post", contentType:"application/json", payload:JSON.stringify({idToken:p.idToken}), muteHttpExceptions:true
    });
    if (verify.getResponseCode() !== 200) throw new Error("La sesión no es válida. Vuelve a ingresar.");
    const user = JSON.parse(verify.getContentText()).users?.[0];
    if (!user || String(user.email || "").toLowerCase() !== OWNER_EMAIL.toLowerCase()) throw new Error("No tienes autorización para subir fotografías.");
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!p.photoBase64 || !allowedTypes.includes(String(p.mimeType).toLowerCase())) throw new Error("Solo se permiten imágenes JPG, PNG, WebP o GIF.");
    const bytes = Utilities.base64Decode(p.photoBase64);
    if (bytes.length > 5 * 1024 * 1024) throw new Error("La fotografía supera el límite de 5 MB.");
    const ext = String(p.mimeType).split("/")[1].replace(/[^a-z0-9]/gi,"") || "jpg";
    const name = String(p.productName || "producto").replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_-]/g,"_").slice(0,60);
    const blob = Utilities.newBlob(bytes,p.mimeType,name+"_"+Date.now()+"."+ext);
    const file = DriveApp.getFolderById(FOLDER_ID).createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW);
    return sendResult({type:"drive-photo-upload",requestId:requestId,ok:true,url:"https://drive.google.com/uc?export=view&id="+file.getId()});
  } catch(err) { return sendResult({type:"drive-photo-upload",requestId:requestId,ok:false,error:String(err.message||err)}); }
}
function sendResult(result) {
  const safe=JSON.stringify(result).replace(/</g,"\\u003c");
  return HtmlService.createHtmlOutput("<!doctype html><html><body><script>window.top.postMessage("+safe+",'*');</script></body></html>")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
