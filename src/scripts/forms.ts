import { goal } from './metrica.ts';
import { trackEvent } from './track.ts';
import type { LeadPayload, LeadSource } from '../lib/lead';

const LEAD_SUBMITTED_KEY = 'tc-lead-submitted';
const MODAL_SHOWN_KEY = 'tc-modal-shown';

export function markLeadSubmitted() {
  try {
    localStorage.setItem(LEAD_SUBMITTED_KEY, '1');
    sessionStorage.setItem(MODAL_SHOWN_KEY, '1');
  } catch {
    // storage may be blocked
  }
}

export function hasSubmittedLead() {
  try {
    return localStorage.getItem(LEAD_SUBMITTED_KEY) === '1';
  } catch {
    return false;
  }
}

function readValue(form: HTMLFormElement, name: string) {
  const value = form.elements.namedItem(name);
  if (value instanceof HTMLInputElement || value instanceof HTMLTextAreaElement || value instanceof HTMLSelectElement) {
    return value.value.trim();
  }
  return '';
}

export function bindContactFields(form: HTMLFormElement, signal?: AbortSignal) {
  bindFormStart(form, signal);
  const phone = form.querySelector<HTMLInputElement>('input[name="phone"]');
  const hint = form.querySelector<HTMLElement>('[data-phone-hint]');
  if (!phone) return;

  const normalize = () => {
    const digits = phone.value.replace(/\D/g, '');
    const local = digits.replace(/^998(?=\d{9}$)/, '');
    if (phone.value !== local) phone.value = local;
    phone.removeAttribute('aria-invalid');
    if (hint) hint.hidden = true;
  };
  phone.addEventListener('input', normalize, { signal });
}

function formSource(form: HTMLFormElement): LeadSource {
  if (form.id === 'audit-form') return 'audit';
  return form.id === 'contact-modal-form' ? 'modal' : 'contact';
}

function bindFormStart(form: HTMLFormElement, signal?: AbortSignal) {
  const source = formSource(form);
  let started = false;
  form.addEventListener('input', () => {
    if (!started) goal('form_start', { source });
    started = true;
  }, { signal });
  form.addEventListener('reset', () => { started = false; }, { signal });
}

export function validateLeadForm(form: HTMLFormElement) {
  const invalid = form.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    'input:invalid, select:invalid, textarea:invalid'
  );
  if (!invalid) return true;
  goal('form_invalid', { field: invalid.name, source: formSource(form) });

  // Use the translated phone hint instead of a browser tooltip covering it.
  const hint = form.querySelector<HTMLElement>('[data-phone-hint]');
  if (invalid.name === 'phone' && hint) {
    invalid.setAttribute('aria-invalid', 'true');
    hint.hidden = false;
    invalid.focus();
    hint.scrollIntoView({ block: 'nearest' });
    return false;
  }
  return invalid.reportValidity();
}

export function readLeadForm(form: HTMLFormElement, source: LeadSource): LeadPayload {
  const lead: LeadPayload = {
    source,
    name: readValue(form, 'name'),
    email: readValue(form, 'email'),
    phone: readValue(form, 'phone'),
    message: readValue(form, 'message'),
    sector: readValue(form, 'sector'),
    interest: readValue(form, 'interest'),
    website: readValue(form, 'website'),
    hp: readValue(form, 'hp'),
  };

  if ((source === 'modal' || source === 'contact') && lead.phone) {
    lead.phone = `+998 ${lead.phone}`;
  }

  return lead;
}

export async function submitLead(payload: LeadPayload) {
  const source = payload.source;
  goal('form_submit', { source });
  let response: Response;
  try {
    response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    goal('form_error', { source, reason: 'network' });
    throw error;
  }
  if (!response.ok) {
    goal('form_error', { source, reason: String(response.status) });
    throw new Error('Send failed');
  }

  const result = await response.json();
  if (result.received === true) trackEvent('Lead submitted', 'lead_received', { source });
}

export function bindLeadForm(
  formId: string,
  source: LeadSource,
  successId: string,
  errorId: string
) {
  const form = document.getElementById(formId) as HTMLFormElement | null;
  const successEl = document.getElementById(successId);
  const errorEl = document.getElementById(errorId);
  if (!form || form.dataset.bound === '1') return;

  form.dataset.bound = '1';
  let timer: number | undefined;

  if (source === 'contact') bindContactFields(form);
  else bindFormStart(form);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validateLeadForm(form)) return;

    const submitBtn = form.querySelector('[type="submit"]') as HTMLButtonElement | null;
    if (submitBtn) submitBtn.disabled = true;
    successEl?.classList.add('opacity-0');
    errorEl?.classList.add('opacity-0');

    try {
      await submitLead(readLeadForm(form, source));
      markLeadSubmitted();
      successEl?.classList.remove('opacity-0');
      successEl?.scrollIntoView({ block: 'nearest' });
      form.reset();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => successEl?.classList.add('opacity-0'), 5000);
    } catch {
      errorEl?.classList.remove('opacity-0');
      errorEl?.scrollIntoView({ block: 'nearest' });
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
