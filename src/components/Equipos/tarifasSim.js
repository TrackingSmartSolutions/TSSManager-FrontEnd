export const GRUPO_CLIENTES = 99;

export const TARIFAS_SIM = {
  POR_SEGUNDO: {
    etiqueta: "Por segundo",
    compania: "Telcel",
    medicion: "SALDO",
    grupoFijo: null,
    recargaDefault: 50,
    limiteAlertaMB: null,
  },
  SIN_LIMITE: {
    etiqueta: "Sin límite",
    compania: "Telcel",
    medicion: "DATOS",
    grupoFijo: null,
    recargaDefault: 50,
    limiteAlertaMB: null,
  },
  M2M_GLOBAL_15: {
    etiqueta: "M2M Global 15",
    compania: "M2M",
    medicion: "DATOS",
    grupoFijo: 0,
    recargaDefault: 50,
    limiteAlertaMB: 15,
  },
  MOVISTAR_PRO_16: {
    etiqueta: "Movistar PRO 16",
    compania: "Movistar",
    medicion: "DATOS",
    grupoFijo: 98,
    recargaDefault: 249,
    limiteAlertaMB: 12 * 1024,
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
