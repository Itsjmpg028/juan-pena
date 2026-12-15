// Seguimiento de lotes: arma, a partir de las hojas del libro APP JAMAR, una fila por lote con su recorrido
// Entrada (Inventario) → Asignación → Ebanistería → Acabados → Costura → Tapicería → Empaque → Inspección.
// Funciones puras: se usan en seguimiento.html y se pueden probar en Node.
(function (root) {
  const clave = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9#]/gi, '').toLowerCase();
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();
  // "27/10/2026" o "27/10/2026 8:06:31" -> "2026-10-27"
  const isoDate = (s) => {
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(s || '').trim());
    return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
  };
  // "27/10/2026 8:06:31" -> "2026-10-27 08:06:31" (ordenable). Sin hora -> fecha + " 00:00:00".
  const isoDT = (s, fecha) => {
    const t = String(s || '').trim();
    const d = isoDate(t) || isoDate(fecha);
    if (!d) return null;
    const h = /(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(t.slice(10));
    return h ? `${d} ${h[1].padStart(2, '0')}:${h[2]}:${(h[3] || '00')}` : `${d} 00:00:00`;
  };
  const num = (s) => { const t = String(s ?? '').trim().replace(/\./g, '').replace(',', '.'); return t === '' || isNaN(Number(t)) ? null : Number(t); };
  // Lote real: 6 a 8 dígitos. Un lote escrito con "2026" pegado al final se lee sin el "2026".
  const loteNorm = (l) => { let s = String(l ?? '').trim(); if (/^\d{6,8}2026$/.test(s)) s = s.slice(0, -4); return s; };
  const esLote = (l) => /^\d{6,8}$/.test(l);

  const columnas = (header, mapa) => {
    const h = header.map(clave);
    const out = {};
    for (const [campo, nombres] of Object.entries(mapa)) out[campo] = h.findIndex((x) => nombres.map(clave).includes(x));
    return out;
  };
  const tabla = (values, mapa) => {
    const [header = [], ...rows] = values;
    const k = columnas(header, mapa);
    const faltan = Object.entries(k).filter(([, i]) => i < 0).map(([c]) => c);
    return {
      faltan,
      rows: rows.filter((r) => r.some((c) => String(c).trim() !== '')).map((r) => {
        const o = {};
        for (const [c, i] of Object.entries(k)) o[c] = i >= 0 ? String(r[i] ?? '').trim() : '';
        return o;
      }),
    };
  };

  const AREAS = [
    { id: 'eban', label: 'Ebanistería' },
    { id: 'acab', label: 'Acabados' },
    { id: 'cost', label: 'Costura' },
    { id: 'tapi', label: 'Tapicería' },
    { id: 'emp', label: 'Empaque' },
  ];
  // El empaque se registra como TIPO DE SERVICIO = EMPAQUE (casi siempre por técnicos de Tapicería).
  const areaDe = (area, tipo) => {
    const a = norm(area), t = norm(tipo);
    if (t.includes('EMPAQUE') || a === 'EMPAQUE') return 'emp';
    if (a.startsWith('EBANISTER')) return 'eban';
    if (a.startsWith('ACABADO') || a === 'POLICHE' || a === 'PINTURA') return 'acab';
    if (a.startsWith('COSTURA')) return 'cost';
    if (a.startsWith('TAPICER')) return 'tapi';
    return null;
  };
  const TALLER = ['2000', '2001', '2006'];
  const VENTA = ['2500', '2503', '2506', '2508'];
  const tipoCentro = (c) => (TALLER.includes(c) ? 'Taller' : VENTA.includes(c) ? 'Venta' : c ? 'Otro' : '');

  const MAPAS = {
    registros: {
      fecha: ['FECHA'], fecha_hora: ['FECHA HORA'], tecnico: ['TÉCNICO', 'TECNICO'], area: ['ÁREA', 'AREA'], lote: ['Lote'],
      producto: ['PRODUCTO'], pieza: ['PIEZA O MODULO'], tipo: ['TIPO DE SERVICIO'], piezas: ['# DE PIEZAS'], centro: ['CENTRO DESTINO'],
    },
    asignacion: {
      lote: ['Lote'], fecha: ['Fecha de Asignación'], fecha_hora: ['Fecha_hora asignación'], producto: ['Producto'],
      eban: ['Técnico 1 - Ebanistería'], tapi: ['Técnico 2 - Tapicería'], p_eban: ['Piezas Ebanista'], p_tapi: ['Piezas Tapicero'], centro: ['Centro'],
    },
    inspeccion: {
      fecha: ['FECHA'], fecha_hora: ['FECHA HORA'], inspector: ['INSPECTOR'], origen: ['ORIGEN'], lote: ['Lote'], producto: ['PRODUCTO'],
      centro: ['CENTRO'], resultado: ['RESULTADO'], reproceso: ['ÁREA A REPROCESAR'], obs: ['OBSERVACIONES'],
    },
    inventario: { centro: ['Centro'], fecha: ['Fe.contabilización'], producto: ['Texto breve de material', 'Producto'], lote: ['Lote'], material: ['Material'] },
    traslados: { lote: ['Lote'], fecha: ['Fecha traslado', 'Fe.contabilización'], centro: ['Centro'], mov: ['Clase de movimiento'] },
    manuales: { lote: ['Lote'], fecha: ['Fecha listo', 'Fecha'], motivo: ['Motivo'], quien: ['Registrado por'] },
    servicios: { lote: ['Lote', 'Número de servicio'], departamento: ['Departamento'], ciudad: ['Ciudad'] },
    origen: { material: ['Material'], pais: ['País de origen', 'Pais de origen'], proveedor: ['Proveedor regular'], lote: ['Lote en stock'], centro: ['Centro actual'] },
    ots: { lote: ['Lote'], fecha: ['Fecha OTS', 'Fecha'], solucion: ['Solución', 'Solucion'], responsable: ['Responsable'], obs: ['Observación', 'Observacion'], quien: ['Registrado por'] },
    determinacion: { lote: ['Lote'], proveedor: ['Proveedor', 'PROVEEDOR '], pieza: ['PIEZA'], asignacion: ['ASIGNACION', 'ASIGNACIÓN', 'DETERMINACION', 'DETERMINACIÓN'], picking: ['FECHA DE PICKING'] },
  };
  // Hoja Determinación (solo lotes del taller 2000): TALLER = Taller plataforma, PROVEEDOR = Taller proveedor.
  const TIPO_DET = { TALLER: 'Taller plataforma', PROVEEDOR: 'Taller proveedor', 'PRODUCTO IMPORTADO': 'Importado', IMPORTADO: 'Importado' };
  const DIAS_AVISO = 2; // "Próximo": faltan 1 o 2 días para el picking y el lote no está listo
  // Fecha de corte de avisos de picking: solo los picking desde esta fecha generan aviso (vencido, vence hoy, próximo).
  // 29/10/2026: de nuevo desde el 26/10 (inicio de la inspección de calidad); el 28/10 estuvo en 01/10. Vacía = sin corte.
  const CORTE_ALERTAS = '2026-10-01'; // 26/10 → 01/10 el 12/11
  // Desde esta fecha, todo lote del taller que ingrese por inventario (hoja Ingresos) se sigue aunque nadie lo haya tocado (06/11).
  const CORTE_INGRESOS = '2026-10-01'; // 26/10 → 01/10 el 12/11

  const dias = (a, b) => (a && b ? Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000) : null);

  // values: { registros, asignacion, inspeccion, inventario? } como arreglos de filas (encabezado en la primera).
  function construir(values, hoy) {
    const avisos = [];
    const t = {};
    for (const n of Object.keys(MAPAS)) {
      if (!values[n]) { t[n] = { rows: [], faltan: [] }; continue; }
      t[n] = tabla(values[n], MAPAS[n]);
      const req = n === 'determinacion' ? ['lote', 'asignacion'] : n === 'servicios' ? ['lote', 'departamento'] : n === 'origen' ? ['material', 'pais'] : ['lote', 'fecha'];
      if ((n === 'manuales' || n === 'ots' || n === 'servicios' || n === 'origen') && !(values[n] || []).length) continue;
      const falt = t[n].faltan.filter((c) => req.includes(c));
      if (falt.length && n === 'servicios') avisos.push(`La hoja Servicios llegó sin encabezados (primera celda: "${String((values[n][0] || [])[0] || '').slice(0, 40)}"). Revisa que en el libro APP JAMAR la hoja Servicios muestre datos y que esté publicada.`);
      else if (falt.length) avisos.push(`La hoja ${n} no tiene las columnas: ${falt.join(', ')}`);
    }
    const lotes = new Map();
    const get = (l) => {
      if (!lotes.has(l)) lotes.set(l, { lote: l, regs: [], asig: [], insp: [] });
      return lotes.get(l);
    };

    for (const r of t.registros.rows) {
      const l = loteNorm(r.lote);
      if (!esLote(l)) continue; // 101/102 y valores que no son lotes no se siguen
      const fecha = isoDate(r.fecha);
      if (!fecha) continue;
      get(l).regs.push({ ...r, fecha, dt: isoDT(r.fecha_hora, r.fecha), area_id: areaDe(r.area, r.tipo), piezas: num(r.piezas) });
    }
    for (const r of t.asignacion.rows) {
      const l = loteNorm(r.lote);
      if (!esLote(l)) continue;
      get(l).asig.push({ ...r, fecha: isoDate(r.fecha) || isoDate(r.fecha_hora), dt: isoDT(r.fecha_hora, r.fecha) });
    }
    for (const r of t.inspeccion.rows) {
      const l = loteNorm(r.lote);
      if (!esLote(l)) continue;
      const fecha = isoDate(r.fecha) || isoDate(r.fecha_hora);
      if (!fecha) continue;
      get(l).insp.push({ ...r, fecha, dt: isoDT(r.fecha_hora, r.fecha), resultado: norm(r.resultado) });
    }
    // Determinación: todo lote que aparezca ahí se sigue, aunque nadie lo haya registrado (p. ej. los que están en proveedor).
    const det = new Map();
    for (const r of t.determinacion.rows) {
      const l = loteNorm(r.lote);
      if (!esLote(l)) continue;
      get(l);
      det.set(l, { asignacion: norm(r.asignacion), proveedor: String(r.proveedor || '').trim(), pieza: r.pieza, picking: isoDate(r.picking), picking_txt: r.picking });
    }
    // Cierres manuales (hoja "Cierres manuales"): lotes que el administrador cataloga como listos en una fecha.
    const manual = new Map();
    for (const r of t.manuales.rows) {
      const l = loteNorm(r.lote);
      const fecha = isoDate(r.fecha);
      if (!esLote(l) || !fecha) continue;
      get(l);
      manual.set(l, { fecha, motivo: r.motivo || 'Cierre manual', quien: r.quien || '' });
    }
    // Otro tipo de solución (hoja "OTS"): al cliente se le cambió la solución (C, NTC, CT, CP, Dev). El lote deja de
    // generar alertas de picking; si la OTS fue después del picking cuenta como incumplimiento (07/11).
    // Destino del servicio (hoja Servicios ← "Detalle servicio 3" del libro Inventario plataforma galapa) (17/11).
    // País de origen por material (hoja Origen ← ZMAT). Un producto del centro 2000 con proveedor no nacional es importado (14/12).
    const origen = new Map();
    for (const r of (t.origen || { rows: [] }).rows) {
      const m = String(r.material || '').trim().replace(/\.|,00$/g, '');
      if (m && r.pais) origen.set(m, { pais: String(r.pais).trim(), proveedor: String(r.proveedor || '').trim() });
    }
    // Centros donde está hoy cada lote según el stock de SAP (Inv Act, columnas D:E de la hoja Origen) (15/12).
    const stock = new Map();
    for (const r of (t.origen || { rows: [] }).rows) {
      const l = loteNorm(r.lote);
      if (esLote(l) && r.centro) (stock.get(l) || stock.set(l, new Set()).get(l)).add(String(r.centro).trim());
    }
    const CENTROS_PLATAFORMA = ['2000', '2500', '2503'];
    const destino = new Map();
    for (const r of (t.servicios || { rows: [] }).rows) {
      const l = loteNorm(r.lote);
      if (esLote(l) && r.departamento) destino.set(l, { departamento: String(r.departamento).trim(), ciudad: String(r.ciudad || '').trim() });
    }
    if ((t.servicios || { rows: [] }).rows.length && !destino.size) avisos.push('La hoja Servicios llegó sin datos de destino: si en el libro sí tiene datos, vuelve a publicarla (Archivo → Compartir → Publicar en la web).');
    const ots = new Map();
    for (const r of t.ots.rows) {
      const l = loteNorm(r.lote);
      const fecha = isoDate(r.fecha);
      if (!esLote(l) || !fecha) continue;
      const prev = ots.get(l);
      if (prev && prev.fecha > fecha) continue;
      const resp = norm(r.responsable);
      ots.set(l, { fecha, solucion: String(r.solucion || '').trim(), responsableHoja: resp === 'PROVEEDOR' ? 'Proveedor' : resp === 'PLATAFORMA' ? 'Plataforma' : '', obs: r.obs || '', quien: r.quien || '' });
    }
    // Movimientos de salida (hoja Traslados, copia de Salidas 939). Clase de movimiento:
    // 161 = envío a proveedor · 101 = regreso del proveedor · 601 = entrega al cliente (taller) · 939 = traslado (venta).
    // Sin clase se asume 939.
    // Ingresos del taller desde CORTE_INGRESOS: se siguen aunque no estén en ninguna otra hoja (quedan "Por iniciar").
    for (const r of t.inventario.rows) {
      const l = loteNorm(r.lote);
      const fecha = isoDate(r.fecha);
      if (!esLote(l) || !fecha || fecha < CORTE_INGRESOS) continue;
      if (tipoCentro(String(r.centro || '').trim()) === 'Taller') get(l);
    }
    const sal = new Map();
    for (const r of t.traslados.rows) {
      const l = loteNorm(r.lote);
      if (!lotes.has(l)) continue;
      const fecha = isoDate(r.fecha);
      if (!fecha) continue;
      if (!sal.has(l)) sal.set(l, []);
      sal.get(l).push({ fecha, mov: String(r.mov || '939').trim() });
    }
    // Inventario: solo para los lotes que se siguen (fechas de entrada, centro y producto).
    const inv = new Map();
    for (const r of t.inventario.rows) {
      const l = loteNorm(r.lote);
      if (!lotes.has(l)) continue;
      const fecha = isoDate(r.fecha);
      if (!fecha) continue;
      if (!inv.has(l)) inv.set(l, []);
      inv.get(l).push({ fecha, centro: r.centro, producto: r.producto, material: r.material });
    }

    const out = [];
    for (const L of lotes.values()) {
      L.regs.sort((a, b) => (a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : 0));
      L.asig.sort((a, b) => (a.dt < b.dt ? -1 : 1));
      L.insp.sort((a, b) => (a.dt < b.dt ? -1 : 1));
      const asig = L.asig[L.asig.length - 1] || null; // la asignación más reciente manda
      const insp = L.insp[L.insp.length - 1] || null; // la inspección más reciente manda
      // Cierre manual: vale si no hay una inspección aprobada ni una inspección posterior a esa fecha.
      const man = manual.get(L.lote) || null;
      const manualVale = !!(man && !(insp && (insp.resultado === 'APROBADO' || insp.fecha > man.fecha)));
      // Empaque (03/11): un lote empacado (por el tapicero o el empacador) queda Listo desde su primer empaque.
      // Si la inspección más reciente es REPROCESO, solo cuenta un empaque posterior a esa inspección.
      const inspApr = !!(insp && insp.resultado === 'APROBADO');
      const empaques = L.regs.filter((r) => r.area_id === 'emp' && !(insp && insp.resultado === 'REPROCESO' && r.fecha < insp.fecha)).map((r) => r.fecha).sort();
      const empListo = !inspApr && !manualVale && empaques.length ? empaques[0] : null;
      // Regreso del proveedor (101) = el producto ya pasó la inspección de ingreso y quedó Listo (04/11).
      // Si el inspector lo marcó REPROCESO, entra al sistema pero con intervención del taller: no cuenta como listo.
      const movs0 = (sal.get(L.lote) || []).slice().sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
      const env0 = movs0.filter((m) => m.mov === '161').pop() || null;
      const reg0 = env0 ? movs0.find((m) => m.mov === '101' && m.fecha >= env0.fecha) || null : null;
      const reprocesoTrasEnvio = !!(env0 && insp && insp.resultado === 'REPROCESO' && insp.fecha >= env0.fecha);
      const tallerTrasRegreso = !!(reg0 && L.regs.some((r) => r.area_id !== 'emp' && r.fecha > reg0.fecha));
      const provListo = !inspApr && !manualVale && !empListo && reg0 && !reprocesoTrasEnvio && !tallerTrasRegreso ? reg0.fecha : null;
      const aprobado = inspApr || manualVale || !!empListo || !!provListo;
      const reproArea = !aprobado && insp && insp.resultado === 'REPROCESO' ? areaDe(insp.reproceso, '') : null;

      const inicio = (asig && asig.fecha) || (L.regs[0] && L.regs[0].fecha) || null;
      const entradas = (inv.get(L.lote) || []).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
      const ref = inicio || (insp && insp.fecha) || hoy;
      const previas = entradas.filter((e) => e.fecha <= ref);
      const entrada = previas[previas.length - 1] || entradas[entradas.length - 1] || null;

      const ultimoReg = L.regs[L.regs.length - 1];
      const centro = (asig && asig.centro) || (ultimoReg && ultimoReg.centro) || (insp && insp.centro) || (entrada && entrada.centro) || '';
      const producto = (asig && asig.producto) || (ultimoReg && ultimoReg.producto) || (insp && insp.producto) || (entrada && entrada.producto) || '';

      const celdas = {};
      for (const A of AREAS) {
        const regs = L.regs.filter((r) => r.area_id === A.id);
        const asignado = asig && (A.id === 'eban' ? asig.eban : A.id === 'tapi' ? asig.tapi : '') || '';
        const piezasAsig = asig ? num(A.id === 'eban' ? asig.p_eban : A.id === 'tapi' ? asig.p_tapi : null) : null;
        const tecnicos = [...new Set(regs.slice().reverse().map((r) => r.tecnico).filter(Boolean))];
        const ultima = regs.length ? regs[regs.length - 1].fecha : null;
        // Registrado: azul mientras el lote no esté aprobado; verde solo cuando calidad lo aprobó.
        const hecho = aprobado ? 'verde' : 'azul';
        let estado;
        if (reproArea === A.id) {
          const despues = regs.filter((r) => r.dt > insp.dt);
          estado = despues.length ? hecho : 'reproceso';
        } else if (regs.length) estado = hecho;
        else if (asignado) estado = aprobado ? 'sinreg' : 'rojo';
        else estado = 'gris';
        celdas[A.id] = { estado, tecnicos, ultima, asignado, piezasAsig, regs, piezas: regs.reduce((s, r) => s + (r.piezas || 0), 0) };
      }

      const D = det.get(L.lote) || null;
      // Movimientos desde el ingreso del lote (los anteriores son de otro paso por la plataforma).
      const desdeIngreso = (entrada && entrada.fecha) || inicio || '';
      const movs = (sal.get(L.lote) || []).filter((m) => m.fecha >= desdeIngreso).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
      // Salida de la plataforma: primera entrega al cliente (601) o traslado (939).
      const salida = movs.find((m) => m.mov === '601' || m.mov === '939') || null;
      const traslado = salida ? salida.fecha : null;
      // Envío a proveedor (161): el más reciente.
      const envios = movs.filter((m) => m.mov === '161');
      const envioProv = envios.length ? envios[envios.length - 1].fecha : null;
      const empaque = celdas.emp.regs.length ? celdas.emp.regs[0].fecha : null;
      // Regreso del proveedor (101): el primero después del último envío.
      const regresoProv = envioProv ? ((movs.find((m) => m.mov === '101' && m.fecha >= envioProv) || {}).fecha || null) : null;
      // El producto está de vuelta en la plataforma si hay 101, o trabajo del taller o inspección de calidad después del envío.
      const regPost = envioProv ? L.regs.find((r) => r.fecha > envioProv) : null;
      const inspPost = envioProv && insp && insp.fecha >= envioProv ? insp : null;
      const evidencias = [regresoProv, regPost && regPost.fecha, inspPost && inspPost.fecha].filter(Boolean).sort();
      const volvio = !!(envioProv && evidencias.length);
      const vueltaProv = volvio ? evidencias[0] : null; // primera señal de que volvió
      const diasProv = envioProv ? dias(envioProv, vueltaProv || hoy) : null;
      let estado;
      if (salida) estado = salida.mov === '601' ? 'Entregado' : 'Trasladado';
      else if (aprobado) estado = 'Listo';
      else if (insp && insp.resultado === 'REPROCESO') estado = 'Reproceso';
      else if (envioProv && !volvio) estado = 'En proveedor';
      else if (L.regs.length) {
        const asignadas = AREAS.filter((A) => celdas[A.id].asignado);
        const completas = asignadas.length && asignadas.every((A) => celdas[A.id].estado === 'azul');
        estado = celdas.emp.estado === 'azul' || completas ? 'Por inspeccionar' : 'En proceso';
      } else if (D && D.asignacion === 'PROVEEDOR') estado = 'Proveedor no ha venido por el servicio'; // determinado a proveedor, sin movimiento 161
      else estado = 'Por iniciar';
      // Producto importado: Determinación = PRODUCTO IMPORTADO / IMPORTADO (06/11), o centro 2000 con proveedor no nacional según
      // el país de origen del material (14/12). No recibe reparación, no entra en ningún estado del flujo y no se mira su picking.
      const materialL = (entrada && entrada.material) || (entradas.find((e) => e.material) || {}).material || '';
      const org = origen.get(String(materialL).trim()) || null;
      const extranjero = !!(org && String(centro).trim() === '2000' && !/^colombia$/i.test(org.pais));
      const importado = !!(D && TIPO_DET[D.asignacion] === 'Importado') || extranjero;
      // Importado que ya no está en stock en 2000/2500/2503 → "Producto importado en Outlet" (15/12). Solo si el stock llegó.
      const enPlataforma = [...(stock.get(L.lote) || [])].some((c) => CENTROS_PLATAFORMA.includes(c));
      if (importado) estado = stock.size && !enPlataforma ? 'Producto importado en Outlet' : 'Producto importado';

      const fin = manualVale ? man.fecha : inspApr ? insp.fecha : empListo || provListo;
      const motivoFin = manualVale ? 'cierre manual' : inspApr ? 'inspección' : empListo ? 'empacado' : provListo ? 'regresó de proveedor' : '';
      // Fecha en que el lote quedó listo: inspección APROBADO; si no hay inspección, el primer empaque.
      const listo = fin ? { fecha: fin, motivo: motivoFin } : empaque ? { fecha: empaque, motivo: 'empacado' } : null;
      const dListoSalida = listo && (!traslado || traslado >= listo.fecha) ? dias(listo.fecha, traslado || hoy) : null;
      // Alerta de picking. El lote cuenta como listo para el picking con lo primero que ocurra:
      // inspección APROBADO, empaque registrado o traslado (939). Picking anteriores al corte no generan alerta.
      const picking = D ? D.picking : null;
      // El regreso del proveedor (101) también cuenta: el producto ya está en la plataforma para el picking.
      const cierres = [fin && { fecha: fin, motivo: motivoFin }, empaque && { fecha: empaque, motivo: 'empacado' }, regresoProv && { fecha: regresoProv, motivo: 'regresó de proveedor' }, salida && { fecha: salida.fecha, motivo: salida.mov === '601' ? 'entregado' : 'trasladado' }]
        .filter(Boolean).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
      const cierre = cierres[0] || null;
      let alerta = null;
      const dPick = picking ? dias(hoy, picking) : null;
      const O = ots.get(L.lote) || null;
      let otsInfo = null;
      if (O) {
        // Responsable: si a la fecha de picking (o de la OTS, si no hay picking) el producto estaba en el proveedor o el
        // proveedor no había venido por él, el incumplimiento es del proveedor; si no, de la plataforma. La hoja manda.
        const ref = picking || O.fecha;
        const enProv = !!(envioProv && envioProv <= ref && !(regresoProv && regresoProv <= ref));
        const sinRecoger = !!(D && D.asignacion === 'PROVEEDOR' && (!envioProv || envioProv > ref) && !L.regs.some((r) => r.fecha <= ref));
        const auto = enProv || sinRecoger ? 'Proveedor' : 'Plataforma';
        otsInfo = { ...O, responsable: O.responsableHoja || auto, auto: !O.responsableHoja, incumple: !!(picking && O.fecha > picking) };
      }
      if (picking && !importado) {
        if (O && !(cierre && cierre.fecha <= O.fecha)) alerta = otsInfo.incumple ? 'ots_incumple' : 'ots_prematura';
        else if (cierre) alerta = cierre.fecha <= picking ? 'a_tiempo' : 'tarde';
        else if (CORTE_ALERTAS && picking < CORTE_ALERTAS) alerta = 'previo';
        else if (dPick < 0) alerta = 'vencido';
        else if (dPick === 0) alerta = 'hoy';
        else if (dPick <= DIAS_AVISO) alerta = 'proximo';
        else alerta = 'en_plazo';
      }
      const tipoBase = tipoCentro(centro || (entrada && entrada.centro) || '');
      // Determinado a PROVEEDOR, sin envío (161) y con trabajo registrado en el taller: se reparó en la plataforma
      // (cambio de estrategia interno), así que se muestra como Taller plataforma.
      const cambioPlataforma = !!(D && D.asignacion === 'PROVEEDOR' && !envioProv && L.regs.length);
      // Taller sin determinación: si ya fue al proveedor (161) se toma como Taller proveedor; si tiene trabajo
      // registrado en el taller, como Taller plataforma (12/11). Se marca con * en el tablero.
      const inferido = !D && tipoBase === 'Taller' ? (envioProv ? 'Taller proveedor' : L.regs.length ? 'Taller plataforma' : '') : '';
      const tipo = importado ? 'Importado' : cambioPlataforma ? 'Taller plataforma' : D ? (TIPO_DET[D.asignacion] || 'Taller') : inferido || tipoBase;
      // Último movimiento: ingreso, asignación, registros, inspecciones y salidas (161/601/939).
      const fechas = [entrada && entrada.fecha, asig && asig.fecha, ...L.regs.map((r) => r.fecha), ...L.insp.map((i) => i.fecha), ...movs.map((m) => m.fecha)].filter(Boolean).sort();
      out.push({
        lote: L.lote,
        producto,
        // Código del producto (Material de SAP) tomado de la hoja Ingresos.
        material: (entrada && entrada.material) || (entradas.find((e) => e.material) || {}).material || '',
        centro,
        tipo,
        determinacion: D ? D.asignacion : '',
        pieza: D ? D.pieza : '',
        proveedor: D ? D.proveedor : '',
        departamento: (destino.get(L.lote) || {}).departamento || '',
        ciudad: (destino.get(L.lote) || {}).ciudad || '',
        picking,
        picking_txt: D ? D.picking_txt : '',
        alerta,
        ots: otsInfo,
        d_picking: dPick,
        // Días de retraso frente al picking: incumplido (sin cerrar) o cumplido tarde.
        retraso: alerta === 'vencido' ? -dPick : alerta === 'tarde' ? dias(picking, cierre.fecha) : null,
        cierre,
        traslado,
        salida_mov: salida ? salida.mov : null,
        envio_prov: envioProv,
        regreso_prov: regresoProv,
        vuelta_prov: vueltaProv,
        dias_prov: diasProv,
        // Determinado a proveedor pero sin movimiento 161 (todavía no se ha enviado).
        sin_envio_prov: !!(D && D.asignacion === 'PROVEEDOR' && !envioProv && !salida && !cambioPlataforma),
        cambio_plataforma: cambioPlataforma,
        tipo_inferido: !!inferido,
        movs,
        listo,
        d_listo_salida: dListoSalida,
        listo_abierto: !!listo && !traslado,
        empaque,
        entrada: entrada ? entrada.fecha : null,
        entradas: entradas.map((e) => e.fecha),
        asignacion: asig ? asig.fecha : null,
        asignaciones: L.asig.length,
        inicio,
        celdas,
        insp,
        manual: manualVale ? man : null,
        empacado_listo: empListo,
        regreso_listo: provListo,
        importado,
        pais_origen: org ? org.pais : '',
        importado_por_pais: extranjero && !(D && TIPO_DET[D.asignacion] === 'Importado'),
        inspecciones: L.insp,
        estado,
        fin,
        d_entrada_inicio: dias(entrada && entrada.fecha, inicio),
        d_inicio_fin: dias(inicio, fin || hoy),
        d_total: dias(entrada && entrada.fecha, fin || hoy),
        abierto: !fin,
        ultimo_mov: fechas[fechas.length - 1] || null,
        tecnicos: [...new Set([asig && asig.eban, asig && asig.tapi, ...L.regs.map((r) => r.tecnico)].filter(Boolean))],
        regs: L.regs,
      });
    }
    return { lotes: out, avisos };
  }

  // Primer nombre + primer apellido. En la hoja Tecnico unos nombres empiezan por apellido y otros por nombre,
  // así que los conocidos van en esta tabla. Para uno nuevo: con 4 palabras se asume APELLIDO APELLIDO NOMBRE NOMBRE;
  // si no, se toman las dos primeras palabras. Para corregir uno, agrégalo aquí.
  const NOMBRES = {
    'ACUNA DAVILA RIDER JOSE': 'Rider Acuña',
    'MANOTAS BARRAZA ROBERTO WILLY': 'Willy Manotas',
    'OJEDA FERRER NAYIB': 'Nayib Ojeda',
    'PUELLO ROBERTH': 'Roberth Puello',
    'CENTENO NAVARRO ROBINSON': 'Robinson Centeno',
    'PEREZ GASTELBONDO DAYAN': 'Dayan Pérez',
    'CASTILLO LOZANO EDWIN ALBERTO': 'Edwin Castillo',
    'NUNEZ RODRIGUEZ JOHNNY JUNIOR': 'Johnny Núñez',
    'VARELA LEIVA LUIS EDUARDO': 'Luis Varela',
    'VILLAREAL JHON': 'Jhon Villareal',
    'JHOAN MANOTAS': 'Jhoan Manotas',
    'JOHANA ESTER MAHECHA CELIS': 'Johana Mahecha',
    'YESICA DEL CARMEN ROSALES': 'Yesica Rosales',
    'EFREN PALENCIA': 'Efrén Palencia',
    'ANDRES SIERRA': 'Andrés Sierra',
    'NAIRITH ORDONEZ NORIEGA': 'Nairith Ordoñez',
    'BRANDON ARIZA': 'Brandon Ariza',
    'PAUL MORA': 'Paul Mora',
  };
  const tc = (s) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  const nombreCorto = (n) => {
    const k = norm(n).replace(/\s+/g, ' ');
    if (!k) return '';
    if (NOMBRES[k]) return NOMBRES[k];
    const w = String(n).trim().split(/\s+/);
    return tc(w.length === 4 ? `${w[2]} ${w[0]}` : w.slice(0, 2).join(' '));
  };

  const api = { construir, nombreCorto, CORTE_ALERTAS, CORTE_INGRESOS, AREAS, areaDe, tipoCentro, isoDate, isoDT, loteNorm, dias };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Seguimiento = api;
})(typeof window !== 'undefined' ? window : globalThis);
