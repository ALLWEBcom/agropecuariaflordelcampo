const FOLDER_ID = "14IIFIG11nqAKzoqgfI-qYZS8M7FNldpt";
function doPost(e) {
  try {
    const photo = e.parameter.photo;
    if (!photo || typeof photo.getBytes !== "function") throw new Error("No se recibió una fotografía.");
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const safeName = String(e.parameter.productName || "producto").replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_-]/g, "_").slice(0, 60);
    const extension = (photo.getContentType() || "image/jpeg").split("/")[1] || "jpg";
    const file = folder.createFile(photo).setName(safeName + "_" + new Date().getTime() + "." + extension);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    const result = {type:"drive-photo-upload", ok:true, url:"https://drive.google.com/uc?export=view&id=" + file.getId()};
    return HtmlService.createHtmlOutput("<!doctype html><script>parent.postMessage(" + JSON.stringify(result).replace(/</g, "\\u003c") + ", '*');</script>")
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (err) {
    const result = {type:"drive-photo-upload", ok:false, error:String(err.message || err)};
    return HtmlService.createHtmlOutput("<!doctype html><script>parent.postMessage(" + JSON.stringify(result).replace(/</g, "\\u003c") + ", '*');</script>")
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
}