// Descarga y vista previa de comprobantes de pago (Transacciones y Cuentas por Pagar)

export const COMPROBANTE_TAMANO_MAXIMO = 5 * 1024 * 1024;

// Mismas reglas que el comprobante de Cuentas por Cobrar
export const validarArchivoComprobante = (file) => {
  if (file.type !== "application/pdf") return "El archivo debe ser un PDF.";
  if (file.size > COMPROBANTE_TAMANO_MAXIMO)
    return "El archivo no debe exceder 5MB.";
  return null;
};

export const fetchArchivoConToken = async (url) => {
  const token = localStorage.getItem("token");
  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    const error = new Error(`Error en la solicitud: ${response.status}`);
    error.status = response.status;
    throw error;
  }
  const blob = await response.blob();
  if (blob.size === 0) throw new Error("El archivo está vacío");
  // Content-Disposition solo llega si el backend lo expone por CORS
  const disposition = response.headers.get("Content-Disposition") || "";
  const coincidencia = disposition.match(/filename="?([^";]+)"?/i);
  return { blob, filename: coincidencia ? coincidencia[1] : null };
};

export const descargarBlob = (url, filename) => {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};
