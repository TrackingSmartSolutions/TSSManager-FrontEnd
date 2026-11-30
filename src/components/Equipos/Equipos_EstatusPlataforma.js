import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./Equipos_EstatusPlataforma.css";
import Header from "../Header/Header";
import Swal from "sweetalert2";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { API_BASE_URL } from "../Config/Config";
import html2pdf from "html2pdf.js";
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

const fetchWithToken = async (url, options = {}) => {
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  try {
    const response = await fetch(url, { ...options, headers });
    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `Error en la solicitud: ${response.status} - ${response.statusText} - ${errorText}`,
      );
      throw new Error(
        `Error en la solicitud: ${response.status} - ${response.statusText} - ${errorText}`,
      );
    }
    return response;
  } catch (error) {
    console.error("Error en fetch:", error);
    throw error;
  }
};

const useCountdown = (targetTime) => {
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!targetTime) {
      setTimeLeft(null);
      return;
    }

    const calculateTimeLeft = () => {
      const now = Date.now();
      const difference = targetTime - now;

      if (difference <= 0) {
        return null;
      }

      const hours = Math.floor(difference / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      return { hours, minutes, seconds };
    };

    setTimeLeft(calculateTimeLeft());

    const interval = setInterval(() => {
      const newTimeLeft = calculateTimeLeft();
      setTimeLeft(newTimeLeft);

      if (!newTimeLeft) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [targetTime]);

  return timeLeft;
};

// Componente Modal Base
const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
  closeOnOverlayClick = true,
}) => {
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const overlayStyle = {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1050,
  };

  let widthStyle = "500px";
  let maxWidthStyle = "95%";

  if (size === "sm") widthStyle = "400px";
  if (size === "md") widthStyle = "600px";
  if (size === "lg") widthStyle = "800px";
  if (size === "xl") widthStyle = "950px";

  const contentStyle = {
    backgroundColor: "white",
    borderRadius: "8px",
    padding: "20px",
    maxHeight: "95vh",
    overflowY: "auto",
    width: widthStyle,
    maxWidth: maxWidthStyle,
    position: "relative",
    boxShadow: "0 5px 15px rgba(0,0,0,0.5)",
    display: "flex",
    flexDirection: "column",
  };

  return (
    <div
      style={overlayStyle}
      onClick={closeOnOverlayClick ? onClose : () => {}}
    >
      <div style={contentStyle} onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "10px",
            borderBottom: "1px solid #dee2e6",
            paddingBottom: "10px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}>
            {title}
          </h2>
          <button
            onClick={onClose}
            style={{
              border: "none",
              background: "none",
              fontSize: "1.2rem",
              cursor: "pointer",
              color: "#6c757d",
              padding: "0 5px",
            }}
          >
            ✕
          </button>
        </div>
        <div
          style={{
            flex: 1,
            overflowY: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

// Modal de Vista Previa
const PdfPreviewModal = ({ isOpen, onClose, pdfUrl, onDownload }) => {
  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Vista previa"
      size="xl"
      closeOnOverlayClick={false}
    >
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginBottom: "10px",
          }}
        >
          <button
            type="button"
            onClick={onDownload}
            className="estatusplataforma-btn estatusplataforma-btn-pdf"
            style={{ display: "flex", alignItems: "center", gap: "5px" }}
          >
            Descargar PDF
          </button>
        </div>

        <div
          style={{
            border: "1px solid #ddd",
            borderRadius: "4px",
            overflow: "hidden",
            height: "75vh",
          }}
        >
          <iframe
            src={`${pdfUrl}#view=FitH&navpanes=0&toolbar=0`}
            title="Vista Previa"
            width="100%"
            height="100%"
            style={{ border: "none" }}
          />
        </div>
      </div>
    </Modal>
  );
};

const processEquiposPorMotivo = (equiposOffline) => {
  const motivoCount = {};

  equiposOffline.forEach((equipo) => {
    const motivo = equipo.motivo || "Sin motivo especificado";
    motivoCount[motivo] = (motivoCount[motivo] || 0) + 1;
  });

  return Object.entries(motivoCount)
    .map(([motivo, cantidad]) => ({ motivo, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad);
};

const formatDesfase = (minutos) => {
  const totalMin = Number.parseInt(minutos, 10);
  if (Number.isNaN(totalMin)) return null;

  if (totalMin < 60) return `${totalMin} min`;

  const horas = Math.floor(totalMin / 60);
  const minRestantes = totalMin % 60;

  if (horas < 24) {
    return minRestantes > 0 ? `${horas} h ${minRestantes} min` : `${horas} h`;
  }

  const dias = Math.floor(horas / 24);
  const horasRestantes = horas % 24;

  return horasRestantes > 0 ? `${dias} d ${horasRestantes} h` : `${dias} d`;
};

const CheckEquiposSidePanel = ({
  isOpen,
  onClose,
  equipos,
  setModals,
  closeModal,
  fetchData,
  lastCheckTime,
  setLastCheckTime,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState("Todos");
  const [equiposStatus, setEquiposStatus] = useState(() => {
    const savedData = localStorage.getItem("checklist_temp_data");
    return savedData ? JSON.parse(savedData) : {};
  });
  const [isSaving, setIsSaving] = useState(false);

  const platformMap = {
    TRACKERKING: "TrackerKing",
    TRACK_SOLID: "Track Solid",
    WHATSGPS: "WhatsGPS",
    JOINTCLOUD: "JointCloud",
  };

  const allPlatforms = [
    ...new Set(equipos.map((e) => e.plataforma?.nombrePlataforma)),
  ].filter((p) => p && p.trim() !== "");

  const hasSinPlataforma = equipos.some(
    (e) =>
      !e.plataforma?.nombrePlataforma ||
      e.plataforma?.nombrePlataforma.trim() === "",
  );
  const plataformas = hasSinPlataforma
    ? ["Todos", ...allPlatforms.sort(), "Sin plataforma"]
    : ["Todos", ...allPlatforms.sort()];
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const nextCheckTime = lastCheckTime
    ? lastCheckTime + 6 * 60 * 60 * 1000
    : null;
  const countdown = useCountdown(nextCheckTime);

  const formatCountdown = (countdown) => {
    if (!countdown) return "";
    const { hours, minutes, seconds } = countdown;
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    else if (minutes > 0) return `${minutes}m ${seconds}s`;
    else return `${seconds}s`;
  };

  const refreshEquipos = useCallback(async () => {
    try {
      const response = await fetchWithToken(
        `${API_BASE_URL}/equipos/dashboard-estatus`,
      );
      const data = await response.json();
      if (isOpen) setRefreshTrigger((prev) => prev + 1);
    } catch (error) {
      console.error("Error refreshing equipos:", error);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) refreshEquipos();
  }, [isOpen, refreshEquipos]);

  useEffect(() => {
    localStorage.setItem("checklist_temp_data", JSON.stringify(equiposStatus));
  }, [equiposStatus]);

  useEffect(() => {
    if (isOpen && equipos.length > 0) {
      setEquiposStatus((prevStatus) => {
        const newStatus = { ...prevStatus };
        equipos.forEach((equipo) => {
          if (!newStatus[equipo.id]) {
            newStatus[equipo.id] = { status: null, motivo: "" };
          }
        });
        return newStatus;
      });
    }
  }, [isOpen, equipos, equipos.length]);

  useEffect(() => {
    if (countdown === null && lastCheckTime && isOpen) {
      setTimeout(() => {
        refreshEquipos();
      }, 1000);
    }
  }, [countdown, lastCheckTime, isOpen, refreshEquipos]);

  const filteredEquipos = equipos
    .filter((equipo) => {
      if (selectedPlatform === "Todos") return true;
      if (selectedPlatform === "Sin plataforma")
        return (
          !equipo.plataforma?.nombrePlataforma ||
          equipo.plataforma?.nombrePlataforma.trim() === ""
        );
      return equipo.plataforma?.nombrePlataforma === selectedPlatform;
    })
    .sort((a, b) => {
      const nombreA = a.nombre ? a.nombre.toLowerCase() : "";
      const nombreB = b.nombre ? b.nombre.toLowerCase() : "";
      return nombreA.localeCompare(nombreB);
    });

  const handleStatusChange = (equipoId, newStatus) => {
    const equipo = equipos.find((e) => e.id === equipoId);
    const isEditing = equiposStatus[equipoId]?.status === newStatus;

    setModals((prev) => ({
      ...prev,
      confirmarCambio: {
        isOpen: true,
        equipoNombre: equipo.nombre,
        nuevoEstatus: newStatus ? "REPORTANDO" : "NO_REPORTANDO",
        motivo: newStatus ? "" : equiposStatus[equipoId]?.motivo || "",
        isEditing: isEditing,
        onConfirm: (selectedMotivo) => {
          if (newStatus === false && !selectedMotivo.trim()) {
            Swal.fire({
              icon: "warning",
              title: "Advertencia",
              text: "Debe seleccionar un motivo para equipos no reportando.",
            });
            return;
          }
          setEquiposStatus((prevStatus) => ({
            ...prevStatus,
            [equipoId]: { status: newStatus, motivo: selectedMotivo || "" },
          }));
          closeModal("confirmarCambio");
        },
      },
    }));
  };

  const handleAutoCompletarApis = async () => {
    try {
      Swal.fire({
        title: "Consultando plataformas...",
        text: "Obteniendo estatus en vivo de Tracksolid, WhatsGPS y Fulltrack...",
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      const response = await fetchWithToken(
        `${API_BASE_URL}/equipos/consultar-apis-gps`,
      );
      const dataApis = await response.json();

      const normalizarPlataforma = (nombre) =>
        String(nombre || "")
          .toUpperCase()
          .replace(/[^A-Z]/g, "");

      // TSS-005: Fulltrack consulta los equipos de las plataformas "Fulltrack" y "F/Basic"
      const PLATAFORMAS_API = ["TRACKSOLID", "WHATSGPS", "FULLTRACK", "FBASIC"];

      setEquiposStatus((prevStatus) => {
        const newStatus = { ...prevStatus };
        let actualizados = 0;
        let omitidos = 0;
        let noEncontrados = 0;

        equipos.forEach((equipo) => {
          const imeiLimpio = equipo.imei ? String(equipo.imei).trim() : null;
          const plataformaEquipo = normalizarPlataforma(
            equipo.plataforma?.nombrePlataforma,
          );

          if (!PLATAFORMAS_API.includes(plataformaEquipo)) {
            omitidos++;
            return;
          }

          if (imeiLimpio && dataApis[imeiLimpio]) {
            const apiInfo = dataApis[imeiLimpio];
            const isOnline = apiInfo.status === "ONLINE";
            const isRetrasado = apiInfo.retrasado === "true";

            newStatus[equipo.id] = {
              status: isOnline,
              motivo: isOnline
                ? ""
                : apiInfo.motivo || "Sin reporte en plataforma",
              retrasado: isRetrasado,
              ultimaConexion: apiInfo.ultimaConexion,
              ultimoFix: apiInfo.ultimoFix,
              desfaseMinutos: apiInfo.desfaseMinutos,
            };
            actualizados++;
          } else {
            noEncontrados++;
            console.warn(
              `El IMEI ${imeiLimpio} del equipo ${equipo.nombre} no se encontró en las plataformas GPS.`,
            );
          }
        });

        Swal.fire({
          icon: "success",
          title: "¡Autocompletado exitoso!",
          text:
            `Se verificó el estatus de ${actualizados} equipos. ` +
            (omitidos > 0
              ? `${omitidos} equipos no pertenecen a Tracksolid, WhatsGPS ni Fulltrack y deben marcarse manualmente. `
              : "") +
            (noEncontrados > 0
              ? `${noEncontrados} equipos de esas plataformas no se encontraron en su plataforma (o no respondió) y deben revisarse manualmente. `
              : "") +
            "Revisa la tabla y haz clic en Guardar Checklist.",
        });

        return newStatus;
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error de conexión",
        text:
          "Hubo un problema comunicándose con las plataformas: " +
          error.message,
      });
    }
  };

  const handleSaveChecklist = async () => {
    const equiposConStatus = Object.entries(equiposStatus)
      .filter(([_, data]) => data.status !== null)
      .map(([equipoId, data]) => ({
        equipoId: Number.parseInt(equipoId),
        // Aquí es donde mandas "REPORTANDO" O "NO_REPORTANDO" al POST /api/equipos/estatus
        status: data.status ? "REPORTANDO" : "NO_REPORTANDO",
        motivo: data.motivo || null,
      }));

    if (equiposConStatus.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "Advertencia",
        text: "Debes asignar un estatus a al menos un equipo antes de guardar.",
      });
      return;
    }

    const equiposSinMotivo = equiposConStatus.filter(
      (e) =>
        e.status === "NO_REPORTANDO" && (!e.motivo || e.motivo.trim() === ""),
    );
    if (equiposSinMotivo.length > 0) {
      Swal.fire({
        icon: "warning",
        title: "Advertencia",
        text: "Todos los equipos marcados como 'NO_REPORTANDO' deben tener un motivo.",
      });
      return;
    }

    setIsSaving(true);
    try {
      await fetchWithToken(`${API_BASE_URL}/equipos/estatus`, {
        method: "POST",
        body: JSON.stringify(equiposConStatus),
      });

      Swal.fire({
        icon: "success",
        title: "Éxito",
        text: `Se ha guardado el checklist de ${equiposConStatus.length} equipos.`,
      });
      localStorage.removeItem("checklist_temp_data");
      setEquiposStatus({});
      const currentTime = Date.now();
      setLastCheckTime(currentTime);
      fetchData();
      closeModal("checkEquipos");
    } catch (error) {
      console.error("Error al guardar checklist:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message || "Error al guardar el checklist",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const canCheck = !lastCheckTime || countdown === null;
  const allEquiposHaveStatus =
    equipos.length > 0 &&
    equipos.every(
      (equipo) =>
        equiposStatus[equipo.id]?.status !== null &&
        equiposStatus[equipo.id]?.status !== undefined,
    );
  const hasPendingMotives = equipos.some(
    (equipo) =>
      equiposStatus[equipo.id]?.status === false &&
      equiposStatus[equipo.id]?.motivo === "Sin reporte en plataforma",
  );

  return (
    <>
      {isOpen && (
        <div
          className="estatusplataforma-side-panel-overlay"
          onClick={onClose}
        ></div>
      )}

      <div
        className={`estatusplataforma-side-panel ${isOpen ? "estatusplataforma-side-panel-open" : ""}`}
      >
        <div className="estatusplataforma-side-panel-header">
          <h2 className="estatusplataforma-side-panel-title">
            Selecciona la plataforma
          </h2>
          {countdown && (
            <div
              style={{
                fontSize: "12px",
                color: "#6b7280",
                marginTop: "4px",
                textAlign: "center",
              }}
            >
              Próximo check disponible en:{" "}
              <span style={{ color: "#3b82f6", fontWeight: "bold" }}>
                {formatCountdown(countdown)}
              </span>
            </div>
          )}
          <button
            className="estatusplataforma-side-panel-close"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="estatusplataforma-side-panel-content">
          <div style={{ flexShrink: 0 }}>
            <div className="estatusplataforma-side-panel-form-group">
              <label htmlFor="plataforma">Plataforma</label>
              <select
                id="plataforma"
                value={selectedPlatform}
                onChange={(e) => setSelectedPlatform(e.target.value)}
                className="estatusplataforma-side-panel-form-control"
              >
                {plataformas.map((plataforma) => (
                  <option key={plataforma} value={plataforma}>
                    {platformMap[plataforma] || plataforma || "Sin Plataforma"}
                  </option>
                ))}
              </select>
            </div>

            <div className="estatusplataforma-side-panel-form-group">
              <div
                className="estatusplataforma-progress-info"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>
                  Progreso total:{" "}
                  {
                    Object.values(equiposStatus).filter(
                      (s) => s.status !== null,
                    ).length
                  }{" "}
                  / {equipos.length} equipos
                </span>

                <button
                  type="button"
                  onClick={handleAutoCompletarApis}
                  disabled={!canCheck}
                  style={{
                    backgroundColor: canCheck ? "#3b82f6" : "#9ca3af",
                    color: "white",
                    border: "none",
                    padding: "6px 12px",
                    borderRadius: "4px",
                    cursor: canCheck ? "pointer" : "not-allowed",
                    fontSize: "12px",
                    fontWeight: "bold",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  Autocompletar con GPS
                </button>
              </div>
            </div>
          </div>

          <div className="estatusplataforma-side-panel-table-container">
            <table className="estatusplataforma-side-panel-table">
              <thead>
                <tr>
                  <th>Equipo</th>
                  <th>Reportando</th>
                  <th>No Reportando</th>
                </tr>
              </thead>
              <tbody>
                {canCheck ? (
                  filteredEquipos.length > 0 ? (
                    filteredEquipos.map((equipo) => (
                      <tr
                        key={equipo.id}
                        style={{
                          backgroundColor:
                            equiposStatus[equipo.id]?.status === true
                              ? equiposStatus[equipo.id]?.retrasado
                                ? "#fef08a"
                                : "#f0fdf4"
                              : equiposStatus[equipo.id]?.status === false
                                ? equiposStatus[equipo.id]?.motivo ===
                                    "Sin reporte en plataforma" ||
                                  equiposStatus[equipo.id]?.motivo ===
                                    "Sin respuesta"
                                  ? "#fef08a"
                                  : "#fef2f2"
                                : "transparent",
                          transition: "background-color 0.3s",
                        }}
                      >
                        <td>
                          <div className="estatusplataforma-equipo-info">
                            <div className="estatusplataforma-equipo-nombre">
                              {equipo.codigo}
                            </div>
                            <div className="estatusplataforma-equipo-detalle">
                              {equipo.nombre}
                            </div>
                            {equiposStatus[equipo.id]?.retrasado &&
                              equiposStatus[equipo.id]?.status === true && (
                                <div
                                  style={{
                                    fontSize: "11px",
                                    color: "#a16207",
                                    marginTop: "2px",
                                  }}
                                >
                                  Desfase GPS:{" "}
                                  {formatDesfase(
                                    equiposStatus[equipo.id].desfaseMinutos,
                                  ) ?? "N/D"}{" "}
                                  · última ubicación{" "}
                                  {equiposStatus[equipo.id].ultimoFix}
                                </div>
                              )}
                          </div>
                        </td>
                        <td className="estatusplataforma-status-cell">
                          <div
                            className="estatusplataforma-status-radio-container"
                            onClick={() => handleStatusChange(equipo.id, true)}
                            style={{ cursor: "pointer" }}
                          >
                            <input
                              type="radio"
                              name={`status-${equipo.id}`}
                              checked={
                                equiposStatus[equipo.id]?.status === true
                              }
                              readOnly
                              className="estatusplataforma-status-radio estatusplataforma-status-radio-green"
                            />
                            <span className="estatusplataforma-status-checkmark estatusplataforma-green">
                              ✓
                            </span>
                          </div>
                        </td>
                        <td className="estatusplataforma-status-cell">
                          <div
                            className="estatusplataforma-status-radio-container"
                            onClick={() => handleStatusChange(equipo.id, false)}
                            style={{ cursor: "pointer" }}
                          >
                            <input
                              type="radio"
                              name={`status-${equipo.id}`}
                              checked={
                                equiposStatus[equipo.id]?.status === false
                              }
                              readOnly
                              className="estatusplataforma-status-radio estatusplataforma-status-radio-red"
                            />
                            <span className="estatusplataforma-status-checkmark estatusplataforma-red">
                              ✗
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" className="estatusplataforma-no-data">
                        <div>
                          El checklist ya se realizó.
                          {countdown ? (
                            <div
                              style={{
                                marginTop: "8px",
                                fontSize: "14px",
                                fontWeight: "bold",
                                color: "#3b82f6",
                              }}
                            >
                              Próximo check disponible en:{" "}
                              {formatCountdown(countdown)}
                            </div>
                          ) : (
                            <div
                              style={{
                                marginTop: "8px",
                                fontSize: "14px",
                                color: "#22c55e",
                              }}
                            >
                              ¡Ya puedes realizar un nuevo check!
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                ) : (
                  <tr>
                    <td colSpan="3" className="estatusplataforma-no-data">
                      El checklist ya se realizó. Espera 6 horas para volver a
                      realizarlo :).
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="estatusplataforma-side-panel-footer">
          <button
            type="button"
            onClick={handleSaveChecklist}
            className="estatusplataforma-btn estatusplataforma-btn-primary estatusplataforma-btn-full-width"
            disabled={
              !canCheck ||
              filteredEquipos.length === 0 ||
              isSaving ||
              !allEquiposHaveStatus ||
              hasPendingMotives
            }
            style={{
              opacity:
                !canCheck ||
                filteredEquipos.length === 0 ||
                isSaving ||
                !allEquiposHaveStatus ||
                hasPendingMotives
                  ? 0.5
                  : 1,
              cursor:
                !canCheck ||
                filteredEquipos.length === 0 ||
                isSaving ||
                !allEquiposHaveStatus ||
                hasPendingMotives
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            {isSaving
              ? "Guardando..."
              : countdown
                ? `Disponible en ${formatCountdown(countdown)}`
                : !allEquiposHaveStatus
                  ? `Selecciona todos los equipos (${equipos.filter((e) => equiposStatus[e.id]?.status !== null).length}/${equipos.length})`
                  : hasPendingMotives
                    ? "Corrige el motivo de los equipos en amarillo"
                    : "Guardar checklist"}
          </button>
        </div>
      </div>
    </>
  );
};

// Modal de Confirmación de Cambio de Estatus
const ConfirmarCambioEstatusModal = ({
  isOpen,
  onClose,
  onConfirm,
  equipoNombre,
  nuevoEstatus,
  motivo,
  onMotivoChange,
  isEditing,
}) => {
  const motivosOptions = [
    "Batería interna baja",
    "Desconexión de fuente",
    "Zona de baja cobertura",
    "Sin saldo",
    "Perdido",
    "Expirado",
    "Apagado",
    "En reparación",
    "Falla del equipo",
    "Sin Plataforma",
    "Sin reporte en plataforma",
    "Sin respuesta",
    "En modo ahorro de energía",
  ];

  const handleConfirm = () => {
    onConfirm(motivo);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Confirmar cambio de estatus"
      size="sm"
      closeOnOverlayClick={false}
    >
      <div className="estatusplataforma-confirmar-eliminacion">
        <div className="estatusplataforma-confirmation-content">
          <p className="estatusplataforma-confirmation-message">
            {isEditing && nuevoEstatus === "NO_REPORTANDO"
              ? `Editar el motivo de fallo precargado para el equipo ${equipoNombre}:`
              : `¿Seguro que quieres cambiar el estatus de reporte de ${equipoNombre} a ${nuevoEstatus}?`}
          </p>

          {nuevoEstatus === "NO_REPORTANDO" && (
            <div
              className="estatusplataforma-modal-form-group"
              style={{ width: "100%", marginTop: "1rem" }}
            >
              <label htmlFor="motivo">
                Motivo: <span style={{ color: "red" }}>*</span>
              </label>
              <select
                id="motivo"
                value={motivo || ""}
                onChange={(e) => onMotivoChange(e.target.value)}
                className="estatusplataforma-modal-form-control"
                required
              >
                <option value="">Seleccionar motivo</option>
                {motivosOptions.map((motivoOption) => (
                  <option key={motivoOption} value={motivoOption}>
                    {motivoOption}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="estatusplataforma-modal-form-actions">
            <button
              type="button"
              onClick={onClose}
              className="estatusplataforma-btn estatusplataforma-btn-cancel"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="estatusplataforma-btn estatusplataforma-btn-confirm"
            >
              Confirmar
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

const formatDateTime = (isoString) => {
  if (!isoString) return "";

  const date = new Date(isoString);
  const options = {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };

  return date.toLocaleDateString("es-MX", options);
};

// Componente Principal
const EquiposEstatusPlataforma = () => {
  const navigate = useNavigate();
  const chartRefs = useRef({});
  const [visibleRows, setVisibleRows] = useState(50);
  const [equiposVersion, setEquiposVersion] = useState(0);

  const [equiposData, setEquiposData] = useState({
    estatusPorCliente: [],
    equiposPorPlataforma: [],
    equiposOffline: [],
    equiposPorMotivo: [],
    equiposParaCheck: [],
    fechaUltimoCheck: null,
  });

  const [modals, setModals] = useState({
    checkEquipos: { isOpen: false },
    confirmarCambio: {
      isOpen: false,
      equipoNombre: "",
      nuevoEstatus: "",
      motivo: "",
      isEditing: false,
      onConfirm: null,
    },
  });

  const [lastCheckTime, setLastCheckTime] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pdfPreview, setPdfPreview] = useState({
    isOpen: false,
    url: null,
    filename: "",
  });

  const fetchData = async () => {
    try {
      setIsLoading(true);

      const dashboardResponse = await fetchWithToken(
        `${API_BASE_URL}/equipos/dashboard-estatus`,
      );
      const dashboardData = await dashboardResponse.json();

      setEquiposData({
        estatusPorCliente: dashboardData.estatusPorCliente || [],
        equiposPorPlataforma: (dashboardData.equiposPorPlataforma || []).filter(
          (item) =>
            item.plataforma &&
            item.plataforma.trim() !== "" &&
            item.plataforma !== "Sin Plataforma",
        ),
        equiposOffline: dashboardData.equiposOffline || [],
        equiposPorMotivo: processEquiposPorMotivo(
          dashboardData.equiposOffline || [],
        ),
        equiposParaCheck: dashboardData.equiposParaCheck || [],
        fechaUltimoCheck: dashboardData.fechaUltimoCheck,
      });

      setLastCheckTime(
        dashboardData.fechaUltimoCheck
          ? new Date(dashboardData.fechaUltimoCheck).getTime()
          : null,
      );
    } catch (error) {
      console.error("Error loading dashboard:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No se pudieron cargar los datos",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const preloadData = async () => {
      try {
        await fetchWithToken(`${API_BASE_URL}/equipos/dashboard-estatus`);
      } catch (error) {
        console.log("Precarga silenciosa falló");
      }
    };

    const timer = setTimeout(preloadData, 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    // Resetear las filas visibles cuando cambien los equipos offline
    setVisibleRows(50);
  }, [equiposData.equiposOffline.length]);

  const notifyEquiposUpdate = useCallback(() => {
    setEquiposVersion((prev) => prev + 1);
    if (modals.checkEquipos.isOpen) {
      fetchData();
    }
  }, [modals.checkEquipos.isOpen, fetchData]);

  useEffect(() => {
    window.notifyEquiposUpdate = notifyEquiposUpdate;
    return () => {
      delete window.notifyEquiposUpdate;
    };
  }, [notifyEquiposUpdate]);

  const openModal = (modalType, data = {}) => {
    setModals((prev) => ({
      ...prev,
      [modalType]: { isOpen: true, ...data },
    }));
  };

  const closeModal = (modalType) => {
    setModals((prev) => ({
      ...prev,
      [modalType]: { isOpen: false },
    }));
  };

  const handleCheckEquipos = () => {
    openModal("checkEquipos");
  };

  const handleSaveChecklist = async (equiposConStatus) => {
    try {
      await fetchWithToken(`${API_BASE_URL}/equipos/estatus`, {
        method: "POST",
        body: JSON.stringify(equiposConStatus),
      });
      fetchData();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message,
      });
    }
  };

  const handleGeneratePDF = async () => {
    Swal.fire({
      title: "Generando vista previa...",
      text: "Por favor espere",
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    const element = document.createElement("div");
    const chartImages = await Promise.all([
      getChartImage("estatusClienteChart"),
      getChartImage("plataformaChart"),
    ]);

    const currentDate = new Date().toLocaleDateString("es-MX", {
      timeZone: "America/Mexico_City",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const totalEquiposOffline = equiposData.equiposOffline.length;
    const totalEquiposOnline = equiposData.estatusPorCliente.reduce(
      (acc, cliente) => acc + cliente.enLinea,
      0,
    );
    const totalEquipos = totalEquiposOnline + totalEquiposOffline;

    element.innerHTML = `
    <style>
      .pdf-page {
        position: relative;
        width: 100%;
        box-sizing: border-box;
      }
      
      table { 
        width: 100%; 
        border-collapse: collapse; 
      }
      
      tr { 
        page-break-inside: avoid !important; 
        break-inside: avoid !important;
      }
      
      thead { 
        display: table-header-group; 
      }
      
      .page-break {
        page-break-before: always;
        break-before: always; 
      }

      .footer-fixed {
        position: absolute;
        bottom: 0px;        
        left: 0;
        width: 100%;
        text-align: center;
        font-size: 12px;
        color: #9ca3af;
        border-top: 1px solid #e5e7eb;
        padding-top: 10px;  
        padding-bottom: 0px;
      }
    </style>

    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; line-height: 1.4;">
      
      <div class="pdf-page" style="padding: 20px; height: 980px; display: flex; flex-direction: column;">
        
        <div style="text-align: center; margin-bottom: 20px; border-bottom: 3px solid #2563eb; padding-bottom: 10px;">
          <h1 style="margin: 0; font-size: 28px; color: #1e40af; font-weight: bold;">
            Reporte de Estatus de Plataforma
          </h1>
          <p style="margin: 5px 0 0 0; font-size: 16px; color: #6b7280;">
            Generado el ${currentDate}
          </p>
        </div>

        <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
           <div style="flex: 1; display: flex; flex-direction: column;">
            <h2 style="margin: 0 0 10px 0; font-size: 18px; color: #374151; text-align: center; 
                       background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%); 
                       padding: 8px; border-radius: 8px; border-left: 4px solid #3b82f6;">
              📊 Estatus por Cliente
            </h2>
            <div style="flex: 1; display: flex; justify-content: center; align-items: center; 
                        background: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); 
                        padding: 10px;">
              <img src="${chartImages[0]}" style="max-width: 100%; max-height: 230px; height: auto; object-fit: contain;" />
            </div>
          </div>

          <div style="margin: 5px 0; padding: 8px; background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); border-radius: 10px; border-left: 4px solid #0ea5e9;">
            <div style="display: flex; justify-content: center; gap: 40px; flex-wrap: wrap;">
              <div style="text-align: center; min-width: 100px;">
                <div style="font-size: 20px; font-weight: bold; color: #22c55e;">${totalEquiposOnline}</div>
                <div style="font-size: 11px; color: #374151;">Online</div>
              </div>
              <div style="text-align: center; min-width: 100px;">
                <div style="font-size: 20px; font-weight: bold; color: #ef4444;">${totalEquiposOffline}</div>
                <div style="font-size: 11px; color: #374151;">Offline</div>
              </div>
              <div style="text-align: center; min-width: 100px;">
                <div style="font-size: 20px; font-weight: bold; color: #3b82f6;">${totalEquipos}</div>
                <div style="font-size: 11px; color: #374151;">Total</div>
              </div>
            </div>
          </div>

          <div style="flex: 1; display: flex; flex-direction: column;">
            <h2 style="margin: 0 0 10px 0; font-size: 18px; color: #374151; text-align: center; 
                       background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%); 
                       padding: 8px; border-radius: 8px; border-left: 4px solid #10b981;">
              🖥️ Equipos por Plataforma
            </h2>
            <div style="flex: 1; display: flex; justify-content: center; align-items: center; 
                        background: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); 
                        padding: 10px;">
              <img src="${chartImages[1]}" style="max-width: 100%; max-height: 230px; height: auto; object-fit: contain;" />
            </div>
          </div>
        </div>

        <div class="footer-fixed">
          Página 1 de 2 - Análisis Gráfico
        </div>
      </div>

      <div class="page-break pdf-page" style="padding: 20px; min-height: 980px; display: flex; flex-direction: column;">
        
        <div style="text-align: center; margin-bottom: 25px; border-bottom: 2px solid #ef4444; padding-bottom: 15px;">
          <h2 style="margin: 0; font-size: 24px; color: #dc2626; font-weight: bold;">
            ⚠️ Equipos Offline - Detalle
          </h2>
          <p style="margin: 8px 0 0 0; font-size: 14px; color: #6b7280;">
            Total de equipos sin conexión: ${equiposData.equiposOffline.length}
          </p>
        </div>

        <div style="margin-bottom: 25px;">
           <h3 style="margin: 0 0 15px 0; font-size: 18px; color: #7c2d12; 
                    background: linear-gradient(135deg, #fed7aa 0%, #fdba74 100%); 
                    padding: 10px; border-radius: 6px; border-left: 4px solid #ea580c; text-align: center;">
            📈 Distribución por Motivos de Desconexión
          </h3>
          ${
            equiposData.equiposPorMotivo.length > 0
              ? `
            <table style="width: 100%; border-collapse: collapse; font-size: 12px; 
                          background: #ffffff; border-radius: 8px; overflow: hidden; 
                          box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
              <thead>
                <tr style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); color: #92400e;">
                  <th style="border: 1px solid #f59e0b; padding: 12px 8px; font-weight: bold; text-align: left;">Motivo</th>
                  <th style="border: 1px solid #f59e0b; padding: 12px 8px; font-weight: bold; text-align: center; width: 100px;">Cantidad</th>
                  <th style="border: 1px solid #f59e0b; padding: 12px 8px; font-weight: bold; text-align: center; width: 100px;">Porcentaje</th>
                </tr>
              </thead>
              <tbody>
                ${equiposData.equiposPorMotivo
                  .map(
                    (item, index) => `
                  <tr style="background-color: ${index % 2 === 0 ? "#ffffff" : "#fffbeb"}; border-bottom: 1px solid #fde68a;">
                    <td style="border: 1px solid #fde68a; padding: 10px 8px;">${item.motivo}</td>
                    <td style="border: 1px solid #fde68a; padding: 10px 8px; text-align: center; font-weight: bold; color: #dc2626;">${item.cantidad}</td>
                    <td style="border: 1px solid #fde68a; padding: 10px 8px; text-align: center; color: #7c2d12;">${((item.cantidad / equiposData.equiposOffline.length) * 100).toFixed(1)}%</td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          `
              : `<div style="text-align: center; color: #6b7280; font-style: italic;">No hay datos</div>`
          }
        </div>

        <div style="flex: 1;">
          <table style="width: 100%; border-collapse: collapse; font-size: 11px; 
                        background: #ffffff; border-radius: 8px; 
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
            <thead>
              <tr style="background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%); color: #991b1b;">
                <th style="border: 1px solid #f87171; padding: 12px 8px; font-weight: bold; text-align: left; width: 18%;">Cliente</th>
                <th style="border: 1px solid #f87171; padding: 12px 8px; font-weight: bold; text-align: left; width: 25%;">Nombre del Equipo</th>
                <th style="border: 1px solid #f87171; padding: 12px 8px; font-weight: bold; text-align: center; width: 15%;">Plataforma</th>
                <th style="border: 1px solid #f87171; padding: 12px 8px; font-weight: bold; text-align: center; width: 12%;">Estado</th>
                <th style="border: 1px solid #f87171; padding: 12px 8px; font-weight: bold; text-align: left; width: 30%;">Motivo</th>
              </tr>
            </thead>
            <tbody>
              ${equiposData.equiposOffline
                .map(
                  (e, index) => `
                <tr style="background-color: ${index % 2 === 0 ? "#ffffff" : "#fef2f2"}; border-bottom: 1px solid #fee2e2;">
                  <td style="border: 1px solid #fecaca; padding: 10px 8px; word-wrap: break-word; font-weight: 500;">${e.cliente}</td>
                  <td style="border: 1px solid #fecaca; padding: 10px 8px; word-wrap: break-word;">${e.nombre}</td>
                  <td style="border: 1px solid #fecaca; padding: 10px 8px; text-align: center; font-weight: 500;">${e.plataforma}</td>
                  <td style="border: 1px solid #fecaca; padding: 10px 8px; text-align: center;">
                    <span style="color: #dc2626; font-size: 16px; font-weight: bold;">✗</span>
                  </td>
                  <td style="border: 1px solid #fecaca; padding: 10px 8px; word-wrap: break-word; color: #7f1d1d;">${e.motivo}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div style="margin-top: auto; text-align: center; font-size: 12px; color: #9ca3af; 
                    border-top: 1px solid #e5e7eb; padding-top: 15px; page-break-inside: avoid;">
          <div>Página 2 de 2 - Detalle de Equipos Offline</div>
          <div style="margin-top: 5px; font-size: 10px;">
            Reporte generado automáticamente - ${new Date().toLocaleString("es-MX", { timeZone: "America/Mexico_City" })}
          </div>
        </div>
      </div>
    </div>
  `;

    const opt = {
      margin: [0.5, 0.4, 0.5, 0.4],
      filename: `reporte_estatus_${new Date().toISOString().split("T")[0]}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        letterRendering: true,
        scrollY: 0,
        windowWidth: 800,
      },
      jsPDF: {
        unit: "in",
        format: "a4",
        orientation: "portrait",
        compress: true,
      },
      pagebreak: { mode: ["css", "legacy"] },
    };

    try {
      const blobUrl = await html2pdf().set(opt).from(element).output("bloburl");

      setPdfPreview({
        isOpen: true,
        url: blobUrl,
        filename: opt.filename,
      });

      Swal.close();
    } catch (error) {
      console.error("Error al generar PDF:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No se pudo generar la vista previa del PDF",
      });
    }
  };

  const handleDownloadFromPreview = () => {
    if (pdfPreview.url) {
      const a = document.createElement("a");
      a.href = pdfPreview.url;
      a.download = pdfPreview.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      Swal.fire({
        icon: "success",
        title: "Descarga iniciada",
        timer: 2000,
        showConfirmButton: false,
      });
    }
  };

  const handleClosePreview = () => {
    if (pdfPreview.url) {
      window.URL.revokeObjectURL(pdfPreview.url);
    }
    setPdfPreview({ isOpen: false, url: null, filename: "" });
  };

  const getChartImage = (chartId) => {
    return new Promise((resolve) => {
      const chartInstance = chartRefs.current[chartId];
      if (chartInstance) {
        const canvas = chartInstance.canvas;
        const ctx = canvas.getContext("2d");
        const tempCanvas = document.createElement("canvas");
        const scale = 4;
        tempCanvas.width = canvas.width * scale;
        tempCanvas.height = canvas.height * scale;

        const tempCtx = tempCanvas.getContext("2d");
        tempCtx.scale(scale, scale);

        chartInstance.draw();
        tempCtx.drawImage(canvas, 0, 0);

        resolve(tempCanvas.toDataURL("image/png", 1.0));
      } else {
        const canvas = document.querySelector(`#${chartId} canvas`);
        if (canvas) {
          resolve(canvas.toDataURL("image/png", 1.0));
        } else {
          resolve(
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
          );
        }
      }
    });
  };

  const estatusClienteChartData = {
    labels: equiposData.estatusPorCliente.map((item) => {
      return item.cliente.length > 18
        ? item.cliente.substring(0, 18) + "..."
        : item.cliente;
    }),
    datasets: [
      {
        label: "En Línea",
        data: equiposData.estatusPorCliente.map((item) => item.enLinea),
        backgroundColor: "#4CAF50",
        borderColor: "#4CAF50",
        borderWidth: 1,
      },
      {
        label: "Fuera de Línea",
        data: equiposData.estatusPorCliente.map((item) => item.fueraLinea),
        backgroundColor: "#f44336",
        borderColor: "#f44336",
        borderWidth: 1,
      },
    ],
  };

  const plataformaChartData = {
    labels: equiposData.equiposPorPlataforma.map((item) => item.plataforma),
    datasets: [
      {
        label: "Cantidad de Equipos",
        data: equiposData.equiposPorPlataforma.map((item) => item.cantidad),
        backgroundColor: ["#037ce0", "#4CAF50", "#FF9800"],
        borderColor: ["#037ce0", "#4CAF50", "#FF9800"],
        borderWidth: 1,
      },
    ],
  };

  const estatusClienteChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    devicePixelRatio: 2,
    plugins: {
      legend: {
        position: "top",
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 14,
          },
        },
      },
      tooltip: {
        callbacks: {
          title: function (context) {
            const index = context[0].dataIndex;
            const fullName = equiposData.estatusPorCliente[index]?.cliente;
            return fullName || context[0].label;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 2,
          font: {
            size: 12,
          },
        },
      },
      x: {
        ticks: {
          font: {
            size: 10,
          },
          maxRotation: 45,
          minRotation: 45,
          padding: 5,
          autoSkip: false,
          maxTicksLimit: false,
          callback: function (value, index, values) {
            const label = this.getLabelForValue(value);
            if (typeof label === "string") {
              return label.length > 18 ? label.substring(0, 18) + "..." : label;
            }
            return label;
          },
        },
        display: true,
      },
    },
    animation: {
      onComplete: function () {
        const chartId = this.canvas.parentElement.id;
        if (chartId) {
          chartRefs.current[chartId] = this;
        }
      },
    },
    layout: {
      padding: {
        bottom: 20,
        left: 10,
        right: 10,
        top: 10,
      },
    },
  };

  const plataformaChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    devicePixelRatio: 2,
    plugins: {
      legend: {
        position: "top",
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 14,
          },
        },
      },
      tooltip: {},
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 2,
          font: {
            size: 12,
          },
        },
      },
      x: {
        ticks: {
          font: {
            size: 12,
          },
          maxRotation: 45,
          minRotation: 45,
          padding: 5,
        },
        display: true,
      },
    },
    animation: {
      onComplete: function () {
        const chartId = this.canvas.parentElement.id;
        if (chartId) {
          chartRefs.current[chartId] = this;
        }
      },
    },
    layout: {
      padding: {
        bottom: 20,
        left: 10,
        right: 10,
        top: 10,
      },
    },
  };

  const handleMenuNavigation = (menuItem) => {
    switch (menuItem) {
      case "estatus-plataforma":
        navigate("/equipos_estatusplataforma");
        break;
      case "modelos":
        navigate("/equipos_modelos");
        break;
      case "proveedores":
        navigate("/equipos_proveedores");
        break;
      case "inventario":
        navigate("/equipos_inventario");
        break;
      case "sim":
        navigate("/equipos_sim");
        break;
      case "creditos-plataforma":
        navigate("/equipos_creditosplataforma");
        break;
      default:
        break;
    }
  };

  return (
    <>
      <div className="page-with-header">
        <Header />
        {isLoading && (
          <div className="estatusplataforma-loading">
            <div className="spinner"></div>
            <p>Cargando datos de equipos...</p>
          </div>
        )}
        <main className="estatusplataforma-main-content">
          <div className="estatusplataforma-container">
            <section className="estatusplataforma-sidebar">
              <div className="estatusplataforma-sidebar-header">
                <h3 className="estatusplataforma-sidebar-title">Equipos</h3>
              </div>
              <div className="estatusplataforma-sidebar-menu">
                <div
                  className="estatusplataforma-menu-item estatusplataforma-menu-item-active"
                  onClick={() => handleMenuNavigation("estatus-plataforma")}
                >
                  Estatus plataforma
                </div>
                <div
                  className="estatusplataforma-menu-item"
                  onClick={() => handleMenuNavigation("modelos")}
                >
                  Modelos
                </div>
                <div
                  className="estatusplataforma-menu-item"
                  onClick={() => handleMenuNavigation("proveedores")}
                >
                  Proveedores
                </div>
                <div
                  className="estatusplataforma-menu-item"
                  onClick={() => handleMenuNavigation("inventario")}
                >
                  Inventario de equipos
                </div>
                <div
                  className="estatusplataforma-menu-item"
                  onClick={() => handleMenuNavigation("sim")}
                >
                  SIM
                </div>
                <div
                  className="creditosplataforma-menu-item"
                  onClick={() => handleMenuNavigation("creditos-plataforma")}
                >
                  Créditos Plataformas
                </div>
              </div>
            </section>

            <section className="estatusplataforma-content-panel">
              <div className="estatusplataforma-header">
                <h3 className="estatusplataforma-page-title">
                  Estatus plataforma
                </h3>
                <div className="estatusplataforma-header-actions">
                  <button
                    className="estatusplataforma-btn estatusplataforma-btn-primary"
                    onClick={handleCheckEquipos}
                  >
                    Check equipos
                  </button>
                </div>
              </div>

              <p className="estatusplataforma-subtitle">
                Monitoreo de equipos por cliente
              </p>

              {equiposData.fechaUltimoCheck && (
                <p className="estatusplataforma-data-date">
                  Datos actualizados:{" "}
                  {formatDateTime(equiposData.fechaUltimoCheck)}
                </p>
              )}

              <div className="estatusplataforma-charts-grid">
                <div className="estatusplataforma-chart-card">
                  <h4 className="estatusplataforma-chart-title">
                    Estatus de equipos por cliente
                  </h4>
                  <div
                    id="estatusClienteChart"
                    className="estatusplataforma-chart-container"
                    style={{
                      height: "450px",
                      minHeight: "450px",
                      width: "100%",
                    }}
                  >
                    <Bar
                      data={estatusClienteChartData}
                      options={estatusClienteChartOptions}
                    />
                  </div>
                </div>

                <div className="estatusplataforma-chart-card">
                  <h4 className="estatusplataforma-chart-title">
                    Equipos por Plataforma
                  </h4>
                  <div
                    id="plataformaChart"
                    className="estatusplataforma-chart-container"
                  >
                    <Bar
                      data={plataformaChartData}
                      options={plataformaChartOptions}
                    />
                  </div>
                </div>
              </div>

              <div className="estatusplataforma-table-card">
                <h4 className="estatusplataforma-table-title">
                  Equipos Offline
                </h4>
                <div className="estatusplataforma-table-container">
                  <table className="estatusplataforma-table">
                    <thead>
                      <tr>
                        <th>Cliente</th>
                        <th>Nombre</th>
                        <th>Plataforma</th>
                        <th>Reportando</th>
                        <th>Motivo de no Reporte</th>
                      </tr>
                    </thead>
                    <tbody>
                      {equiposData.equiposOffline.length > 0 ? (
                        equiposData.equiposOffline
                          .slice(0, visibleRows)
                          .map((equipo, index) => (
                            <tr key={index}>
                              <td>{equipo.cliente}</td>
                              <td>{equipo.nombre}</td>
                              <td>{equipo.plataforma}</td>
                              <td>
                                <span className="estatusplataforma-status-cross">
                                  ✗
                                </span>
                              </td>
                              <td>{equipo.motivo}</td>
                            </tr>
                          ))
                      ) : (
                        <tr>
                          <td colSpan="5" className="estatusplataforma-no-data">
                            No hay equipos offline
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Botón para cargar más registros */}
                {equiposData.equiposOffline.length > visibleRows && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      padding: "20px",
                      borderTop: "1px solid #e5e7eb",
                    }}
                  >
                    <button
                      onClick={() => setVisibleRows((prev) => prev + 50)}
                      style={{
                        padding: "10px 24px",
                        backgroundColor: "#3b82f6",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "14px",
                        fontWeight: "500",
                        cursor: "pointer",
                        transition: "background-color 0.2s",
                      }}
                      onMouseEnter={(e) =>
                        (e.target.style.backgroundColor = "#2563eb")
                      }
                      onMouseLeave={(e) =>
                        (e.target.style.backgroundColor = "#3b82f6")
                      }
                    >
                      Cargar más (
                      {equiposData.equiposOffline.length - visibleRows}{" "}
                      registros restantes)
                    </button>
                  </div>
                )}
              </div>

              <div className="estatusplataforma-pdf-button-container">
                <button
                  className="estatusplataforma-btn estatusplataforma-btn-pdf"
                  onClick={handleGeneratePDF}
                >
                  Visualizar PDF
                </button>
              </div>
            </section>
          </div>

          <CheckEquiposSidePanel
            isOpen={modals.checkEquipos.isOpen}
            onClose={() => closeModal("checkEquipos")}
            equipos={equiposData.equiposParaCheck}
            equiposData={equiposData}
            setModals={setModals}
            closeModal={closeModal}
            fetchData={fetchData}
            onSaveChecklist={handleSaveChecklist}
            lastCheckTime={lastCheckTime}
            setLastCheckTime={setLastCheckTime}
          />

          <ConfirmarCambioEstatusModal
            isOpen={modals.confirmarCambio.isOpen}
            onClose={() => closeModal("confirmarCambio")}
            onConfirm={modals.confirmarCambio.onConfirm}
            equipoNombre={modals.confirmarCambio.equipoNombre}
            nuevoEstatus={modals.confirmarCambio.nuevoEstatus}
            motivo={modals.confirmarCambio.motivo}
            isEditing={modals.confirmarCambio.isEditing}
            onMotivoChange={(motivo) =>
              setModals((prev) => ({
                ...prev,
                confirmarCambio: { ...prev.confirmarCambio, motivo },
              }))
            }
          />
          <PdfPreviewModal
            isOpen={pdfPreview.isOpen}
            onClose={handleClosePreview}
            pdfUrl={pdfPreview.url}
            onDownload={handleDownloadFromPreview}
          />
        </main>
      </div>
    </>
  );
};

export default EquiposEstatusPlataforma;
