/**
 * Google Apps Script Web App URL for RSVPs and wishes (see google-apps-script/SETUP.md).
 * Paste the URL from Deploy > New deployment here. It must end in /exec.
 * Each RSVP goes to the "RSVP" tab; if the guest wrote a wish it is also added to the "Wishes" tab.
 */
export const RSVP_SCRIPT_URL: string =
  'https://script.google.com/macros/s/AKfycbxx0UMNK9Tp-q6OlAJ8L5Qq0RiXIsbqqCmLtToDVOoI6pgoODjQxmuMYk_Z1s27KVGGhQ/exec';

export const isRsvpConfigured = () => /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(RSVP_SCRIPT_URL);

export interface RsvpPayload {
  fullName: string;
  wish: string;
  attendance: 'yes' | 'no';
  guests: string;
  invitedAs: string;
}

/** Until the sheet is connected, replies go by WhatsApp to Salintha (077 928 9804). */
export const RSVP_WHATSAPP = '94779289804';

function openWhatsAppRsvp(data: RsvpPayload) {
  const name = data.fullName.trim();
  const wish = data.wish.trim() ? `\n\nOur wish for you: ${data.wish.trim()}` : '';
  const reply =
    data.attendance === 'yes'
      ? `I will joyfully attend Salintha & Tharushi's wedding on 18 January 2027. Number of guests: ${data.guests || '1'}.`
      : `Regretfully, I will not be able to attend Salintha & Tharushi's wedding on 18 January 2027. Wishing you both all the best!`;
  const text = `Hi! This is ${name}. ${reply}${wish}`;
  window.open(`https://wa.me/${RSVP_WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

/** Send one RSVP (and its wish) to the sheet, or by WhatsApp if no sheet is connected. */
export async function sendRsvp(data: RsvpPayload): Promise<void> {
  if (!isRsvpConfigured()) {
    openWhatsAppRsvp(data);
    return;
  }

  // URL-encoded body keeps this a "simple" request, so Apps Script reads it via e.parameter
  const body = new URLSearchParams({
    type: 'rsvp',
    fullName: data.fullName.trim(),
    wish: data.wish.trim(),
    attendance: data.attendance,
    guests: data.attendance === 'yes' ? data.guests : '0',
    invitedAs: data.invitedAs,
    pageUrl: window.location.href,
  });

  // Apps Script does not send CORS headers, so the response is opaque; a network failure still throws
  await fetch(RSVP_SCRIPT_URL, { method: 'POST', mode: 'no-cors', body });
}

/** Send a wish on its own (no RSVP) to the "Wishes" tab. Wishes are never shown on the site. */
export async function sendWish(fullName: string, wish: string, invitedAs = ''): Promise<void> {
  if (!isRsvpConfigured()) return;
  const body = new URLSearchParams({
    type: 'wish',
    fullName: fullName.trim(),
    wish: wish.trim(),
    invitedAs,
    pageUrl: window.location.href,
  });
  await fetch(RSVP_SCRIPT_URL, { method: 'POST', mode: 'no-cors', body });
}
