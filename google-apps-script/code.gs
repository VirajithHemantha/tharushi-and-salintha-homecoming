/**
 * Salintha & Tharushi — RSVP + Wishes endpoint
 * Spreadsheet: https://docs.google.com/spreadsheets/d/1GfCP64vyacXy78-gHBqkurwDi_wQUd8y_FyjbJB1zmg/edit
 *
 * Two tabs are created automatically, each with a formatted header row:
 *   RSVP   – every reply from the website
 *   Wishes – every wish a guest writes (from the RSVP form, or sent on its own)
 * Run setup() once from the editor to create them now, or they appear on the first reply.
 */

const SPREADSHEET_ID = '1GfCP64vyacXy78-gHBqkurwDi_wQUd8y_FyjbJB1zmg';

const SHEETS = {
  rsvp: {
    name: 'RSVP',
    headers: ['Timestamp', 'Full Name', 'Attending', 'Number of Guests', 'Wish', 'Invited As', 'Invitation Link'],
    widths: [170, 220, 100, 140, 360, 220, 320],
  },
  wishes: {
    name: 'Wishes',
    headers: ['Timestamp', 'Full Name', 'Wish', 'Attending', 'Invited As', 'Invitation Link'],
    widths: [170, 220, 420, 100, 220, 320],
  },
};

const HEADER_BG = '#6A1E33'; // burgundy
const HEADER_FG = '#FFF3F5'; // blush

/**
 * Receives submissions from the website.
 * type=rsvp (default): adds a row to RSVP, and to Wishes if a wish was written.
 * type=wish: adds a row to Wishes only.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000); // avoid two guests writing the same row at once

    const data = (e && e.parameter) || {};
    const type = String(data.type || 'rsvp').toLowerCase();
    const now = new Date();
    const fullName = clean_(data.fullName);
    const wish = clean_(data.wish, 1000);
    const invitedAs = clean_(data.invitedAs);
    const pageUrl = clean_(data.pageUrl);

    if (!fullName) {
      return json_({ ok: false, error: 'Full name is required.' });
    }

    if (type === 'wish') {
      if (!wish) return json_({ ok: false, error: 'Wish is empty.' });
      addWish_(now, fullName, wish, '', invitedAs, pageUrl);
      return json_({ ok: true });
    }

    const attending = String(data.attendance).toLowerCase() === 'no' ? 'No' : 'Yes';
    const guests = attending === 'Yes' ? Math.max(1, parseInt(data.guests, 10) || 1) : 0;

    const sheet = getSheet_(SHEETS.rsvp);
    sheet.appendRow([now, fullName, attending, guests, wish, invitedAs, pageUrl]);

    const row = sheet.getLastRow();
    styleAttending_(sheet.getRange(row, 3), attending);
    sheet.getRange(row, 4).setHorizontalAlignment('center');
    sheet.getRange(row, 5).setWrap(true);

    if (wish) {
      addWish_(now, fullName, wish, attending, invitedAs, pageUrl);
    }

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

/** Visiting the Web App URL in a browser shows this — handy to confirm it is live. */
function doGet() {
  return json_({ ok: true, message: 'RSVP & Wishes endpoint is running.' });
}

/** Optional: run once from the Apps Script editor to create both tabs and headers now. */
function setup() {
  getSheet_(SHEETS.rsvp);
  getSheet_(SHEETS.wishes);
}

function addWish_(date, fullName, wish, attending, invitedAs, pageUrl) {
  const sheet = getSheet_(SHEETS.wishes);
  sheet.appendRow([date, fullName, wish, attending, invitedAs, pageUrl]);
  const row = sheet.getLastRow();
  sheet.getRange(row, 3).setWrap(true);
  if (attending) styleAttending_(sheet.getRange(row, 4), attending);
}

function styleAttending_(range, attending) {
  range
    .setBackground(attending === 'Yes' ? '#e6f4ea' : '#fce8e6')
    .setFontColor(attending === 'Yes' ? '#137333' : '#a50e0e')
    .setHorizontalAlignment('center');
}

/** Returns the tab described by def, creating it and its formatted header row if needed. */
function getSheet_(def) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(def.name);
  if (!sheet) {
    sheet = ss.insertSheet(def.name);
  }

  const n = def.headers.length;
  const current = sheet.getRange(1, 1, 1, n).getValues()[0];
  const hasHeaders = def.headers.every(function (h, i) {
    return current[i] === h;
  });

  if (!hasHeaders) {
    if (sheet.getLastRow() > 0 && String(current[0]) !== '') {
      sheet.insertRowBefore(1); // keep any existing data below the new header
    }
    sheet
      .getRange(1, 1, 1, n)
      .setValues([def.headers])
      .setFontWeight('bold')
      .setBackground(HEADER_BG)
      .setFontColor(HEADER_FG)
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle');
    sheet.setRowHeight(1, 32);
    sheet.setFrozenRows(1);
    def.widths.forEach(function (w, i) {
      sheet.setColumnWidth(i + 1, w);
    });
    sheet.getRange('A:A').setNumberFormat('dd MMM yyyy, hh:mm a');
  }

  return sheet;
}

function clean_(value, max) {
  let s = String(value == null ? '' : value).trim().slice(0, max || 500);
  // Stop text like "=HYPERLINK(...)" from being run as a formula in the sheet
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
