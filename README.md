# Dashboard de seguimiento taller

Cumplimiento de piezas por técnico y área del taller de reacondicionamiento.

**Enlaces**
- Productividad (para compartir): https://itsjmpg028.github.io/juan-pena/
- Seguimiento de lotes (para compartir): https://itsjmpg028.github.io/juan-pena/seguimiento.html
- Indicadores (solo desde el panel de administrador): https://itsjmpg028.github.io/juan-pena/indicadores.html
- Bandeja del supervisor (solo desde el panel de administrador): https://itsjmpg028.github.io/juan-pena/bandeja.html
- Panel de administrador (pestañas Productividad · Seguimiento · Indicadores · Bandeja del supervisor): https://itsjmpg028.github.io/juan-pena/admin.html — `#seguimiento` abre directo esa pestaña. No tiene contraseña: cualquiera con el enlace lo ve.

Cada tablero es independiente (sin enlaces al otro); admin.html los muestra dentro de pestañas con iframes.

- Lee en vivo las hojas *Registro de PrOD*, *Tecnico* y *Calendario* del libro APP JAMAR, publicadas en la web como CSV (enlaces en `shim.js`).
- Se recarga sola cada 5 minutos.
- Selector **Piezas | Lotes**: mide contra Meta_Diaria_Piezas o Meta_Diaria_Lotes (hoja Tecnico).
- Meta a la fecha = meta diaria × días hábiles transcurridos del mes (incluido hoy). Estado: Cumple ≥ 100 %, Cerca 85–99 %, Bajo < 85 %.
- Regla de lotes: un lote (6–8 dígitos) cuenta una sola vez por área y tipo de servicio; lo gana el primer registro. Los códigos 101 y 102 se pueden repetir (cada registro suma 1). Otros valores (CP, x, 5s…) suman 1 y salen como "Lote por revisar". Un lote escrito con "2026" pegado al final se lee sin ese "2026".

Archivos: `index.html` (página), `calcs.js` (conversión de datos y cálculos), `shim.js` (carga de datos y filtros), `tokens.css` (colores y tipografía).

## Seguimiento de lotes

**Ver:** https://itsjmpg028.github.io/juan-pena/seguimiento.html

Una fila por lote con su recorrido: Fecha de ingreso (Inventario → Fe.contabilización) · Asignación · Ebanistería · Acabados · Costura · Tapicería · Empaque · Inspección · Estado · días Ingreso → asignación, Asignación → listo y Total.

