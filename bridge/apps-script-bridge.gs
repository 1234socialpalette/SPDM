// Social Palette OS bridge: copies agent work from Google Sheets into the app (Supabase).
// Runs every 10 minutes. Set up by Claude, 21 Dec 2026.
const SUPA = 'https://xrnvawkiowtvfxtqpkkr.supabase.co/rest/v1/rpc/ingest';
const KEY = 'sb_publishable_8PGfiL1pSHKlbw4bhrbIIw_CjtPy_Zu';
const TOKEN = 'REPLACE_WITH_SECRET_TOKEN';
const LOG_ID = '1rAGzpq9gjoBvD4k0jdooKdR9pfEPl5cvRBW7Tk9Vq7M';     // Social Palette - Agent Log
const TRACKER_ID = '1b3jZh5shVPfign14GWVWGecFPaJgehyv6gMEZNQT81w'; // Sales & Marketing Tracker
const LEADS_FROM = '2026-12-21'; // only agent leads from this date on (older ones are already in the app)

function call_(kind, data) {
  const r = UrlFetchApp.fetch(SUPA, {
    method: 'post', contentType: 'application/json', headers: { apikey: KEY },
    payload: JSON.stringify({ p_token: TOKEN, p_kind: kind, p_data: data }), muteHttpExceptions: true,
  });
  if (r.getResponseCode() !== 200) throw new Error(kind + ' sync failed: ' + r.getContentText());
  return JSON.parse(r.getContentText());
}

function iso_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Kolkata', 'yyyy-MM-dd');
  const m = String(v || '').trim().match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})/);
  if (!m) return '';
  const mon = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(m[2].toLowerCase()) + 1;
  if (!mon) return '';
  return m[3] + '-' + ('0' + mon).slice(-2) + '-' + ('0' + m[1]).slice(-2);
}

function time_(v) {
  if (v instanceof Date) return v.toISOString();
  const d = new Date(v);
  return isNaN(d.getTime()) ? '' : d.toISOString();
}

function syncRuns() {
  const sh = SpreadsheetApp.openById(LOG_ID).getSheets()[0];
  const v = sh.getDataRange().getValues();
  const out = [], rows = [];
  for (let i = 1; i < v.length; i++) {
    if (!v[i][1] || v[i][5]) continue;
    out.push({
      started_at: time_(v[i][0]),
      agent_id: String(v[i][1]).trim(),
      status: String(v[i][2] || 'success').trim().toLowerCase(),
      items_done: String(parseInt(v[i][3], 10) || 0),
      summary: String(v[i][4] || ''),
    });
    rows.push(i + 1);
  }
  if (!out.length) return 0;
  call_('run', out);
  const stamp = 'yes ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MMM HH:mm');
  rows.forEach(function (r) { sh.getRange(r, 6).setValue(stamp); });
  return out.length;
}

function syncLeads() {
  const v = SpreadsheetApp.openById(TRACKER_ID).getSheetByName('Leads').getRange('A2:R2001').getValues();
  const props = PropertiesService.getScriptProperties();
  const out = [], hashes = {};
  v.forEach(function (r) {
    if (!r[0] || String(r[8]).trim() !== 'Cold Email (AI Agent)') return;
    const date = iso_(r[1]);
    if (!date || date < LEADS_FROM) return;
    const lead = {
      code: String(r[0]).trim(), lead_date: date, name: String(r[2] || ''), business: String(r[3] || ''),
      phone: String(r[4] || ''), city: String(r[5] || ''), industry: String(r[6] || ''), service: String(r[7] || ''),
      source: 'Cold Email (AI Agent)', stage: String(r[9] || ''), next_follow_up: iso_(r[15]),
      notes: String(r[16] || '').split(' | ').pop(),
    };
    const h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(lead)));
    if (props.getProperty('lead_' + lead.code) === h) return; // unchanged since last sync
    out.push(lead);
    hashes['lead_' + lead.code] = h;
  });
  if (!out.length) return 0;
  call_('lead', out);
  props.setProperties(hashes);
  return out.length;
}

function syncAll() {
  const runs = syncRuns();
  const leads = syncLeads();
  console.log('synced runs: ' + runs + ', leads: ' + leads);
}

// Run once: creates the 10-minute trigger and does a first sync.
function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('syncAll').timeBased().everyMinutes(10).create();
  syncAll();
}
