/**
 * RSVP form: shows the guest count and allergies only when the guest is
 * coming, and sends the reply by email through EmailJS's REST API (no SDK,
 * one fetch call). See the README for the template variables.
 */

import { rsvp as settings } from '../config.js';

const ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';

const isConfigured = () => Boolean(settings.serviceId && settings.templateId && settings.publicKey);

async function send(params) {
  if (!isConfigured()) {
    if (import.meta.env.DEV) {
      // Lets the form be tried locally before EmailJS is set up.
      console.info('[rsvp] EmailJS not configured; simulated send:', params);
      await new Promise((r) => setTimeout(r, 700));
      return;
    }
    throw new Error('EmailJS is not configured (src/config.js)');
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: settings.serviceId,
      template_id: settings.templateId,
      user_id: settings.publicKey,
      template_params: params,
    }),
  });
  if (!res.ok) throw new Error(`EmailJS ${res.status}: ${await res.text()}`);
}

/**
 * @param {{ form: HTMLFormElement, lang: string, t: (key: string) => string }} opts
 */
export function initRsvp({ form, lang, t }) {
  if (!form) return;

  const coming = form.querySelector('#rsvp-coming');
  const guests = form.querySelector('#rsvp-guests');
  const status = form.querySelector('#rsvp-status');
  const submit = form.querySelector('.rsvp__submit');
  const submitLabel = form.querySelector('.rsvp__submit-label');
  const done = document.getElementById('rsvp-done');
  const thanks = document.getElementById('rsvp-thanks');
  const again = document.getElementById('rsvp-again');

  for (let n = 1; n <= settings.maxGuests; n++) {
    guests.add(new Option(String(n), String(n)));
  }

  const attending = () => form.elements.attending.value; // 'yes' | 'no' | ''

  // Clear a field's error, and the summary message once nothing is left to fix.
  function clearErrors(e) {
    e.target.closest('.field')?.classList.remove('is-invalid');
    if (!form.querySelector('.is-invalid') && status.textContent === t('rsvp.required')) {
      status.textContent = '';
    }
  }

  form.addEventListener('change', (e) => {
    if (e.target.name === 'attending') coming.hidden = attending() !== 'yes';
    clearErrors(e);
  });
  form.addEventListener('input', (e) => {
    if (e.target.value.trim()) clearErrors(e);
  });

  function validate() {
    const name = form.elements.name;
    const nameOk = name.value.trim().length > 0;
    const attendingOk = attending() !== '';
    name.closest('.field').classList.toggle('is-invalid', !nameOk);
    form.querySelector('fieldset').classList.toggle('is-invalid', !attendingOk);
    if (!nameOk) name.focus();
    else if (!attendingOk) form.elements.attending[0].focus();
    return nameOk && attendingOk;
  }

  function setSending(on) {
    submit.disabled = on;
    form.classList.toggle('is-sending', on);
    submitLabel.textContent = t(on ? 'rsvp.sending' : 'rsvp.submit');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = '';
    if (form.elements.website.value) return; // bot
    if (!validate()) {
      status.textContent = t('rsvp.required');
      return;
    }

    const yes = attending() === 'yes';
    const params = {
      name: form.elements.name.value.trim(),
      attending: yes ? 'yes' : 'no',
      guests: yes ? Number(guests.value) : 0,
      allergies: (yes && form.elements.allergies.value.trim()) || '-',
      language: lang,
    };

    setSending(true);
    try {
      await send(params);
      thanks.textContent = t(yes ? 'rsvp.thanksYes' : 'rsvp.thanksNo');
      form.hidden = true;
      done.hidden = false;
      done.focus({ preventScroll: true });
      // The form collapses, so bring the thank-you message into view.
      done.scrollIntoView({ block: 'center' });
    } catch (err) {
      console.error('[rsvp]', err);
      status.textContent = t('rsvp.error');
    } finally {
      setSending(false);
    }
  });

  // Lets one device send replies for several households.
  again.addEventListener('click', () => {
    form.reset();
    coming.hidden = true;
    status.textContent = '';
    done.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
}
