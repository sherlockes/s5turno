let sobrantes = [];
let vacaciones = [];
let quitarDias = [];

const RUEDA = ["Mañana", "Tarde", "Noche", "Descanso"];
const FESTIVOS_FIJOS = ["01-01", "05-01", "10-12", "10-13", "12-25"];
const FESTIVOS_AUTOMATICOS_FIJOS = [
  "01-01", // Año Nuevo
  "01-06", // Epifanía del Señor
  "04-23", // San Jorge (Día de Aragón)
  "05-01", // Fiesta del Trabajo
  "08-15", // Asunción de la Virgen
  "10-12", // Fiesta Nacional de España
  "11-01", // Todos los Santos
  "12-06", // Día de la Constitución
  "12-08", // Inmaculada Concepción
  "12-25"  // Natividad del Señor
];
const TIPOS_TRABAJADOS = new Set(["manana", "tarde", "noche", "sobrante"]);
const DIAS_SEMANA = ["L", "M", "X", "J", "V", "S", "D"];
const NOMBRES_MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

const ETIQUETAS_VISTA = {
  manana: "Mañana",
  tarde: "Tarde",
  noche: "Noche",
  sobrante: "Sobrante",
  vacaciones: "Vacas",
  quitar: "Festivo"
};

const ETIQUETAS_ICS = {
  manana: "Mañana",
  tarde: "Tarde",
  noche: "Noche",
  sobrante: "Sobrante"
};

// ---------- UTILIDADES FECHAS ----------

