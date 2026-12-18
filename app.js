(() => {
  'use strict';
  const names = ['tours', 'sanatorium', 'offices'];
  const sections = names.map(name => document.getElementById(name));
  const links = Array.from(document.querySelectorAll('[data-route]'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function openRoute(route, focus, scroll) {
    const active = names.indexOf(route);
    sections.forEach((section, index) => {
      section.hidden = index !== active;
      section.classList.toggle('arrived', index === active);
    });
    links.forEach(link => {
      if (link.closest('nav') && link.dataset.route === route) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (active < 0) return;
    if (focus) sections[active].querySelector('h2').focus({ preventScroll: true });
    if (scroll) sections[active].scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
  }
  links.forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const route = link.dataset.route;
    if (location.hash !== '#' + route) history.pushState(null, '', '#' + route);
    openRoute(route, true, true);
  }));
  function followHash() { openRoute(location.hash.slice(1), false, Boolean(location.hash)); }
  if (location.hash) followHash();
  window.addEventListener('hashchange', followHash);
  function localDate() {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  }
  function displayDate(value) {
    return value.split('-').reverse().join('.');
  }
  function bindForm(formId, resultId, minimumNight) {
    const form = document.getElementById(formId);
    const result = document.getElementById(resultId);
    const p = result.querySelector('[data-trip]');
    const status = result.querySelector('[role=status]');
    const from = form.elements.from;
    const to = form.elements.to;
    const currentDate = localDate();
    from.min = to.min = currentDate;
    function validDates() {
      to.min = from.value || currentDate;
      const isBad = from.value && to.value && (minimumNight ? to.value <= from.value : to.value < from.value);
      to.setCustomValidity(isBad ? (minimumNight ? 'Дата выезда должна быть позже даты заезда.' : 'Конец периода не может быть раньше начала.') : '');
    }
    form.addEventListener('input', () => {
      validDates();
      result.hidden = true;
      status.textContent = '';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      validDates();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const range = displayDate(data.get('from')) + ' – ' + displayDate(data.get('to'));
      const label = minimumNight ? 'Даты проживания' : 'Даты вылета';
      const lines = minimumNight ? ['Регион: ' + (data.get('region').trim() || 'не выбран'), label + ': ' + range] :
        ['Город вылета: ' + data.get('origin').trim(), 'Куда: ' + (data.get('destination').trim() || 'любое направление'), label + ': ' + range];
      const preferences = data.getAll('preferences');
      if (preferences.length) lines.push('Важно: ' + preferences.join(', '));
      const wishes = data.get('wishes')?.trim();
      if (wishes) lines.push('Пожелания: ' + wishes);
      p.textContent = lines.join('\n');
      result.hidden = false;
      status.textContent = '';
    });
    result.querySelector('.copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(p.textContent);
        status.textContent = 'Скопировано';
      } catch {
        const selection = getSelection();
        const range = document.createRange();
        range.selectNodeContents(p);
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Текст выделен. Скопируйте его.';
      }
    });
  }
  bindForm('tour-form', 'tour-result', false);
  bindForm('sanatorium-form', 'sanatorium-result', true);
})();
