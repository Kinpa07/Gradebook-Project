export function validateEmail(email) {
  return /.+@.+\..+/.test(email);
}

export function validateGrade(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 2 && n <= 6;
}
