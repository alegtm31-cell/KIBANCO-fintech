/**
 * Kibanco — Sincronización Automática de Correos (Cashea + Bancos VE)
 * Corre 100% en tu propio Google Apps Script (https://script.google.com) a coste $0.00.
 *
 * Pasos:
 * 1. Abre https://script.google.com -> Nuevo proyecto -> pega este código.
 * 2. Reemplaza FIREBASE_PROJECT_ID, FIREBASE_API_KEY y KIBANCO_USER_UID (cópialos desde Kibanco).
 * 3. Ejecuta syncKibancoEmails() una vez para dar permiso de solo lectura a tu Gmail.
 * 4. En el menú izquierdo -> Activadores (reloj) -> Añadir activador:
 *    Función: syncKibancoEmails | Evento: Según tiempo | Cada 5 o 10 minutos.
 */

var FIREBASE_PROJECT_ID = 'kibanco';
var KIBANCO_USER_UID = 'PEGA_AQUI_TU_USER_UID';
var PROCESSED_LABEL_NAME = 'Kibanco-Procesado';

function syncKibancoEmails() {
  if (!KIBANCO_USER_UID || KIBANCO_USER_UID === 'PEGA_AQUI_TU_USER_UID') {
    throw new Error('Configura primero KIBANCO_USER_UID desde Kibanco -> Integraciones.');
  }

  var label =
    GmailApp.getUserLabelByName(PROCESSED_LABEL_NAME) ||
    GmailApp.createLabel(PROCESSED_LABEL_NAME);

  // Busca correos recientes de Cashea y bancos venezolanos no procesados aún
  var query =
    '(from:cashea OR from:bnc OR from:banvenez OR from:mercantilbanco OR from:banesco OR subject:"Pago Móvil" OR subject:"Cashea") -label:' +
    PROCESSED_LABEL_NAME +
    ' newer_than:7d';

  var threads = GmailApp.search(query, 0, 15);

  for (var i = 0; i < threads.length; i++) {
    var messages = threads[i].getMessages();
    for (var j = 0; j < messages.length; j++) {
      var msg = messages[j];
      var subject = msg.getSubject() || '';
      var body = msg.getPlainBody() || '';
      var fullText = subject + ' ' + body;
      var parsed = parseKibancoEmail(fullText, msg.getDate());

      if (parsed) {
        sendToKibancoInbox(parsed);
      }
    }
    threads[i].addLabel(label);
  }
}

function parseKibancoEmail(text, dateObj) {
  var upper = text.toUpperCase();
  var bank = 'Banco';
  if (upper.indexOf('CASHEA') !== -1) bank = 'Cashea';
  else if (upper.indexOf('BNC') !== -1 || upper.indexOf('NACIONAL DE CREDITO') !== -1) bank = 'BNC';
  else if (upper.indexOf('BDV') !== -1 || upper.indexOf('BANCO DE VENEZUELA') !== -1) bank = 'BDV';
  else if (upper.indexOf('MERCANTIL') !== -1) bank = 'Mercantil';
  else if (upper.indexOf('BANESCO') !== -1) bank = 'Banesco';

  var isIncome = /(RECIBISTE|CREDITO|CRÉDITO|ABONO|DEPOSITO|DEPÓSITO|INGRESO)/i.test(text);
  var type = isIncome ? 'income' : 'expense';

  var amount = 0;
  var bsMatch = text.match(/(?:BS\.?|VES)\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})|[0-9]+(?:[.,][0-9]{1,2})?)/i);
  var usdMatch = text.match(/(?:\$|USD)\s*([0-9]+(?:[.,][0-9]{1,2})?)/i);

  if (bsMatch) {
    amount = normalizeAmount(bsMatch[1]);
  } else if (usdMatch && bank === 'Cashea') {
    amount = normalizeAmount(usdMatch[1]);
  }

  if (!amount || amount <= 0) return null;

  var refMatch = text.match(/(?:REF\.?|REFERENCIA|ORDEN|OPERACION)\s*[:#-]?\s*([A-Z0-9]{4,18})/i);
  var reference = refMatch ? refMatch[1] : 'MAIL-' + String(dateObj.getTime()).slice(-6);

  return {
    bank: bank,
    type: type,
    amount: amount,
    reference: reference,
    rawText: text.replace(/\s+/g, ' ').trim().slice(0, 260),
    date: dateObj.toISOString(),
  };
}

function normalizeAmount(raw) {
  var s = String(raw).trim();
  if (s.indexOf(',') !== -1 && s.indexOf('.') !== -1) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (s.indexOf(',') !== -1) {
    s = s.replace(',', '.');
  }
  return parseFloat(s) || 0;
}

function sendToKibancoInbox(item) {
  var url =
    'https://firestore.googleapis.com/v1/projects/' +
    FIREBASE_PROJECT_ID +
    '/databases/(default)/documents/users/' +
    KIBANCO_USER_UID +
    '/bank_inbox';

  var payload = {
    fields: {
      bank: { stringValue: item.bank },
      type: { stringValue: item.type },
      amount: { doubleValue: item.amount },
      reference: { stringValue: item.reference },
      rawText: { stringValue: item.rawText },
      processed: { booleanValue: false },
      date: { stringValue: item.date },
    },
  };

  UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });
}
