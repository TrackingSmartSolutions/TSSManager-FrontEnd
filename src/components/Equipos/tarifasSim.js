export const GRUPO_CLIENTES = 99;
// TSS-003: todas las SIM Telcel van en un solo grupo
export const GRUPO_TELCEL = 97;

export const TARIFAS_SIM = {
  POR_SEGUNDO: {
    etiqueta: "Por segundo",
    compania: "Telcel",
    medicion: "SALDO",
    grupoFijo: GRUPO_TELCEL,
    recargaDefault: 50,
    limiteAlertaMB: null,
    diaCorte: null,
  },
  SIN_LIMITE: {
    etiqueta: "Sin límite",
    compania: "Telcel",
    medicion: "DATOS",
    grupoFijo: GRUPO_TELCEL,
    recargaDefault: 50,
    limiteAlertaMB: null,
    diaCorte: null,
  },
  M2M_GLOBAL_15: {
    etiqueta: "M2M Global 15",
    compania: "M2M",
    medicion: "DATOS",
    grupoFijo: 0,
    recargaDefault: 50,
    limiteAlertaMB: 15,
    diaCorte: 10,
  },
  MOVISTAR_PRO_16: {
    etiqueta: "Movistar PRO 16",
    compania: "Movistar",
    medicion: "DATOS",
    grupoFijo: 98,
    recargaDefault: 249,
    limiteAlertaMB: 12 * 1024,
    diaCorte: 5,
  },
};

export const GRUPOS_RESERVADOS = [
  ...Object.values(TARIFAS_SIM)
    .map((t) => t.grupoFijo)
    .filter((g) => g !== null),
  GRUPO_CLIENTES,
];

export const getTarifa = (clave) => TARIFAS_SIM[clave] || null;

export const etiquetaTarifa = (clave) =>
  getTarifa(clave)?.etiqueta || clave || "N/A";

export const companiaTarifa = (clave) => getTarifa(clave)?.compania || "N/A";

export const usaDatos = (clave) => getTarifa(clave)?.medicion === "DATOS";

export const usaSaldo = (clave) => getTarifa(clave)?.medicion === "SALDO";

export const grupoFijoDe = (clave) => {
  const grupo = getTarifa(clave)?.grupoFijo;
  return grupo === undefined ? null : grupo;
};

export const tieneGrupoFijo = (clave) => grupoFijoDe(clave) !== null;

export const recargaDefaultDe = (clave) =>
  getTarifa(clave)?.recargaDefault ?? 50;

export const etiquetaGrupo = (grupo) => {
  if (grupo === null || grupo === undefined || grupo === "") return "N/A";
  const numero = Number(grupo);
  if (numero === GRUPO_CLIENTES) return `Grupo ${numero} (Clientes)`;
  const tarifa = Object.values(TARIFAS_SIM).find((t) => t.grupoFijo === numero);
  return tarifa ? `Grupo ${numero} (${tarifa.compania})` : `Grupo ${numero}`;
};

// --- Día de corte (TSS-001): M2M el 10, Movistar el 5; Telcel no tiene (ciclo de +30 días) ---

export const diaCorteDe = (clave) => getTarifa(clave)?.diaCorte ?? null;

export const tieneDiaCorte = (clave) => diaCorteDe(clave) !== null;

const pad2 = (n) => String(n).padStart(2, "0");

/** Fecha de hoy en la zona de México, como "YYYY-MM-DD". */
export const hoyMexico = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

/** Día de corte del mes siguiente a `fechaISO` ("YYYY-MM-DD"). */
export const corteMesSiguiente = (fechaISO, clave) => {
  const dia = diaCorteDe(clave);
  if (dia === null || !fechaISO) return null;
  const [anio, mes] = fechaISO.split("-").map(Number);
  const siguienteAnio = mes === 12 ? anio + 1 : anio;
  const siguienteMes = mes === 12 ? 1 : mes + 1;
  return `${siguienteAnio}-${pad2(siguienteMes)}-${pad2(dia)}`;
};

/** Vigencia por defecto en el alta: corte del mes siguiente (M2M/Movistar) o hoy (Telcel). */
export const vigenciaPorDefecto = (clave) => {
  const hoy = hoyMexico();
  return tieneDiaCorte(clave) ? corteMesSiguiente(hoy, clave) : hoy;
};
