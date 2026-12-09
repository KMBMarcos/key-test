# Mission State — fase-6-puente-nativo

- **Fecha:** 2026-12-09
- **Objetivo:** Fase 6 — propuesta técnica para un puente nativo (captura/identificación por teclado físico): APIs por SO, protocolo local seguro, instalador/distribución, integración con la web. Entregable: documento de propuesta; sin código de producto.
- **Estado:** COMPLETE

## Unidades desplegadas

| Unidad | Modo | Objetivo asignado | Estado |
|---|---|---|---|
| SIGNAL-A | paralelo | APIs Windows (Raw Input, hooks, HID) | done |
| SIGNAL-B | paralelo | APIs Linux (evdev/libinput/udev/permisos) y macOS (IOHIDManager, CGEventTap, permisos TCC) | done |
| SIGNAL-C | paralelo | Protocolo local seguro web↔puente (WebSocket localhost, Local Network Access de Chrome, Native Messaging, WebTransport), distribución/firmado | done |
| ORACLE | secuencial | Propuesta técnica integrada | done |

## Reportes recibidos
SIGNAL-A/B/C: informes condensados en `2026-12-09-fase-6-signal-{a-windows,b-linux-macos,c-protocol}.md`. ORACLE: propuesta completa guardada en `docs/propuesta-puente-nativo.md` (el archivo de salida del agente estaba vac�o; COMMANDER transcribi� el informe recibido por mensaje, m�s una secci�n de notas de COMMANDER).

## Redeployments

## Bloqueantes conocidos

## Verificación
