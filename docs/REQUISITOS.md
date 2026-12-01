# Requisitos de Bloomé Skin

Bloomé Skin es una tienda académica de skincare asiático e internacional para Android e iOS. La exportación web sirve para validar el prototipo. Los pedidos son simulados y la aplicación carece de una pasarela de pago.

| Área | Alcance | Fase 1 |
| --- | --- | --- |
| Introducción | Tres pantallas de bienvenida | Recorrido provisional de tres pasos |
| Autenticación | Registro público para clientes, vendedores preaprovisionados, ingreso y recuperación | Cuentas de demostración, registro de cliente y acuse simulado de recuperación |
| Catálogo | 12 productos iniciales, detalle, búsqueda, filtros y favoritos | 12 productos ficticios consultables y publicados por defecto |
| Cuestionario | Determinar el tipo de piel y orientar el catálogo | Selección provisional de tipo de piel |
| Compras | Carrito y pedidos simulados | Creación de un pedido de demostración e historial |
| Vendedor | Administrar el catálogo y responder consultas de clientes | Activación y desactivación por producto, bandeja de chat |
| Chat | Conversaciones por producto, texto, imágenes, emojis, presencia, escritura, lectura y reintentos al volver Internet | Conversaciones por producto, texto con Unicode, suscripción en memoria y contrato para referencias de imagen |
| Migración | Supabase Realtime al inicio. Appwrite como destino para conversaciones, mensajes y Realtime | Contratos independientes del proveedor y pruebas sobre el simulador |

Fase 2 completa las interfaces y los flujos de tienda con datos simulados. Fase 3 integra autenticación, datos, permisos y almacenamiento en Supabase. Fase 4 completa chat, persistencia offline y migración a Appwrite.
