/** Fecha actual en Colombia (YYYY-MM-DD), sin depender de la zona horaria del servidor */
export function hoyColombiaISO(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
}