function fechaToYMD(fecha) {
  const yyyy = fecha.getFullYear();
  const mm = String(fecha.getMonth() + 1).padStart(2, "0");
  const dd = String(fecha.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// Vacaciones: rango inicio-fin incluido (evitamos toISOString/UTC)
function esVacaciones(fecha) {
  const f = fechaToYMD(fecha);
  return vacaciones.some(v => f >= v.inicio && f <= v.fin);
}

function esTardeONocheNoPermitida(fecha, turno) {
  const mm = String(fecha.getMonth() + 1).padStart(2, "0");
  const dd = String(fecha.getDate()).padStart(2, "0");
  const es24o31Dic = mm === "12" && (dd === "24" || dd === "31");

  if (!es24o31Dic) return false;
  return turno === "Tarde" || turno === "Noche";
}

// ---------- SESIÓN ----------

function guardarSesion() {
  sessionStorage.setItem("fechaInicio", document.getElementById("fechaInicio").value);
  sessionStorage.setItem("turnoInicial", document.getElementById("turnoInicial").value);
  sessionStorage.setItem("sobrantes", JSON.stringify(sobrantes));
  sessionStorage.setItem("vacaciones", JSON.stringify(vacaciones));
  sessionStorage.setItem("quitarDias", JSON.stringify(quitarDias));
}

function cargarSesion() {
  const fecha = sessionStorage.getItem("fechaInicio");
  const turno = sessionStorage.getItem("turnoInicial");
  const sob = sessionStorage.getItem("sobrantes");
  const vac = sessionStorage.getItem("vacaciones");
  const quit = sessionStorage.getItem("quitarDias");

  if (fecha) document.getElementById("fechaInicio").value = fecha;
  if (turno) document.getElementById("turnoInicial").value = turno;
  if (sob) sobrantes = JSON.parse(sob);
  if (vac) vacaciones = JSON.parse(vac);
  if (quit) quitarDias = JSON.parse(quit);

  actualizarSobrantes();
  actualizarVacaciones();
  actualizarQuitar();
}

// ---------- LISTAS DE CHIPS ----------

function renderizarListaChips(ulId, items, formatearTexto, alEliminar) {
  const ul = document.getElementById(ulId);
  ul.innerHTML = "";

  items.forEach((item, index) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = formatearTexto(item);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "×";
    btn.title = "Eliminar";
    btn.setAttribute("aria-label", `Eliminar ${span.textContent}`);
    btn.addEventListener("click", () => alEliminar(item, index));

    li.appendChild(span);
    li.appendChild(btn);
    ul.appendChild(li);
  });
}

// ---------- SOBRANTES ----------

function añadirSobrante() {
  const input = document.getElementById("fechaSobrante");
  const fecha = input.value;
  if (!fecha) return;

  if (!sobrantes.includes(fecha)) {
    sobrantes.push(fecha);
    guardarSesion();
    actualizarSobrantes();
  }

  input.value = "";
  autoActualizarVista();
}

function eliminarSobrante(fecha) {
  sobrantes = sobrantes.filter(f => f !== fecha);
  guardarSesion();
  actualizarSobrantes();
  autoActualizarVista();
}

function actualizarSobrantes() {
  renderizarListaChips("listaSobrantes", sobrantes, f => f, f => eliminarSobrante(f));
}

// ---------- QUITAR DÍAS ----------

function añadirQuitar() {
  const input = document.getElementById("fechaQuitar");
  const fecha = input.value;
  if (!fecha) return;

  if (!quitarDias.includes(fecha)) {
    quitarDias.push(fecha);
    guardarSesion();
    actualizarQuitar();
    generarVistaPreviaVisual();
  }

  input.value = "";
}

function eliminarQuitar(fecha) {
  quitarDias = quitarDias.filter(f => f !== fecha);
  guardarSesion();
  actualizarQuitar();
  autoActualizarVista();
}

function actualizarQuitar() {
  renderizarListaChips("listaQuitar", quitarDias, f => f, f => eliminarQuitar(f));
}

// ---------- VACACIONES ----------

function añadirVacaciones() {
  const inicioInput = document.getElementById("vacInicio");
  const finInput = document.getElementById("vacFin");
  const inicio = inicioInput.value;
  const fin = finInput.value;

  if (!inicio || !fin) return;
  if (inicio > fin) {
    alert("La fecha de inicio no puede ser posterior a la de fin");
    return;
  }

  vacaciones.push({ inicio, fin });
  guardarSesion();
  actualizarVacaciones();

  inicioInput.value = "";
  finInput.value = "";
  autoActualizarVista();
}

function eliminarVacaciones(index) {
  vacaciones.splice(index, 1);
  guardarSesion();
  actualizarVacaciones();
  autoActualizarVista();
}

function actualizarVacaciones() {
  renderizarListaChips(
    "listaVacaciones",
    vacaciones,
    v => `${v.inicio} → ${v.fin}`,
    (_, index) => eliminarVacaciones(index)
  );
}

// ---------- FESTIVOS FIJOS ----------

function cargarFestivosFijos(año) {
  FESTIVOS_FIJOS.forEach(mmdd => {
    const f = `${año}-${mmdd}`;
    if (!quitarDias.includes(f)) {
      quitarDias.push(f);
    }
  });

  guardarSesion();
  actualizarQuitar();
}

function limpiarFestivosAnteriores() {
  quitarDias = quitarDias.filter(f => !FESTIVOS_FIJOS.includes(f.slice(5)));
  actualizarQuitar();
}

// ---------- GENERADOR ICS ----------

function generarICS() {
  const fechaInicioVal = document.getElementById("fechaInicio").value;
  const turnoInicial = document.getElementById("turnoInicial").value;
  const fechaInicio = new Date(fechaInicioVal);

  if (isNaN(fechaInicio)) {
    alert("Selecciona una fecha válida");
    return;
  }

  const añoObjetivo = fechaInicio.getFullYear();
  guardarSesion();

  let ruedaIndex = RUEDA.indexOf(turnoInicial);
  let ics = "BEGIN:VCALENDAR\nVERSION:2.0\nCALSCALE:GREGORIAN\n";
  const fecha = new Date(fechaInicio);

  while (fecha.getFullYear() === añoObjetivo) {
    const turnoActual = RUEDA[ruedaIndex];

    if (turnoActual === "Descanso") {
      const diaInicioDescanso = fecha.getDay(); // 1=lunes
      const descanso = diaInicioDescanso === 1 ? 4 : 5;
      fecha.setDate(fecha.getDate() + descanso);
      ruedaIndex = (ruedaIndex + 1) % RUEDA.length;
      continue;
    }

    const diaSemanaInicio = fecha.getDay(); // 0=Dom,1=Lun,...,5=Vie,6=Sáb
    const diasGrupo = diaSemanaInicio === 5 ? 3 : 2; // Vie→3 días; resto (L-M / X-J)→2

    for (let i = 0; i < diasGrupo; i++) {
      if (fecha.getFullYear() !== añoObjetivo) break;

      const fStr = fechaToYMD(fecha);
      if (
        !esVacaciones(fecha) &&
        !quitarDias.includes(fStr) &&
        !esTardeONocheNoPermitida(fecha, turnoActual)
      ) {
        ics += crearEvento(fecha, turnoActual);
      }

      fecha.setDate(fecha.getDate() + 1);
    }

    ruedaIndex = (ruedaIndex + 1) % RUEDA.length;
  }

  // Sobrantes: se añaden siempre que no sean vacaciones ni día quitado
  sobrantes.forEach(f => {
    const fechaS = new Date(f);
    if (
      fechaS.getFullYear() === añoObjetivo &&
      !esVacaciones(fechaS) &&
      !quitarDias.includes(f)
    ) {
      ics += crearEvento(fechaS, "Sobrante");
    }
  });

  ics += "END:VCALENDAR";
  descargarArchivo(ics, `turnos_${añoObjetivo}.ics`);
}

function crearEvento(fecha, turno) {
  const yyyy = fecha.getFullYear();
  const mm = String(fecha.getMonth() + 1).padStart(2, "0");
  const dd = String(fecha.getDate()).padStart(2, "0");
  const fechaICS = `${yyyy}${mm}${dd}`;

  return `BEGIN:VEVENT\nDTSTART;VALUE=DATE:${fechaICS}\nDTEND;VALUE=DATE:${fechaICS}\nSUMMARY:${turno}\nEND:VEVENT\n`;
}

function descargarArchivo(contenido, nombre) {
  const blob = new Blob([contenido], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------- RENDERIZADO DE CALENDARIO ----------

function mostrarEstadoVacio(contenedor, mensaje) {
  contenedor.innerHTML = "";
  const div = document.createElement("div");
  div.className = "calendar-empty";
  div.textContent = mensaje;
  contenedor.appendChild(div);
}

function renderizarAnioCalendario(contenedor, añoObjetivo, mapaEventos, etiquetas) {
  contenedor.innerHTML = "";

  const festivosAutomaticos = obtenerFestivosAutomaticos(añoObjetivo);
  const rejillaAnual = document.createElement("div");
  rejillaAnual.className = "calendar-grid-year";

  for (let mes = 0; mes < 12; mes++) {
    const primerDia = new Date(añoObjetivo, mes, 1);
    const ultimoDia = new Date(añoObjetivo, mes + 1, 0).getDate();

    const bloqueMes = document.createElement("div");
    bloqueMes.className = "preview-mes";

    const titulo = document.createElement("h4");
    titulo.textContent = `${NOMBRES_MESES[mes]} ${añoObjetivo}`;
    bloqueMes.appendChild(titulo);

    const grid = document.createElement("div");
    grid.className = "calendario";

    DIAS_SEMANA.forEach(d => {
      const cab = document.createElement("div");
      cab.className = "dia cabecera";
      cab.textContent = d;
      grid.appendChild(cab);
    });

    const offset = (primerDia.getDay() + 6) % 7; // convertimos 0=Dom a 6
    for (let i = 0; i < offset; i++) {
      grid.appendChild(document.createElement("div"));
    }

    for (let dia = 1; dia <= ultimoDia; dia++) {
      const celda = document.createElement("div");
      celda.className = "dia";

      const mm = String(mes + 1).padStart(2, "0");
      const dd = String(dia).padStart(2, "0");
      const f = `${añoObjetivo}-${mm}-${dd}`;

      const numSpan = document.createElement("span");
      numSpan.className = "numero";
      if (esDomingoOFestivoAutomatico(f, festivosAutomaticos)) {
        numSpan.classList.add("numero-festivo");
      }
      numSpan.textContent = String(dia);
      celda.appendChild(numSpan);

      const tipo = mapaEventos[f];
      if (tipo) {
        celda.classList.add(tipo);
        const texto = etiquetas[tipo] || "";
        if (texto) {
          const etq = document.createElement("span");
          etq.className = "turno-etiqueta";
          etq.textContent = texto;
          celda.appendChild(etq);
        }
      }

      grid.appendChild(celda);
    }

    bloqueMes.appendChild(grid);
    rejillaAnual.appendChild(bloqueMes);
  }

  contenedor.appendChild(rejillaAnual);
}

// ---------- VISTA PREVIA VISUAL ----------

function calcularPascua(año) {
  const a = año % 19;
  const b = Math.floor(año / 100);
  const c = año % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(año, mes - 1, dia);
}

function obtenerFestivosAutomaticos(año) {
  const festivos = new Set(FESTIVOS_AUTOMATICOS_FIJOS.map(mmdd => `${año}-${mmdd}`));
  const pascua = calcularPascua(año);

  const juevesSanto = new Date(pascua);
  juevesSanto.setDate(pascua.getDate() - 3);
  festivos.add(fechaToYMD(juevesSanto));

  const viernesSanto = new Date(pascua);
  viernesSanto.setDate(pascua.getDate() - 2);
  festivos.add(fechaToYMD(viernesSanto));

  return festivos;
}

function esDomingoOFestivoAutomatico(fStr, festivosAutomaticos) {
  if (festivosAutomaticos.has(fStr)) return true;
  const [y, m, d] = fStr.split("-").map(Number);
  return new Date(y, m - 1, d).getDay() === 0;
}

function actualizarLeyendaResumen(mapaEventos, añoObjetivo) {
  const resumenEl = document.getElementById("resumenTrabajados");
  const resumenFestivosEl = document.getElementById("resumenFestivos");
  const contadoresEl = document.querySelectorAll("#leyendaCalendario .legend-count");

  if (!mapaEventos) {
    resumenEl.textContent = "Días trabajados: 0";
    resumenFestivosEl.textContent = "Festivos trabajados: 0";
    contadoresEl.forEach(el => {
      el.textContent = "";
    });
    return;
  }

  const conteo = {
    manana: 0,
    tarde: 0,
    noche: 0,
    sobrante: 0
  };

  const festivosAutomaticos = obtenerFestivosAutomaticos(añoObjetivo);
  let totalFestivosTrabajados = 0;

  Object.entries(mapaEventos).forEach(([fStr, tipo]) => {
    if (Object.prototype.hasOwnProperty.call(conteo, tipo)) {
      conteo[tipo] += 1;
    }
    if (TIPOS_TRABAJADOS.has(tipo) && esDomingoOFestivoAutomatico(fStr, festivosAutomaticos)) {
      totalFestivosTrabajados += 1;
    }
  });

  const totalTrabajados = conteo.manana + conteo.tarde + conteo.noche + conteo.sobrante;
  resumenEl.textContent = `Días trabajados: ${totalTrabajados}`;
  resumenFestivosEl.textContent = `Festivos trabajados: ${totalFestivosTrabajados}`;

  contadoresEl.forEach(el => {
    const tipo = el.dataset.count;
    el.textContent = `: ${conteo[tipo] || 0}`;
  });
}

function generarVistaPreviaVisual() {
  const fechaInicioVal = document.getElementById("fechaInicio").value;
  const turnoInicial = document.getElementById("turnoInicial").value;
  const contenedor = document.getElementById("vistaCalendario");

  if (!fechaInicioVal) {
    actualizarLeyendaResumen(null);
    mostrarEstadoVacio(
      contenedor,
      "Selecciona la fecha del primer día de trabajo para ver la vista previa del calendario."
    );
    return;
  }

  const fechaInicio = new Date(fechaInicioVal);
  const añoObjetivo = fechaInicio.getFullYear();

  let ruedaIndex = RUEDA.indexOf(turnoInicial);
  const mapaEventos = {};
  const fecha = new Date(fechaInicio);

  while (fecha.getFullYear() === añoObjetivo) {
    const turnoActual = RUEDA[ruedaIndex];

    if (turnoActual === "Descanso") {
      const diaInicioDescanso = fecha.getDay();
      const descanso = diaInicioDescanso === 1 ? 4 : 5;
      fecha.setDate(fecha.getDate() + descanso);
      ruedaIndex = (ruedaIndex + 1) % RUEDA.length;
      continue;
    }

    const diaSemanaInicio = fecha.getDay();
    const diasGrupo = diaSemanaInicio === 5 ? 3 : 2;

    for (let i = 0; i < diasGrupo; i++) {
      if (fecha.getFullYear() !== añoObjetivo) break;

      const fStr = fechaToYMD(fecha);
      if (esVacaciones(fecha)) {
        mapaEventos[fStr] = "vacaciones";
      } else if (quitarDias.includes(fStr)) {
        mapaEventos[fStr] = "quitar";
      } else if (!esTardeONocheNoPermitida(fecha, turnoActual)) {
        const claseTurno =
          turnoActual === "Mañana" ? "manana" :
          turnoActual === "Tarde" ? "tarde" :
          turnoActual === "Noche" ? "noche" : "";

        if (claseTurno) {
          mapaEventos[fStr] = claseTurno;
        }
      }

      fecha.setDate(fecha.getDate() + 1);
    }

    ruedaIndex = (ruedaIndex + 1) % RUEDA.length;
  }

  // Sobrantes: sobrescriben lo que haya salvo vacaciones/quitar
  sobrantes.forEach(f => {
    const fechaS = new Date(f);
    if (
      fechaS.getFullYear() === añoObjetivo &&
      !esVacaciones(fechaS) &&
      !quitarDias.includes(f)
    ) {
      mapaEventos[f] = "sobrante";
    }
  });

  actualizarLeyendaResumen(mapaEventos, añoObjetivo);
  renderizarAnioCalendario(contenedor, añoObjetivo, mapaEventos, ETIQUETAS_VISTA);
}

// ---------- PREVISUALIZADOR ARCHIVO .ICS ----------

function previsualizarICS() {
  const input = document.getElementById("archivoICS");
  if (!input.files.length) {
    alert("Selecciona un archivo .ics");
    return;
  }

  const file = input.files[0];
  const reader = new FileReader();

  reader.onload = function (e) {
    const eventos = parsearICS(e.target.result);
    dibujarCalendarioICS(eventos);
  };

  reader.readAsText(file);
}

function parsearICS(textoICS) {
  const lineas = textoICS.split(/\r?\n/);
  const eventos = {};
  let fecha = null;
  let resumen = null;

  lineas.forEach(linea => {
    if (linea.startsWith("DTSTART")) {
      const match = linea.match(/(\d{8})/);
      if (match) {
        const f = match[1];
        fecha = `${f.slice(0, 4)}-${f.slice(4, 6)}-${f.slice(6, 8)}`;
      }
    }

    if (linea.startsWith("SUMMARY")) {
      resumen = linea.split(":")[1];
    }

    if (linea === "END:VEVENT" && fecha && resumen) {
      let tipo = "otro";
      if (resumen === "Mañana") tipo = "manana";
      else if (resumen === "Tarde") tipo = "tarde";
      else if (resumen === "Noche") tipo = "noche";
      else if (resumen === "Sobrante") tipo = "sobrante";

      eventos[fecha] = tipo;
      fecha = null;
      resumen = null;
    }
  });

  return eventos;
}

function dibujarCalendarioICS(eventos) {
  const contenedor = document.getElementById("vistaCalendarioICS");
  const fechas = Object.keys(eventos);

  if (fechas.length === 0) {
    mostrarEstadoVacio(contenedor, "No se han encontrado eventos válidos en el archivo .ics.");
    return;
  }

  const añoObjetivo = parseInt(fechas[0].slice(0, 4), 10);
  renderizarAnioCalendario(contenedor, añoObjetivo, eventos, ETIQUETAS_ICS);
}

function imprimirPDF() {
  const fechaInicioVal = document.getElementById("fechaInicio").value;
  if (!fechaInicioVal) {
    alert("Selecciona la fecha del primer día de trabajo antes de generar el PDF.");
    return;
  }

  const año = new Date(fechaInicioVal).getFullYear();
  const tituloPorDefecto = sessionStorage.getItem("tituloPDF") || `Calendario de Turnos ${año}`;
  const titulo = prompt("Título para el PDF:", tituloPorDefecto);

  if (titulo === null) return;

  const tituloFinal = titulo.trim() || `Calendario de Turnos ${año}`;
  sessionStorage.setItem("tituloPDF", tituloFinal);
  document.getElementById("tituloPDF").textContent = tituloFinal;

  const tituloDocumentoOriginal = document.title;
  document.title = tituloFinal;

  const restaurarTitulo = () => {
    document.title = tituloDocumentoOriginal;
  };

  window.addEventListener("afterprint", restaurarTitulo, { once: true });
  window.print();
}

// ---------- EVENTOS Y SESIÓN ----------

function autoActualizarVista() {
  generarVistaPreviaVisual();
}

function activarEventos() {
  document.getElementById("fechaInicio").addEventListener("change", () => {
    const fechaVal = document.getElementById("fechaInicio").value;
    if (!fechaVal) {
      guardarSesion();
      generarVistaPreviaVisual();
      return;
    }

    const año = new Date(fechaVal).getFullYear();
    limpiarFestivosAnteriores();
    cargarFestivosFijos(año);
    guardarSesion();
    generarVistaPreviaVisual();
  });

  document.getElementById("turnoInicial").addEventListener("change", () => {
    guardarSesion();
    autoActualizarVista();
  });

  document.getElementById("fechaSobrante").addEventListener("change", añadirSobrante);
  document.getElementById("fechaQuitar").addEventListener("change", añadirQuitar);

  document.getElementById("vacInicio").addEventListener("change", autoActualizarVista);
  document.getElementById("vacFin").addEventListener("change", autoActualizarVista);

  document.getElementById("btnAddVacaciones").addEventListener("click", añadirVacaciones);
  document.getElementById("btnDescargarICS").addEventListener("click", generarICS);
  document.getElementById("btnImprimirPDF").addEventListener("click", imprimirPDF);
  document.getElementById("btnBorrarSesion").addEventListener("click", borrarSesion);
  document.getElementById("btnPrevisualizarICS").addEventListener("click", previsualizarICS);
}

function borrarSesion() {
  if (!confirm("¿Seguro que quieres borrar todos los datos guardados?")) return;

  sessionStorage.clear();

  sobrantes = [];
  vacaciones = [];
  quitarDias = [];

  document.getElementById("fechaInicio").value = "";
  document.getElementById("turnoInicial").value = "Mañana";
  document.getElementById("fechaSobrante").value = "";
  document.getElementById("fechaQuitar").value = "";
  document.getElementById("vacInicio").value = "";
  document.getElementById("vacFin").value = "";

  actualizarSobrantes();
  actualizarVacaciones();
  actualizarQuitar();

  generarVistaPreviaVisual();
}

// Cargar datos al iniciar
cargarSesion();
activarEventos();
generarVistaPreviaVisual();
