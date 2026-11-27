document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  toggle?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      if (!window.confirm(form.dataset.confirm)) event.preventDefault();
    });
  });

  const file = document.querySelector('input[type="file"][name="pdf"]');
  file?.addEventListener('change', () => {
    const label = document.querySelector('.file-name');
    if (label) label.textContent = file.files?.[0]?.name || 'No file selected';
  });

  document.querySelectorAll('.flash').forEach((flash) => {
    window.setTimeout(() => flash.classList.add('flash-hide'), 5200);
  });
});
