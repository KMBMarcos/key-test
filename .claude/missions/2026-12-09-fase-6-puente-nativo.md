# Mission State — fase-6-puente-nativo

- **Fecha:** 2026-12-09
- **Objetivo:** Fase 6 — propuesta técnica para un puente nativo (captura/identificación por teclado físico): APIs por SO, protocolo local seguro, instalador/distribución, integración con la web. Entregable: documento de propuesta; sin código de producto.
- **Estado:** ACTIVE

## Unidades desplegadas

| Unidad | Modo | Objetivo asignado | Estado |
|---|---|---|---|
| SIGNAL-A | paralelo | APIs Windows (Raw Input, hooks, HID) | running |
| SIGNAL-B | paralelo | APIs Linux (evdev/libinput/udev/permisos) y macOS (IOHIDManager, CGEventTap, permisos TCC) | running |
| SIGNAL-C | paralelo | Protocolo local seguro web↔puente (WebSocket localhost, Local Network Access de Chrome, Native Messaging, WebTransport), distribución/firmado | running |
| ORACLE | secuencial | Propuesta técnica integrada | pending |

## Reportes recibidos

## Redeployments

## Bloqueantes conocidos

## Verificación
