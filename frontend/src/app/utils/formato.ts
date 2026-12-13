const moneda = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function dinero(valor: number): string {
  return moneda.format(valor);
}

export function cantidad(valor: number): string {
  return String(Number(valor.toFixed(3)));
}

export function fecha(valor: string): string {
  const [anio, mes, dia] = valor.slice(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
}

export function hora(valor: string): string {
  return valor.slice(11, 16);
}
