// (555) 123-4567 as the visitor types, ten digits at most. Shared by the landing-page forms.
export const formatPhone = (raw: string): string => {
  const digits = raw.replace(/\D/g, '').slice(0, 10);
  let out = digits.length > 0 ? `(${digits.slice(0, 3)}` : '';

  if (digits.length >= 4) out += `) ${digits.slice(3, 6)}`;
  if (digits.length >= 7) out += `-${digits.slice(6, 10)}`;

  return out;
};
