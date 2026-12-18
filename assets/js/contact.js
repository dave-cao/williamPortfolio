// Friendly messages next to each field. Without JavaScript the browser's own checks apply.
const form = document.querySelector('form');
form.noValidate = true;
const check = (field) => {
  const v = field.validity;
  const message = v.valueMissing ? field.dataset.missing : v.typeMismatch ? 'Please check this email address. It should look like name@example.com.' : '';
  document.getElementById(`${field.id}-error`).textContent = message;
  if (message) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
  return !message;
};
const fields = [...form.querySelectorAll('[required]')];
form.addEventListener('submit', (e) => {
  const bad = fields.filter((f) => !check(f));
  if (bad.length) { e.preventDefault(); bad[0].focus(); }
});
for (const f of fields) f.addEventListener('input', () => { if (f.hasAttribute('aria-invalid')) check(f); });