- Lee las hojas *Registro de PrOD*, *Asignación*, *Inspección Calidad* e *Ingresos* publicadas como CSV. *Ingresos* es una copia automática (fórmula FILTER en A1, solo entradas desde el 01/05/2026 por rendimiento; desde 04/11) de columnas de *Inventario* — Lote, Fe.contabilización, Centro, Texto breve de material —, para no publicar clientes ni valores.
- Lotes incluidos: todo lote asignado y todo lote con registros de producción (6–8 dígitos; 101/102 y valores raros no se siguen).
- Tipo por centro: 2000, 2001, 2006 = Taller; 2500, 2503, 2506, 2508 = Venta. El ORIGEN que elige el inspector se muestra aparte.
- Áreas: Acabados incluye POLICHE; Empaque = TIPO DE SERVICIO "EMPAQUE" (lo registre quien lo registre).
- Colores: rojo = asignado sin registrar; azul = registrado sin inspección (técnico y última fecha); verde = lote aprobado por calidad; naranja = lote inspeccionado pero el técnico asignado nunca registró; gris = el área no participó. Lote aprobado = fila en verde.
- Estados: Por iniciar · En proceso · Por inspeccionar (áreas asignadas completas o empacado) · Reproceso · Listo (inspección más reciente APROBADO).
- Fecha de ingreso: la entrada de Inventario más reciente que sea anterior al inicio del trabajo.
- Determinación (hoja *Determinación*, solo lotes del taller 2000): TALLER → "Taller plataforma", PROVEEDOR → "Taller proveedor", PRODUCTO IMPORTADO → "Importado": no recibe reparación, su estado es siempre "Producto importado" (sin alertas de picking) ; en Indicadores cuenta solo en el Flujo semanal (ingreso y salida), no en tiempos, picking, calidad ni envejecidos (06/11). Lotes del taller que no están en la hoja: "Taller sin determinación". Todo lote de Determinación se sigue aunque no tenga registros; si es de proveedor y no tiene registros ni inspección, su estado es "En proveedor".
- Picking (FECHA DE PICKING): si el lote no está listo ni ha salido muestra "Vencido · hace N d", "Vence hoy" o "Vence en 1–2 d"; si ya está listo, regresó del proveedor (101) o salió, la fecha y cómo (p. ej. "inspección 28/10" o "regresó de proveedor 24/10"). Solo picking desde el 01/10/2026 (CORTE_ALERTAS; era 26/10 hasta el 12/11). Filtro y contadores de Vencidos / Vencen hoy / Próximos; en Excel "Aviso de picking" y "Días para picking". Sin vista de incumplimientos (desactivada 28/10).
- Indicadores en un panel compacto por grupos: En proceso, Cerrados, Picking y Tiempos promedio; cada contador filtra la tabla.
- Movimientos (hoja *Traslados*, copia por fórmula de Lote, fecha, centro y clase de movimiento de *Salidas 939*), desde el ingreso del lote:
  - 161 = envío a proveedor: estado "En proveedor · desde dd/mm" hasta que haya un registro de trabajo posterior. Lote con determinación PROVEEDOR sin 161: "Proveedor no ha venido por el servicio" Si ya tiene trabajo registrado en el taller, su tipo cambia a "Taller plataforma" (marcado con * y explicado al pasar el cursor).
  - Taller sin determinación con 161 → se toma como Taller proveedor*; con registros del taller → Taller plataforma* (12/11).
  - Importado en Outlet (15/12): importado que ya no está en el stock de 2000/2500/2503 (Inv Act → columnas D:E "Lote en stock" / "Centro actual" de la hoja Origen) = estado "Producto importado en Outlet"; si sigue allí, "Producto importado". Si el stock no llega, no se marca Outlet.
  - Importado por país (14/12): hoja Origen (gid 1936140027) = Material | País de origen | Proveedor regular, de ZMAT (A, X, O) + Inv Act (A, AB, M). Lote del centro 2000 cuyo material tiene país distinto de Colombia → tipo Importado, estado "Producto importado", sin alertas de picking. También Determinación = IMPORTADO.
  - Destino (17/11): hoja Servicios (gid 1815200341) = IMPORTRANGE de "Detalle servicio 3" (libro Inventario plataforma galapa) con Lote, Departamento y Ciudad. Filtros Departamento y Ciudad en Seguimiento; destino en el tooltip, el detalle y el Excel.
  - Barra de filtros simplificada (06/12): Buscar · Tipo (Todos, Taller plataforma, Taller proveedor, Venta, Importado) · Estado (incluye Picking vencido/hoy/próximo) · Departamento · Ciudad (solo con departamento elegido) · Periodo (siempre sobre el último movimiento) · "Más filtros" (Proveedor y Técnicos) · Restablecer. Se quitaron Asignación, Fecha de picking y el selector de campo de fecha.
  - Tarjeta "Talleres sin determinación" (grupo Determinación): lotes tipo Taller (no están en Determinación) abiertos y sin intervención (sin registros, sin 161, sin inspección); también en el filtro Estado (12/11).
  - Ingresos del taller (centros 2000/2001/2006) desde el 01/10/2026 (CORTE_INGRESOS; era 26/10 hasta el 12/11) se siguen aunque no estén en ninguna otra hoja: quedan "Por iniciar" y cuentan en el flujo y en envejecidos. Venta solo se sigue si tiene actividad.
  - 101 = regreso del proveedor: el producto ya pasó la inspección de ingreso, así que queda **Listo** con la fecha del 101 (motivo "regresó de proveedor"). Excepción: si la inspección más reciente después del envío (161) es REPROCESO, o hay trabajo del taller (no empaque) después del 101, sigue el flujo normal (Reproceso / En proceso / … hasta aprobar o empacar). Cambio del 04/11; antes existía el estado "Regresó de proveedor". La inspección de Paul o un registro de trabajo después del envío también cuentan como que el producto volvió.
  - 601 = entrega al cliente (taller): estado "Entregado" con la fecha.
  - 939 = traslado (venta): estado "Trasladado" con la fecha.
