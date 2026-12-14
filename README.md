# Haven Gym · Portada y recepción

Ejecutá `npm ci` si faltan dependencias y `npm run dev` para abrir la dirección local indicada por Vite.

## Recorrido de presentación

1. En **Inicio**, usá las flechas para presentar el club, la sala de fuerza y el entrenamiento en grupo. **Quiero entrenar** abre WhatsApp con el número del club.
2. **Ver disciplinas** lleva al listado desplegable. La consulta de horarios abre un mensaje preparado que el visitante decide si envía.
3. En **Ubicación**, mostrá la fachada y la dirección. **Cómo llegar** busca el gimnasio en Google Maps.
4. **Recepción** abre el panel **Clientes**. Los indicadores filtran los ejemplos por estado o asistencia. Probá **Nuevo cliente** con un nombre ficticio y un CI de prueba único. Elegí el plan, revisá inicio y vencimiento, ajustá el monto y seleccioná efectivo o QR. El pago se registra como recibido, sin procesar dinero ni verificar una transferencia.
5. En la ficha, usá **Guardar tarjeta**. La imagen PNG se puede mostrar en otro teléfono o imprimir. El código contiene un identificador aleatorio estable del socio. La ficha del panel conserva el historial actualizado.
6. En **Asistencia → Escanear QR**, activá la cámara de recepción y presentá la tarjeta. Retirala para dar paso al siguiente socio. Sin cámara, elegí **Leer imagen del QR** y cargá el PNG en el mismo navegador de la inscripción. Probá leerlo dos veces para mostrar la prevención de duplicados.
7. También podés escribir el CI completo en Asistencia y pulsar Enter o buscar por nombre y elegir **Marcar**. Si te equivocás, usá **Deshacer** en el aviso. Cambiá la fecha del panel oscuro para consultar ingresos anteriores. La lista inferior sigue marcando ingresos de hoy.
8. En **Clientes → Sin vigencia**, pulsá **Renovar** en la fila del cliente. También podés elegir **Renovar plan** desde su ficha. Revisá el plan, importe y medio de pago anteriores, cambiá lo necesario y elegí **Confirmar renovación**. El período empieza hoy con el contador en cero. Se conservan los datos, el historial y el QR. Para mostrar las fechas actualizadas podés descargar de nuevo la tarjeta.

## Clases y reservas

1. Desde **Clases** elegí una semana. Filtrá por actividad, instructor o disponibilidad. El resumen considera las clases de la semana para la actividad e instructor seleccionados. El filtro de cupos solo cambia el cronograma.
2. En **Nueva clase** escribí o seleccioná la actividad, el instructor y la sala. Definí fecha, horas, cupos y repetición semanal. Si hay un cruce de sala o instructor, se indica la fecha y no se guarda la serie parcial. Cada sesión se edita o cancela por separado.
3. Abrí una clase y buscá por nombre o CI. **Reservar** exige vigencia para ese día y evita turnos simultáneos. Si se llena, usá **A espera**. Al retirar una reserva o ampliar el cupo, se confirma a quienes siguen en la fila en orden de llegada. No se envían mensajes.
4. El día de la clase marcá **Asistió** y luego **Cerrar asistencia**. Los demás quedan ausentes. Podés reabrir la lista para corregirla. Las marcas de clase son independientes del ingreso al gimnasio.
5. En **Resultados**, elegí tres semanas para incluir el historial de ejemplo. El período termina el domingo de la semana seleccionada. Compará por actividad, hora de inicio o instructor. La ocupación divide reservas entre cupos y la asistencia divide presentes entre reservas con lista cerrada. Las cancelaciones quedan excluidas. Una raya indica que no hay datos suficientes.
6. En la portada, **Horarios** refleja los cambios de esta semana y la próxima en el mismo navegador. Los visitantes pueden consultar por WhatsApp. Solo recepción confirma las reservas.

## Alcance de la demo

- Usá solo datos ficticios. La administración se abre sin autenticación y usa almacenamiento local del navegador en la misma dirección y puerto. La imagen de la tarjeta se puede copiar. El QR identifica el registro, sin verificar la identidad del portador. No publicar con datos reales.
- Se usa la hora de Bolivia, una marca por día y vencimiento al comenzar la fecha indicada. El 9 de diciembre vence el 9 de enero. Si falta el día equivalente se toma el último del mes. En Full Access e Ilimitado las 30 casillas son un contador visual. En Flex sí se limita a 30 ingresos en tres meses.
- Planes y precios de ejemplo basados en [campañas anteriores](docs/research/03-membresias-promociones.md). Confirmar tarifas, duración, reglas de renovación y acceso con Haven. La [cartelera histórica](docs/research/04-actividades-horarios.md) orienta los horarios de ejemplo. La demo inicializa seis semanas con instructores, capacidad, reservas y asistencias ficticias. Los planes vigentes se consideran aptos para cualquier actividad.

## Verificación

Ejecutá `npm run lint`, `npm run build` y `npm run test:demo` con Chrome instalado. La prueba utiliza un servidor temporal, verifica la portada y recepción en varios tamaños, lee una tarjeta descargada, simula una cámara y guarda capturas en .qa. Para revisar la compilación usá `npm run preview`.
