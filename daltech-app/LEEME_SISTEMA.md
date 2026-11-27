# D.A.L. Tech — Plataforma Web SaaS Multi-Tenant

Sistema informático desarrollado según la especificación de ingeniería y arquitectura de los informes de proyecto de título para la gestión de mantenimiento de infraestructura física (*Facility Management*), con escenario piloto en el **Hospital Dr. Franco Ravera Zunino**.

---

## 🚀 Cómo Iniciar la Aplicación

### Opción 1: Acceso Directo (Recomendado)
Haz doble clic sobre el archivo ejecutable:
```
INICIAR_SISTEMA_DALTECH.bat
```
Este script levantará automáticamente el servidor local y abrirá la plataforma en tu navegador predeterminado.

---

### Opción 2: Desde la Terminal
1. Abre una terminal dentro de esta carpeta (`daltech-app`).
2. Ejecuta el comando:
   ```bash
   npm run dev
   ```
3. Ingresa a la URL indicada en consola:
   - **En tu computador:** [http://localhost:5173/](http://localhost:5173/) o [http://localhost:5174/](http://localhost:5174/)
   - **En tu celular (misma red Wi-Fi):** `http://<tu-ip-local>:5173/`

---

## 🛠️ Módulos del Sistema Implementados

| Módulo | Historia de Usuario | Descripción Técnica |
|---|---|---|
| **Portal del Solicitante** | **HU 1** | Formulario simplificado con código correlativo (`TK-2026-XXXX`), criticidad con regla de SLA estricta (2h, 8h, 24h, 72h) y adjunto fotográfico. |
| **Consola Móvil de Terreno** | **HU 2** | Hoja de ruta para técnicos con persistencia offline en `LocalStorage`, botón de inicio de faena y **Pausa Técnica Justificada** para congelar el temporizador del SLA. |
| **Consola Maestra de Jefatura** | **HU 3** | Tablero Kanban determinista de 7 estados, vista de alta densidad y **algoritmo anti-fatiga** que alerta en color rojo ante sobrecarga de cuadrillas (&ge; 4 tickets activos). |
| **Bodega & Conector ERP** | **HU 4** | Rebaja automática de stock de insumos y generación de reportes estructurados en **CSV y JSON** compatibles con SAP S/4HANA y Softland. |
| **Recepción Conforme** | **HU 5** | Cierre formal con calificación del usuario (**CSAT 1 a 10**) y **firma digital en pantalla** sobre lienzo HTML5 Canvas para garantizar inmutabilidad. |
| **Auditoría & SLAs en Vivo** | Transversal | Cronómetros con cuenta regresiva en tiempo real, cálculo de horas de vencimiento y registro forense de la tabla `HISTORIAL_ESTADO` (3FN). |
| **Multi-Tenancy** | Transversal | Segregación lógica estricta por empresa mediante la columna discriminadora `id_tenant` (Hospital Dr. Franco Ravera Zunino, Clínica FUSAT y Ripley Rancagua). |

---

## 📦 Stack Tecnológico
- **Frontend:** React 18, TypeScript, Tailwind CSS, Lucide React Icons.
- **Persistencia:** LocalStorage (resiliencia offline y sincronización).
- **Modelo de Datos:** Tercera Forma Normal (3FN) con tablas `TENANT`, `USUARIO`, `SERVICIO`, `ACTIVO`, `TICKET`, `HISTORIAL_ESTADO`, `REPUESTO_ERP` y `TICKET_REPUESTO`.

