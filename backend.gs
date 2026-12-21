/**
 * الشام للمأكولات والمشروبات السورية بأسيوط — خادم الطلبات
 * يخزّن الطلبات في جدول Google، ويوفّر قائمة الطلبات وتحديث الحالة للوحة الإدارة.
 */

var SHEET_KEY = 'ORDERS_SHEET_ID';
var ADMIN_PROP = 'ADMIN_KEY';
var SHEET_NAME = 'orders';

var HEADERS = ['رقم الطلب', 'وقت الطلب', 'الاسم', 'الهاتف', 'نوع الطلب', 'العنوان', 'ملاحظات', 'الأصناف', 'الإجمالي', 'الحالة'];

function getSheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(SHEET_KEY);
  var ss = null;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('طلبات الشام - أسيوط');
    props.setProperty(SHEET_KEY, ss.getId());
    var sh = ss.getSheets()[0];
    sh.setName(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setRightToLeft(true);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sh.getRange(2, 4, 500, 1).setNumberFormat('@');
    sh.setFrozenRows(1);
  }
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setRightToLeft(true);
  }
  return sheet;
}

function out_(obj, callback) {
  var body = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + body + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body)
    .setMimeType(ContentService.MimeType.JSON);
}

function clean_(v, max) {
  var s = (v === null || v === undefined) ? '' : String(v);
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (max && s.length > max) s = s.slice(0, max);
  return s;
}

function validPhone_(p) {
  return /^01[0125][0-9]{8}$/.test(p);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
  } catch (err) {
    return out_({ ok: false, error: 'busy' });
  }
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '';
    var data = JSON.parse(raw);

    var number = clean_(data.number, 20);
    var name = clean_(data.name, 80);
    var phone = clean_(data.phone, 20);
    var type = clean_(data.type, 20) === 'pickup' ? 'استلام من الفرع' : 'توصيل';
    var address = clean_(data.address, 200);
    var notes = clean_(data.notes, 300);
    var items = data.items || [];
    var total = Number(data.total) || 0;

    if (!number || !name || !validPhone_(phone) || !items.length) {
      return out_({ ok: false, error: 'invalid' });
    }

    var lines = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var qty = Number(it.qty) || 0;
      var price = Number(it.price) || 0;
      var label = clean_(it.name, 120);
      if (!label || qty <= 0) continue;
      lines.push(qty + ' × ' + label + ' — ' + (qty * price));
    }
    if (!lines.length) {
      return out_({ ok: false, error: 'invalid_items' });
    }

    var sheet = getSheet_();
    var stamp = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy/MM/dd HH:mm');
    sheet.appendRow([
      number,
      stamp,
      name,
      phone,
      type,
      type === 'توصيل' ? address : '',
      notes,
      lines.join(' | '),
      total,
      'جديد'
    ]);
    var last = sheet.getLastRow();
    sheet.getRange(last, 2, 1, 3).setNumberFormat('@');
    sheet.getRange(last, 2).setValue(stamp);
    sheet.getRange(last, 4).setValue(phone);

    return out_({ ok: true, number: number });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var action = p.action || 'ping';
  var props = PropertiesService.getScriptProperties();
  var ADMIN_KEY = props.getProperty(ADMIN_PROP) || '';
  var callback = p.callback ? clean_(p.callback, 40) : '';

  if (action === 'ping') {
    return out_({ ok: true, service: 'alsham' }, callback);
  }

  if (action === 'init' && !props.getProperty(ADMIN_PROP)) {
    var k = Utilities.getUuid().replace(/-/g, '').slice(0, 18);
    props.setProperty(ADMIN_PROP, k);
    return out_({ ok: true, key: k }, callback);
  }

  if (action === 'check') {
    var num = clean_(p.number, 20);
    if (!num) return out_({ ok: false, error: 'missing' }, callback);
    var sh = getSheet_();
    var values = sh.getDataRange().getValues();
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]) === num) {
        return out_({ ok: true, found: true, status: String(values[i][9] || 'جديد') }, callback);
      }
    }
    return out_({ ok: true, found: false }, callback);
  }

  if (p.key !== ADMIN_KEY) {
    return out_({ ok: false, error: 'unauthorized' }, callback);
  }

  if (action === 'list') {
    var sheet = getSheet_();
    var rows = sheet.getDataRange().getValues();
    var orders = [];
    for (var r = rows.length - 1; r >= 1; r--) {
      var row = rows[r];
      if (!row[0]) continue;
      orders.push({
        number: String(row[0]),
        time: String(row[1]),
        name: String(row[2]),
        phone: String(row[3]),
        type: String(row[4]),
        address: String(row[5]),
        notes: String(row[6]),
        items: String(row[7]),
        total: Number(row[8]) || 0,
        status: String(row[9] || 'جديد'),
        row: r + 1
      });
    }
    return out_({ ok: true, count: orders.length, orders: orders }, callback);
  }

  if (action === 'update') {
    var target = clean_(p.number, 20);
    var status = clean_(p.status, 20);
    var allowed = ['جديد', 'قيد التحضير', 'تم التسليم', 'ملغي'];
    if (!target || allowed.indexOf(status) === -1) {
      return out_({ ok: false, error: 'invalid' }, callback);
    }
    var s2 = getSheet_();
    var vals = s2.getDataRange().getValues();
    for (var k = 1; k < vals.length; k++) {
      if (String(vals[k][0]) === target) {
        s2.getRange(k + 1, 10).setValue(status);
        return out_({ ok: true, number: target, status: status }, callback);
      }
    }
    return out_({ ok: false, error: 'not_found' }, callback);
  }

  return out_({ ok: false, error: 'unknown_action' }, callback);
}

var __g = Function('return this')();
__g.doGet = doGet;
__g.doPost = doPost;