- Última columna "Listo → salida": días desde que el lote quedó listo (inspección APROBADO; si no hay, primer empaque) hasta la primera salida 601 o 939. Si sigue en la plataforma, se cuenta hasta hoy (en cursiva). Tarjeta "Promedio listo → salida".
- Filtro Estado: Listos (aprobados por calidad), Listos para picking (aprobados o empacados), No listos y cada estado. Los lotes con picking pendiente se muestran aunque no tengan movimiento reciente, y los vencidos o que vencen hoy van primero.
- Código del producto: la hoja *Ingresos* trae también *Material* (columna I de Inventario). Se ve al pasar el cursor sobre el lote, en el encabezado del recorrido desplegado y en el Excel ("Código material").
- Al pasar el cursor sobre el lote se ve la PIEZA, la determinación y la fecha de picking.
- Botón **Descargar Excel**: exporta a .xlsx todos los lotes que cumplen los filtros actuales (no solo los visibles), en el orden de la tabla. Hoja *Lotes* (44 columnas, fechas reales de Excel, autofiltro) y hoja *Filtros* (filtros aplicados, fecha de generación y notas). Usa SheetJS 0.18.5 desde cdnjs, cargado al hacer clic.
- Filtro "Último movimiento": cuenta la fecha de ingreso, la asignación, los registros, las inspecciones y las salidas (161/601/939).
- Orden de columnas (29/10): Lote · Tipo · Fecha de ingreso · Fecha de picking · Estado · Asignación · áreas · Inspección · días. El Excel sigue el mismo orden.
- Lotes sin intervención del taller (sin asignación ni registros) que están o estuvieron con el proveedor: las 5 columnas de área se reemplazan por una sola franja: "En el proveedor" (enviado dd/mm · N días allá), "Reparado por el proveedor" (enviado · aprobado · salida), "Proveedor · reproceso" o "Proveedor no ha venido por el servicio". En Excel: columna "Trabajado por".
- Filtro **Fechas**: se elige la fecha (último movimiento, ingreso, picking, asignación, inspección, salida 601/939 o envío a proveedor 161) y el periodo (últimos 7/15/30/60/90 días, todo, o rango personalizado Desde–Hasta).
- Filtro **Técnicos** de selección múltiple, con búsqueda y botones "Seleccionar todos" / "Quitar todos"; muestra cuántos lotes tiene cada técnico.
- Proveedor (columna *Proveedor* de la hoja *Determinación*): se ve al pasar el cursor sobre el lote, en la franja de proveedor, en el recorrido desplegado y en el Excel; filtro Proveedor (todos, con/sin proveedor o uno en particular); el buscador también encuentra por proveedor y código.
- **Cierres manuales** (hoja *Cierres manuales*: Lote · Fecha listo · Motivo · Registrado por): el lote queda "Listo" en esa fecha (verde, "Listo (manual)" en la columna Inspección) si no tiene una inspección aprobada ni una inspección posterior. Para catalogar otro lote como listo, agregar una fila.
- **Empaque = listo** (03/11): un lote con empaque registrado (TIPO DE SERVICIO EMPAQUE o área EMPAQUE, sea tapicero o empacador) queda "Listo" desde su primer empaque; la columna Inspección dice "Listo (empacado)". Si la última inspección es REPROCESO, solo cuenta un empaque posterior. Una inspección aprobada o un cierre manual tienen prioridad.

## Indicadores (indicadores.html + indicadores-calcs.js)

Pestaña del panel de administrador. Usa los mismos lotes de seguimiento-calcs.js. Filtros: periodo (últimos 30/60/90 días, mes actual, mes anterior, rango), tipo y proveedor. Cada indicador se compara con el periodo anterior de igual duración.

- **Resumen** (metas iniciales en `METAS` de indicadores-calcs.js; semáforo verde = cumple, amarillo = a menos del 10 %, rojo = lejos):
  - Cumplimiento de picking (≥ 90 %): lotes con picking en el periodo listos, regresados de proveedor o salidos a más tardar ese día.
  - Tiempo de ciclo ingreso → listo (≤ 10 d, mediana).
  - Listo → salida (≤ 3 d, mediana) de los lotes entregados (601) o trasladados (939) en el periodo.
  - Calidad a la primera (≥ 95 %): primera inspección de cada lote aprobada.
  - Lotes envejecidos: abiertos, con movimiento en los últimos 60 días y más de 15 días desde su ingreso (foto de hoy).
  - Lotes listos por semana, con mini gráfica.
