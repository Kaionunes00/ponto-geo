/** Remove a máscara: '11.222.333/0001-81' → '11222333000181'. */
export const somenteDigitos = (s) => String(s ?? '').replace(/\D/g, '');

/** Valida os dígitos verificadores do CNPJ (aceita com ou sem máscara). */
export function cnpjValido(valor) {
  const c = somenteDigitos(valor);
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false;
  const digito = (base) => {
    let soma = 0;
    let peso = base.length - 7;
    for (const n of base) {
      soma += Number(n) * peso--;
      if (peso < 2) peso = 9;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = digito(c.slice(0, 12));
  const d2 = digito(c.slice(0, 12) + d1);
  return c.endsWith(`${d1}${d2}`);
}
