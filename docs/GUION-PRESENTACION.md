# Guion de presentación: MediCore (5 a 7 minutos)

Guion para presentar MediCore en la negociación. Sitio: https://juandiazpro.github.io/MediCore/

## Antes de empezar

- Abre el sitio en Chrome o Edge, de preferencia en una **ventana nueva**.
- Si ya se usó antes, entra como administración y ve a **Configuración → Avanzado → Restablecer datos**.
- Ten a la mano [`credenciales.txt`](../credenciales.txt). Solo existen 3 usuarios:
  - Administración: `admin@medicore.mx` / `Admin2026!`
  - Médico: `medico@medicore.mx` / `Medico2026!`
  - Recepción: `recepcion@medicore.mx` / `Recepcion2026!`
- Para mostrar los tres roles a la vez, abre tres pestañas e inicia sesión con un rol en cada una. Los datos se comparten entre pestañas del mismo navegador.
- La interfaz se presenta como un sistema en producción. Los datos siguen siendo simulados y viven en este navegador.

## 1. Bienvenida (20 s)

> "MediCore reúne agenda, expediente, seguimiento, caja y reportes para clínicas privadas."

- Muestra la portada y la vista previa de citas.
- Clic en **Iniciar sesión**.

## 2. Un sistema, tres roles (30 s)

> "Cada persona ve solo lo que necesita para hacer su trabajo."

- Inicia sesión como **Recepción**.
- Señala el menú: Tablero, Agenda, Pacientes, Seguimiento y Caja.
- Menciona que administración solo ve Tablero, Pacientes (lectura), Reportes, Auditar y Configuración: no agenda, no caja y no seguimiento operativo.
- > "Cada rol tiene su operación: recepción no atiende consultas, médico no cobra ni agenda, y administración no opera; solo audita."

## 3. Recepción: llegada, pago y pase (1 min 30 s)

1. **Tablero de recepción**: citas de hoy, por confirmar, por cobrar y recordatorios.
2. **Agenda**: vista de semana por médico. Arrastra una cita para reprogramarla; el sistema valida empalmes y horario.
3. Abre una cita → **Registrar llegada**:
   - Toma o sube una foto de verificación (opcional).
   - Genera el **pase de consulta** y descarga el comprobante para el paciente.
   - Si corresponde, cobra en ese momento.
4. > "El paciente se lleva un comprobante con folio. El médico lo pedirá para iniciar la consulta."

## 4. Médico: consulta con validación (1 min 30 s)

- Entra como **Médico** en otra pestaña.
- En su tablero, busca al paciente que acaba de llegar y pulsa **Atender**.
- En la pantalla de verificación, escribe el **código del pase** que trae el paciente.
- Llena rápido: temperatura, nota SOAP (una línea por campo), busca **"faringitis"** en CIE-10 y agrega un medicamento.
- **Cerrar consulta** → la cita pasa a "Asistió".
- **Descargar receta PDF** con folio y firma del médico.
- **Crear plan de seguimiento** para dentro de un mes.
- > "El médico no solo atiende: deja programado el regreso y todo queda rastreado."

## 5. Recepción cobra y cierra caja (45 s)

- Vuelve a la pestaña de **Recepción** → **Caja**.
- En **Por cobrar** aparece la atención del médico → **Cobrar**.
- Elige **Tarjeta** → **Cobrar y descargar recibo** (PDF con folio).
- Muestra el **corte de caja** por método y abre **Cerrar caja** para capturar el efectivo contado.

## 6. Administración: auditar sin operar (1 min 30 s)

- Entra como **Administración**.
- **Tablero**: citas de hoy, ocupación, inasistencia e ingresos del mes. Señala la caída de inasistencias después de los recordatorios.
- **Auditar**:
  - **Resumen** con citas, llegadas, pases validados, consultas, cobros y hallazgos.
  - **Hallazgos**: citas sin pase, llegadas sin consulta, atenciones sin pago, cobros sin cita y diferencias de caja.
  - **Citas y pases**: quién registró la llegada, qué pase se generó y quién lo validó.
  - **Cobros**, **Consultas**, **Planes**, **Comunicación** y **Bitácora**: quién cobró, qué se diagnosticó, qué seguimiento y mensajes quedaron, y quién hizo cada cambio.
  - **Cuentas**: pagos, cuentas por cobrar y exportación a PDF/Excel para revisión del contador.
- **Configuración → Avanzado**: archivo lógico de citas por año y restablecimiento de datos.
- > "Administración no agenda, no cobra y no atiende: solo revisa la operación y detecta discrepancias."

## 7. Cierre (20 s)

> "MediCore está listo para operar con una arquitectura que separa las pantallas de los datos. Para el producto real se conecta un backend seguro sin rehacer la interfaz."

- Muestra la vista en celular o tableta.
- Menciona que los datos de esta instalación son simulados y no deben usarse con información real.

## Preguntas frecuentes

| Pregunta                       | Respuesta corta                                                                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------- |
| ¿Los datos son reales?         | No. Son ficticios y se guardan en este navegador; nada sale a un servidor.                          |
| ¿Se envían WhatsApp de verdad? | No. El envío queda registrado en la bandeja; el producto real usaría la API de WhatsApp Business.   |
| ¿Cumple la NOM-004/NOM-024?    | La estructura imita el expediente; el cumplimiento formal es parte del producto real.               |
| ¿Factura CFDI?                 | No. Los recibos son comprobantes internos; el producto real se integraría con un PAC.               |
| ¿Cómo evitan el fraude?        | Pase con folio y foto, validación del médico, pago o cuenta por cobrar, auditoría y arqueo de caja. |
| ¿Quién cobra y agenda?         | Solo recepción. El médico ve su agenda en lectura y administración no opera.                        |
| ¿Los cambios se comparten?     | Sí, entre pestañas del mismo navegador. Para dispositivos distintos se necesitaría un backend.      |
