/**
 * Configuración de entorno: todas las variables se leen desde process.env
 * (archivo .env en local, variables del contenedor en Docker/Azure).
 */
export function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error('Falta la variable ' + key);
  return value;
}

export function puerto(): number {
  return Number(process.env.PORT || 3000);
}