- **Flujo semanal**: barras por semana (lunes) de lotes en seguimiento que entraron (fecha de ingreso), quedaron listos y salieron (601/939), con tooltip, vista de tabla, siempre separado en dos gráficas lado a lado con la misma escala: **Taller** (plataforma + proveedor) y **Recuperación / venta**; la tabla tiene columnas por cada uno y cada uno muestra su neto (entraron − salieron). Si el filtro Tipo excluye uno, su panel lo indica.
- **Tiempos por etapa**: por tipo (Taller plataforma, Taller proveedor, Venta), días promedio de ingreso → inicio (asignación, primer registro o envío a proveedor), inicio → listo y listo → salida, de los lotes que quedaron listos en el periodo.
- **Antigüedad de lo abierto** (foto de hoy): matriz estado × días desde el ingreso (0–7, 8–15, 16–30, > 30) de los lotes sin cerrar con movimiento en 60 días.
- **Calidad**: inspecciones del periodo (todos los inspectores: Paul Mora y, desde 04/11, Efren Palencia), % aprobadas, reproceso por área, resultados por origen y por inspector.
- **Proveedores**: por proveedor, lotes enviados (161) en el periodo, regresaron, días promedio en proveedor, siguen allá, mayor espera y % de regreso antes del picking.

## OTS (otro tipo de solución)
Hoja **OTS** (gid 1730200711): Lote · Fecha OTS · Solución (C, NTC, CT, CP, Dev) · Responsable (Proveedor/Plataforma, opcional) · Observación · Registrado por.
- Un lote con OTS deja de mostrarse como vencido / vence hoy / próximo; en la columna de picking aparece "OTS · tipo". El estado del lote no cambia (sigue su flujo).
- OTS después de la fecha de picking = incumplimiento (cuenta como no cumplido en "picking a tiempo"); antes del picking = solución prematura, no se cuenta.
- Responsable deducido: en la fecha de picking el producto estaba en el proveedor (161 sin 101) o el proveedor no había venido por él (Determinación PROVEEDOR sin 161 ni trabajo del taller) → Proveedor; si no → Plataforma. La columna Responsable de la hoja lo reemplaza.
- Si el lote ya estaba listo/regresado/salido antes de la OTS, manda ese cierre.

## Bandeja del supervisor

**Ver:** pestaña "Bandeja del supervisor" del panel de administrador (`admin.html#bandeja`) o https://itsjmpg028.github.io/juan-pena/bandeja.html

Lo que necesita atención hoy. Usa las mismas hojas y la misma lógica de estados que Seguimiento (`seguimiento-calcs.js`); la lógica propia está en `bandeja-calcs.js` (funciones puras, probadas en Node).

1. **Asignaciones sin registro, por técnico:** el técnico asignado (asignación más reciente del lote) no tiene ningún registro del lote y pasaron más de N días (2 por defecto). Indica si lo registró otro técnico de la misma área y marca a quien lleva 7 días o más sin registrar nada. No incluye lotes cerrados (Listo, Entregado, Trasladado, Producto importado).
2. **Reprocesos sin reinspección:** última inspección = REPROCESO. "Listo para reinspeccionar" si hay trabajo registrado después de la inspección o, si el reproceso fue a PROVEEDOR, un regreso 101 posterior.
3. **Trabajados sin inspección:** lotes abiertos (no listos, ni en reproceso, ni en el proveedor) con último registro de recuperación desde el 26/10/2026 y sin inspección ese día o después, con N días o más (3 por defecto). Pestañas Taller / Venta.

Colores por días: rojo 10+, ámbar 5–9, gris menos de 5. Los plazos se eligen arriba y se recuerdan en el navegador.

## Torre de control (PROPUESTA, 09/12)
`torre.html` — página aparte, no enlazada en el panel de administrador. Usa los mismos datos y `seguimiento-calcs.js`. Clasifica cada compromiso de picking en Incumplido / En riesgo / Vigilar / En plazo con un "listo estimado" (hoy + días típicos según el estado; supuestos en el objeto `SUP` al inicio del script), más "Por despachar" (listos sin salida con picking vencido o en 7 días). Muestra calendario de compromisos, acciones por responsable, cola de acción ordenada por urgencia, despachos por ciudad y puntos ciegos. Botón "Descargar Excel" (09/12): hoja *Cola de acción* con los filtros actuales y hoja *Resumen* (riesgos, responsables, supuestos). Supuestos definidos por Juan: taller 6 d, inspección 1 d, proveedor 6 d; la gestión con proveedores la hace Juan.
