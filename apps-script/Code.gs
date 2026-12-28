/**
 * L'Univers de la Rénovation — programme Google gratuit (Apps Script)
 * ------------------------------------------------------------------
 * Il fait 4 choses, depuis TON compte Google :
 *  1. Envoie tes devis par mail (PDF joint + boutons Signer / Refuser).
 *  2. Envoie tes rendez-vous par mail (avec fichier agenda .ics joint).
 *  3. Reçoit la signature ou le refus du client, range tout dans ton
 *     Google Drive, et t'envoie un mail d'alerte dans les deux cas.
 *  4. Répond à l'appli quand elle demande « signé ou pas ? ».
 *
 * SÉCURITÉ — lis bien :
 *  - Ta clé secrète doit être mise dans les "Propriétés du script"
 *    (voir le guide), PAS écrite ici. Si tu l'écris dans ce fichier et
 *    que le fichier est publié sur GitHub, tout le monde peut la lire :
 *    la protection devient très faible. La constante ci-dessous ne sert
 *    que de secours, laisse-la vide.
 *  - Chaque devis a un lien de signature unique et imprévisible.
 *    Le statut d'un devis n'est donné qu'à qui présente ce jeton.
 *  - Aucune donnée des autres devis n'est jamais renvoyée.
 */

// Laisse vide : mets ta clé dans Propriétés du script > SECRET_KEY (voir guide).
var SECRET_FALLBACK = '';

var SHEET_NAME = 'Devis LUnivers - signatures';
var FOLDER_NAME = 'Devis LUnivers de la Rénovation';
var HEADERS = ['token','number','clientName','clientEmail','total','object','status',
  'sentAt','signedAt','signerName','refusedAt','refuseReason','pdfFileId','signedFileId','summaryJson','pdfHash'];

function secret_() {
  var p = PropertiesService.getScriptProperties().getProperty('SECRET_KEY');
  return p || SECRET_FALLBACK;
}
function ownerEmail_() {
  var p = PropertiesService.getScriptProperties().getProperty('OWNER_EMAIL');
  return p || Session.getEffectiveUser().getEmail();
}
function json_(obj, callback) {
  var body = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + body + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}
function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create(SHEET_NAME);
    props.setProperty('SHEET_ID', ss.getId());
  }
  var sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
  return sh;
}
function folder_() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}
function findRow_(sh, token) {
  var values = sh.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(token)) return { row: i + 1, values: values[i] };
  }
  return null;
}
function col_(name) { return HEADERS.indexOf(name) + 1; }
function publicStatus_(values) {
  return {
    ok: true,
    status: values[col_('status') - 1] || 'sent',
    number: values[col_('number') - 1],
    signedAt: values[col_('signedAt') - 1] || '',
    signerName: values[col_('signerName') - 1] || '',
    refusedAt: values[col_('refusedAt') - 1] || '',
    refuseReason: values[col_('refuseReason') - 1] || ''
  };
}
function eur_(n) {
  return (Math.round((+n || 0) * 100) / 100).toFixed(2).replace('.', ',') + ' €';
}
function escHtml_(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

/* ---------- Réponses aux demandes de l'appli et de la page signature ---------- */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = p.callback && /^[A-Za-z_$][\w$]*$/.test(p.callback) ? p.callback : '';
  try {
    if (p.action === 'ping') return json_({ ok: true, service: 'devis-lunivers' }, cb);
    if (p.action === 'status' || p.action === 'info') {
      if (!p.token || String(p.token).length < 24) return json_({ ok: false, error: 'jeton manquant' }, cb);
      var found = findRow_(sheet_(), p.token);
      if (!found) return json_({ ok: false, error: 'devis introuvable' }, cb);
      var out = publicStatus_(found.values);
      if (p.action === 'info') {
        out.clientName = found.values[col_('clientName') - 1];
        out.total = found.values[col_('total') - 1];
        out.object = found.values[col_('object') - 1];
        try { out.summary = JSON.parse(found.values[col_('summaryJson') - 1] || '{}'); } catch (err) { out.summary = {}; }
      }
      return json_(out, cb);
    }
    return json_({ ok: false, error: 'action inconnue' }, cb);
  } catch (err) {
    return json_({ ok: false, error: String(err) }, cb);
  }
}

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (data.action === 'send') return json_(sendQuote_(data));
    if (data.action === 'rdv') return json_(sendRdv_(data));
    if (data.action === 'sign') return json_(signQuote_(data));
    if (data.action === 'refuse') return json_(refuseQuote_(data));
    if (data.action === 'deleteQuote') return json_(deleteQuote_(data));
    return json_({ ok: false, error: 'action inconnue' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}
function checkKey_(data) {
  var s = secret_();
  if (!s) throw new Error('clé secrète non définie dans le programme Google (voir guide)');
  if (!data.key || String(data.key) !== String(s)) throw new Error('clé secrète refusée');
}

/* ---------- Envoi du devis ---------- */
function sendQuote_(data) {
  checkKey_(data);
  if (!data.token || String(data.token).length < 24) throw new Error('jeton de signature manquant');
  if (!data.clientEmail) throw new Error('e-mail du client manquant');
  var pdfBytes = Utilities.base64Decode(data.pdfBase64 || '');
  var pdfBlob = Utilities.newBlob(pdfBytes, 'application/pdf', data.pdfName || ('Devis-' + data.number + '.pdf'));
  var hash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, pdfBytes)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
  var folder = folder_();
  var pdfFile = folder.createFile(pdfBlob);
  var sh = sheet_();
  var row = [data.token, data.number || '', data.clientName || '', data.clientEmail,
    +data.total || 0, data.object || '', 'sent', new Date().toISOString(), '', '', '', '',
    pdfFile.getId(), '', JSON.stringify(data.summary || {}), hash];
  var existing = findRow_(sh, data.token);
  if (existing) sh.getRange(existing.row, 1, 1, HEADERS.length).setValues([row]);
  else sh.appendRow(row);
  MailApp.sendEmail({
    to: data.clientEmail,
    subject: data.subject || ('Votre devis ' + data.number),
    body: data.textBody || '',
    htmlBody: data.htmlBody || '',
    name: data.company || "L'Univers de la Rénovation",
    replyTo: data.ownerEmail || ownerEmail_(),
    attachments: [pdfBlob]
  });
  return { ok: true, status: 'sent' };
}

