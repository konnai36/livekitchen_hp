/* Build a consultation email locally. Never send, store, or log visitor entries. */
(function () {
  'use strict';
  const RECIPIENT = 'livekitchen.co@gmail.com';
  const SERVICE_KEYS = ['private-chef', 'catering'];
  const COURSE_KEYS = ['regular', 'premium', 'luxury'];
  const COURSE_NAMES = { regular: 'Regular', premium: 'Premium', luxury: 'Luxury' };
  const I18N = {
    ja: {
      subject: '出張シェフ・ケータリングの相談',
      greeting: 'LiveKitchen ご担当者様\n\n出張シェフ・ケータリングについて相談したいです。',
      labels: { service: '希望サービス', course: '希望コース', date: '希望日・時間', place: '開催場所', guests: '人数', budget: 'ご予算（目安）', details: 'ご要望' },
      services: { 'private-chef': '出張シェフ', catering: 'ケータリング' },
      closing: 'よろしくお願いいたします。',
      copied: '本文をコピーしました。メールに貼り付けて送信してください。',
      manualCopy: '本文を選択しました。コピー操作でコピーして、メールに貼り付けてください。',
      opening: 'メールアプリが開かない場合は、本文をコピーしてメールを作成してください。'
    },
    en: {
      subject: 'Private chef / catering enquiry',
      greeting: 'Hello LiveKitchen,\n\nI would like to enquire about your services.',
      labels: { service: 'Service', course: 'Course', date: 'Preferred date and time', place: 'Venue or area', guests: 'Number of guests', budget: 'Approximate budget', details: 'Other requests' },
      services: { 'private-chef': 'Private chef', catering: 'Catering' },
      closing: 'Thank you.',
      copied: 'Message copied. Paste it into your email and send when ready.',
      manualCopy: 'The message is selected. Use your device’s copy command, then paste it into your email.',
      opening: 'If your email app does not open, copy the message into your preferred email service.'
    },
    zh: {
      subject: '上门私厨 / 宴会外烩咨询',
      greeting: 'LiveKitchen 您好！\n\n我想咨询贵方的餐饮服务。',
      labels: { service: '希望的服务', course: '希望的套餐', date: '希望日期及时间', place: '活动地点', guests: '人数', budget: '大致预算', details: '其他需求' },
      services: { 'private-chef': '上门私厨', catering: '宴会外烩' },
      closing: '谢谢！',
      copied: '已复制正文。请粘贴到邮件中，确认后发送。',
      manualCopy: '已选中正文，请使用设备的复制功能，再粘贴到邮件中。',
      opening: '如邮件应用未打开，请复制正文到您常用的邮箱。'
    }
  };

  function localeKey(language) {
    const key = String(language || '').toLowerCase().split('-')[0];
    return Object.prototype.hasOwnProperty.call(I18N, key) ? key : 'ja';
  }

  // Only the two fixed-choice keys are read from the URL; no user text is
  // placed in query parameters, cookies, storage, analytics or requests.
  function parseSelection(search) {
    const params = new URLSearchParams(search);
    const service = params.get('service');
    const course = params.get('course');
    return {
      service: SERVICE_KEYS.includes(service) ? service : '',
      course: COURSE_KEYS.includes(course) ? course : ''
    };
  }

  function plainText(value, limit) {
    return Array.from(String(value || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim())
      .slice(0, limit).join('');
  }

  function encode(value) {
    // A pasted value containing an unpaired surrogate must not break drafts.
    const str = String(value);
    const wellFormed = typeof str.toWellFormed === 'function' ? str.toWellFormed() :
      Array.from(str, character => character.length === 1 && /[\uD800-\uDFFF]/.test(character) ? '\uFFFD' : character).join('');
    return encodeURIComponent(wellFormed);
  }

  function makeDraft(raw = {}, language = 'ja') {
    const t = I18N[localeKey(language)];
    const service = SERVICE_KEYS.includes(raw.service) ? t.services[raw.service] : '';
    const course = COURSE_KEYS.includes(raw.course) ? COURSE_NAMES[raw.course] : '';
    const values = {
      service, course,
      date: plainText(raw.date, 100), place: plainText(raw.place, 100),
      guests: plainText(raw.guests, 100), budget: plainText(raw.budget, 100),
      details: plainText(raw.details, 500)
    };
    const selections = [service, course].filter(Boolean);
    const subject = t.subject + (selections.length ? ' — ' + selections.join(' / ') : '');
    // Leave a usable template even if every field is empty. Otherwise omit
    // unanswered questions so an incomplete enquiry is still easy to send.
    const populated = Object.values(values).some(Boolean);
    const lines = Object.keys(t.labels)
      .filter(key => !populated || values[key])
      .map(key => t.labels[key] + ': ' + values[key]);
    const body = [t.greeting, lines.join('\n'), t.closing].join('\n\n');
    return {
      recipient: RECIPIENT, subject, body,
      mailto: 'mailto:' + RECIPIENT + '?subject=' + encode(subject) +
        '&body=' + encode(body.replace(/\r?\n/g, '\r\n'))
    };
  }

  function enhance(doc, win) {
    const panel = doc.querySelector('[data-enquiry-composer]');
    if (!panel) return;
    const language = localeKey(doc.documentElement.lang);
    const t = I18N[language];
    const fields = [...panel.querySelectorAll('[data-enquiry-field]')];
    const output = panel.querySelector('[data-enquiry-preview]');
    const subjectLabel = panel.querySelector('[data-enquiry-subject]');
    const status = panel.querySelector('[data-enquiry-status]');
    const openButton = panel.querySelector('[data-enquiry-open]');
    const copyButton = panel.querySelector('[data-enquiry-copy]');
    if (!fields.length || !output || !subjectLabel || !status || !openButton || !copyButton) return;
    const selection = parseSelection(win.location.search);
    for (const field of fields) {
      const key = field.dataset.enquiryField;
      if (key === 'service' || key === 'course') field.value = selection[key];
    }
    const current = () => makeDraft(Object.fromEntries(fields.map(f => [f.dataset.enquiryField, f.value])), language);
    const refresh = () => {
      const draft = current();
      subjectLabel.textContent = draft.subject;
      output.value = draft.body;
      status.textContent = '';
      return draft;
    };
    for (const field of fields) {
      field.addEventListener('input', refresh);
      field.addEventListener('change', refresh);
    }

    openButton.addEventListener('click', () => {
      const draft = refresh();
      // The complete mailto URI exists only in memory on direct user action,
      // never as a DOM anchor with personal data. Do not log subject or body.
      win.lkTrack?.('email_click', { placement: 'contact' });
      status.textContent = t.opening;
      win.location.href = draft.mailto;
    });

    copyButton.addEventListener('click', async () => {
      const draft = refresh();
      try {
        if (!win.navigator.clipboard || typeof win.navigator.clipboard.writeText !== 'function') throw Error('Clipboard unavailable');
        await win.navigator.clipboard.writeText(draft.body);
        status.textContent = t.copied;
        win.lkTrack?.('enquiry_copy', { placement: 'contact' });
      } catch {
        // Still usable when clipboard permission is denied or on old browsers.
        // Do not claim that a copy was made.
        output.focus();
        output.select();
        status.textContent = t.manualCopy;
      }
    });
    refresh();
    panel.hidden = false;
  }

  if (typeof module === 'object' && module.exports) module.exports = { makeDraft, parseSelection, enhance };
  if (typeof document !== 'undefined' && typeof window !== 'undefined') enhance(document, window);
})();
