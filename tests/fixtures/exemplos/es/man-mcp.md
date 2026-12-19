---
titulo: Qué es MCP, explicado desde cero
descricao: Texto de ejemplo de la serie man. Muestra el índice, el progreso de lectura y la navegación entre textos.
estagio: semente
plantado: 2026-12-05
regado: 2026-12-05
publicar: true
chave: man-mcp
pilar: agentes
comando: man
etiquetas: [agentes, mcp]
---

Este es un texto de ejemplo para probar el diseño de lectura: índice al costado, rama de progreso arriba y navegación entre textos del mismo pilar.

## El problema

Cada herramienta que usa un agente suele tener su propia integración. Eso no escala: cada nuevo par agente-herramienta se vuelve un proyecto.

## La idea

Un protocolo común entre quien ofrece herramientas y quien las usa. Como un enchufe: el formato se acuerda una vez y cualquier aparato encaja.

### Servidores

Exponen herramientas, recursos y prompts.

### Clientes

Descubren lo que ofrece el servidor y lo llaman cuando lo necesitan.

## Dónde está el riesgo

> Cada herramienta que un agente puede llamar es una decisión sobre lo que puede hacer.

Permisos, identidad y auditoría siguen siendo trabajo de arquitectura. El protocolo no decide eso por ti.

## Para ir más allá

- lee la especificación;
- dibuja quién llama a quién antes de escribir código;
- empieza con una herramienta de solo lectura.
