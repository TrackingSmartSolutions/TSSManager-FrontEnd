// Catálogo de regímenes fiscales del SAT usado por clientes (Empresas) y emisores (Facturación).
// TSS-006: compartido para que los dos usen exactamente las mismas claves.

export const REGIMENES_FISCALES = [
  {
    clave: "605",
    descripcion: "Sueldos y Salarios e Ingresos Asimilados a Salarios",
  },
  { clave: "606", descripcion: "Arrendamiento" },
  { clave: "608", descripcion: "Demás ingresos" },
  {
    clave: "611",
    descripcion: "Ingresos por Dividendos (socios y accionistas)",
  },
  {
    clave: "612",
    descripcion:
      "Personas Físicas con Actividades Empresariales y Profesionales",
  },
  { clave: "614", descripcion: "Ingresos por intereses" },
  {
    clave: "615",
    descripcion: "Régimen de los ingresos por obtención de premios",
  },
  { clave: "616", descripcion: "Sin obligaciones fiscales" },
  { clave: "621", descripcion: "Incorporación Fiscal" },
  {
    clave: "622",
    descripcion: "Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras",
  },
  {
    clave: "626",
    descripcion: "Régimen Simplificado de Confianza (Persona Fisica)",
  },
  {
    clave: "627",
    descripcion: "Régimen Simplificado de Confianza (Persona Moral)",
  },
  {
    clave: "629",
    descripcion:
      "De los Regímenes Fiscales Preferentes y de las Empresas Multinacionales",
  },
  {
    clave: "630",
    descripcion: "Enajenación de acciones en bolsa de valores",
  },
  { clave: "601", descripcion: "General de Ley Personas Morales" },
  { clave: "603", descripcion: "Personas Morales con Fines no Lucrativos" },
  {
    clave: "607",
    descripcion: "Régimen de Enajenación o Adquisición de Bienes",
  },
  { clave: "609", descripcion: "Consolidación" },
  {
    clave: "620",
    descripcion:
      "Sociedades Cooperativas de Producción que optan por Diferir sus Ingresos",
  },
  { clave: "623", descripcion: "Opcional para Grupos de Sociedades" },
  { clave: "624", descripcion: "Coordinados" },
  { clave: "628", descripcion: "Hidrocarburos" },
  { clave: "NO_APLICA", descripcion: "No aplica" },
];

/** Claves de régimen de personas morales (igual que CalculadoraImpuestosService del backend). */
export const REGIMENES_PERSONA_MORAL = [
  "601",
  "603",
  "609",
  "620",
  "622",
  "623",
  "624",
  "627",
  "628",
];

/** RFC genéricos del SAT: exentos de la validación de largo contra el régimen. */
export const RFC_GENERICOS = ["XAXX010101000", "XEXX010101000"];

export const tipoPersonaDeRegimen = (clave) =>
  REGIMENES_PERSONA_MORAL.includes(String(clave || "").trim()) ? "MORAL" : "FISICA";

export const descripcionRegimen = (clave) => {
  const regimen = REGIMENES_FISCALES.find((r) => r.clave === clave);
  return regimen ? `${regimen.clave} - ${regimen.descripcion}` : clave || "Sin régimen";
};

/**
 * Valida que el régimen del emisor sea consistente con su RFC (12 = moral, 13 = física).
 * Devuelve el mensaje de error o null si es válido. Los RFC genéricos del SAT quedan exentos.
 */
export const validarRegimenContraRfc = (regimen, rfc) => {
  if (!regimen) return "El régimen fiscal es obligatorio";
  const rfcLimpio = String(rfc || "").trim().toUpperCase();
  if (RFC_GENERICOS.includes(rfcLimpio)) return null;
  const tipo = tipoPersonaDeRegimen(regimen);
  if (rfcLimpio.length === 12 && tipo !== "MORAL") {
    return "El RFC es de persona moral (12 caracteres), pero el régimen elegido es de persona física";
  }
  if (rfcLimpio.length === 13 && tipo !== "FISICA") {
    return "El RFC es de persona física (13 caracteres), pero el régimen elegido es de persona moral";
  }
  return null;
};