/* ---------- Envoi du rendez-vous ---------- */
function sendRdv_(data) {
  checkKey_(data);
  if (!data.clientEmail) throw new Error('e-mail du client manquant');
  var attachments = [];
  if (data.icsText) {
    attachments.push(Utilities.newBlob(data.icsText, 'text/calendar', data.icsName || 'rendez-vous.ics'));
  }
  MailApp.sendEmail({
    to: data.clientEmail,
    subject: data.subject || 'Votre rendez-vous',
    body: data.textBody || '',
    htmlBody: data.htmlBody || '',
    name: data.company || "L'Univers de la Rénovation",
    attachments: attachments
  });
  return { ok: true };
}

/* ---------- Signature du client ---------- */
function signQuote_(data) {
  if (!data.token || String(data.token).length < 24) throw new Error('jeton manquant');
  var sh = sheet_();
  var found = findRow_(sh, data.token);
  if (!found) throw new Error('devis introuvable');
  var v = found.values;
  if (v[col_('status') - 1] === 'signed') return publicStatus_(v);
  if (v[col_('status') - 1] === 'refused') throw new Error('devis déjà refusé');
  var signedAt = data.signedAt || new Date().toISOString();
  var signerName = String(data.signerName || '').slice(0, 120);
  /* Image de signature */
  var sigBlob = null;
  if (data.signaturePng && data.signaturePng.indexOf('base64,') > -1) {
    sigBlob = Utilities.newBlob(
      Utilities.base64Decode(data.signaturePng.split('base64,')[1]),
      'image/png', 'signature-' + v[col_('number') - 1] + '.png');
  }
  /* Attestation de signature en PDF, rangée avec le devis d'origine */
  var folder = folder_();
  var sigFile = sigBlob ? folder.createFile(sigBlob) : null;
  var html = '<html><body style="font-family:Arial,sans-serif;color:#14243E">' +
    '<h1 style="color:#1B3A6B">Devis signé — Bon pour accord</h1>' +
    '<p><b>Entreprise :</b> L\'Univers de la Rénovation — Dawson Perrin, entrepreneur individuel<br>' +
    '7 rue Jean Bertin, 39800 Poligny — SIRET 851 395 137 00025</p>' +
    '<p><b>Devis :</b> ' + escHtml_(v[col_('number') - 1]) + '<br>' +
    '<b>Client :</b> ' + escHtml_(v[col_('clientName') - 1]) + '<br>' +
    (v[col_('object') - 1] ? '<b>Objet :</b> ' + escHtml_(v[col_('object') - 1]) + '<br>' : '') +
    '<b>Montant :</b> ' + eur_(v[col_('total') - 1]) + '</p>' +
    '<p><b>Signé par :</b> ' + escHtml_(signerName) + '<br>' +
    '<b>Date et heure :</b> ' + escHtml_(new Date(signedAt).toLocaleString('fr-FR')) + '<br>' +
    '<b>Mention :</b> Bon pour accord</p>' +
    (sigFile ? '<p><img src="https://drive.google.com/uc?id=' + sigFile.getId() + '" style="max-width:420px"></p>' : '') +
    '<p style="color:#5B6B82;font-size:12px">Empreinte du PDF du devis (SHA-256) : ' + escHtml_(v[col_('pdfHash') - 1]) + '<br>' +
    'Le PDF du devis d\'origine est conservé dans le même dossier Drive.</p>' +
    '</body></html>';
  var signedPdf = folder.createFile(
    Utilities.newBlob(html, 'text/html', 'attestation.html').getAs('application/pdf')
      .setName('Devis-' + v[col_('number') - 1] + '-signe.pdf'));
  sh.getRange(found.row, col_('status')).setValue('signed');
  sh.getRange(found.row, col_('signedAt')).setValue(signedAt);
  sh.getRange(found.row, col_('signerName')).setValue(signerName);
  sh.getRange(found.row, col_('signedFileId')).setValue(signedPdf.getId());
  /* Alerte à l'artisan + copie au client */
  var subject = '✅ Devis ' + v[col_('number') - 1] + ' signé par ' + signerName;
  var body = 'Bonne nouvelle !\n\nLe devis ' + v[col_('number') - 1] + ' (' + eur_(v[col_('total') - 1]) +
    ') vient d\'être signé par ' + signerName + ' le ' + new Date(signedAt).toLocaleString('fr-FR') +
    '.\n\nL\'attestation signée et le devis sont rangés dans ton Google Drive, dossier « ' + FOLDER_NAME + ' ».' +
    '\nDans ton appli, le devis passe en Accepté : tu peux le transformer en facture.';
  MailApp.sendEmail({ to: ownerEmail_(), subject: subject, body: body,
    attachments: [signedPdf.getBlob()] });
  var clientEmail = v[col_('clientEmail') - 1];
  if (clientEmail) {
    MailApp.sendEmail({ to: clientEmail,
      subject: 'Votre devis ' + v[col_('number') - 1] + ' est signé — L\'Univers de la Rénovation',
      body: 'Bonjour ' + signerName + ',\n\nMerci ! Votre signature du devis ' + v[col_('number') - 1] +
        ' a bien été enregistrée le ' + new Date(signedAt).toLocaleString('fr-FR') +
        '.\nVous trouverez l\'attestation de signature en pièce jointe.\n\nCordialement,\nDawson Perrin\nL\'Univers de la Rénovation',
      name: "L'Univers de la Rénovation",
      attachments: [signedPdf.getBlob()] });
  }
  return { ok: true, status: 'signed', signedAt: signedAt, signerName: signerName };
}

