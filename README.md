# Minim 2 - Web App

Ejercicio: implementar tests end-to-end y tests de contrato, e integrar su ejecución en las pipelines de CI/CD.

## Qué ya estaba hecho

- Los tests unitarios con Vitest.
- El CI, que ejecuta el linter, los tests y el build.

## Qué he implementado

- **Tests end-to-end con Playwright** (`e2e/`): abren la web en un navegador y usan el backend real. Prueban el registro, entrar, la contraseña incorrecta, crear una rutina, ver un entrenamiento y el acceso sin sesión. Se ejecutan con `npm run test:e2e`.
- **CI/CD**: un job nuevo descarga el backend y ejecuta estos tests. Si falla, la imagen de Docker no se publica.

Los tests de contrato están en el [backend](https://github.com/SpotterP/backend-spotter/tree/minim2_moha).

## Prompts IA

- [IA_LOG.md](IA_LOG.md)
