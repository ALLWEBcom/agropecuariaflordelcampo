const FOLDER_ID = "14IIFIG11nqAKzoqgfI-qYZS8M7FNldpt";
const OWNER_EMAIL = "Agropecuariaflordelcampo1@gmail.com";
const FIREBASE_API_KEY = "AIzaSyD5yTwqYxLxR6_eyaPQHj0_kdpCy5GEac";

function doPost(e) {
  try {
    const idToken = e.parameter.idToken;
    if (!idToken) throw new Error("Debes iniciar sesión como administrador.");
    const verification = UrlFetchApp.fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_API_KEY,
      {method:"post", contentType:"application/json", payload:JSON.stringify({idToken:idToken}), muteHttpExceptions:true}
    );
    if (verification.getResponseCode() !== 200) throw new Error("La sesión no es válida. Vuelve a ingresar al administrador.");
    const account = JSON.parse(verification.getContentText()).users?.[0];
    if (!account || String(account.email || "").toLowerCase() !== OWNER_EMAIL.toLowerCase()) {
      throw new Error("No tienes autorización para subir fotografías.");
    }
    const photo = e.parameter.photo;
    if (!photo || typeof photo.getBytes !== "function") throw new Error("No se recibió una fotografía.");
    if (photo.getBytes().length > 8 * 1024 * 1024) throw new Error("La fotografía supera el límite de 8 MB.");
    if (!String(photo.getContentType()).startsWith("image/")) throw new Error("El archivo debe ser una imagen.");
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const safeName = String(e.parameter.productName || "producto").replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_-]/g, "_").slice(0, 60);
    const extension = (photo.getContentType() || "image/jpeg").split("/")[1] || "jpg";
    const file = folder.createFile(photo).setName(safeName + "_" + new Date().getTime() + "." + extension);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return sendResult({type:"drive-photo-upload", ok:true, url:"https://drive.google.com/uc?export=view&id=" + file.getId()});
  } catch (err) {
    return sendResult({type:"drive-photo-upload", ok:false, error:String(err.message || err)});
  }
}
function sendResult(result) {
  const safe = JSON.stringify(result).replace(/</g, "\\u003c");
  return HtmlService.createHtmlOutput("<!doctype html><script>parent.postMessage(" + safe + ", '*');</script>")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}