/* ---------- Refus du client ---------- */
function refuseQuote_(data) {
  if (!data.token || String(data.token).length < 24) throw new Error('jeton manquant');
  var sh = sheet_();
  var found = findRow_(sh, data.token);
  if (!found) throw new Error('devis introuvable');
  var v = found.values;
  if (v[col_('status') - 1] === 'signed') throw new Error('devis déjà signé');
  if (v[col_('status') - 1] === 'refused') return publicStatus_(v);
  var refusedAt = data.refusedAt || new Date().toISOString();
  var reason = String(data.reason || '').slice(0, 500);
  sh.getRange(found.row, col_('status')).setValue('refused');
  sh.getRange(found.row, col_('refusedAt')).setValue(refusedAt);
  sh.getRange(found.row, col_('refuseReason')).setValue(reason);
  if (data.signerName) sh.getRange(found.row, col_('signerName')).setValue(String(data.signerName).slice(0, 120));
  MailApp.sendEmail({
    to: ownerEmail_(),
    subject: '❌ Devis ' + v[col_('number') - 1] + ' refusé par ' + (v[col_('clientName') - 1] || 'le client'),
    body: 'Le devis ' + v[col_('number') - 1] + ' (' + eur_(v[col_('total') - 1]) + ') a été refusé le ' +
      new Date(refusedAt).toLocaleString('fr-FR') + '.\n' +
      (reason ? 'Motif donné par le client : ' + reason + '\n' : 'Aucun motif donné.\n') +
      '\nDans ton appli, le devis passe en Refusé.'
  });
  return { ok: true, status: 'refused', refusedAt: refusedAt, refuseReason: reason };
}

/* ---------- Suppression complète d'un devis ---------- */
function trashFile_(fileId) {
  if (!fileId) return false;
  try {
    DriveApp.getFileById(String(fileId)).setTrashed(true);
    return true;
  } catch (err) {
    return false; /* fichier déjà absent : on continue proprement */
  }
}
function deleteQuote_(data) {
  checkKey_(data);
  if (!data.token || String(data.token).length < 24) throw new Error('jeton manquant');
  var sh = sheet_();
  var found = findRow_(sh, data.token);
  if (!found) return { ok: true, deleted: false, notFound: true };
  var v = found.values;
  var pdfTrashed = trashFile_(v[col_('pdfFileId') - 1]);
  var signedTrashed = trashFile_(v[col_('signedFileId') - 1]);
  sh.deleteRow(found.row);
  return { ok: true, deleted: true, pdfTrashed: pdfTrashed, signedTrashed: signedTrashed };
}

/* ---------- Autorisation (à exécuter une fois dans l'éditeur) ---------- */
function autoriser() {
  MailApp.getRemainingDailyQuota();
  DriveApp.getRootFolder();
  SpreadsheetApp.getActiveSpreadsheet();
  folder_();
  sheet_();
  return 'Autorisations OK';
}
