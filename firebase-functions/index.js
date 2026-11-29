const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { defineSecret, defineString } = require('firebase-functions/params');
const logger = require('firebase-functions/logger');

const resendApiKey = defineSecret('RESEND_API_KEY');
const receiptFrom = defineString('INQUIRY_RECEIPT_FROM');
const attorneyNotificationTo = defineString('ATTORNEY_NOTIFICATION_TO', {default: ''});
const inboxUrl = 'https://prevailfamilylaw.pages.dev/admin/';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

async function sendEmail({to, subject, text, html, key}) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + resendApiKey.value(),
      'Content-Type': 'application/json',
      'Idempotency-Key': key
    },
    body: JSON.stringify({from: receiptFrom.value(), to, subject, text, html}),
    signal: AbortSignal.timeout(10000)
  });
  if (response.ok) return;
  if ([408, 409, 429].includes(response.status) || response.status >= 500) {
    throw new Error('Email provider temporarily unavailable (' + response.status + ')');
  }
  logger.error('Email rejected by provider', {status: response.status, key});
}

function bookingNotice(inquiry, reference) {
  const contact = inquiry.contact ?? {};
  const name = [contact.firstName, contact.lastName].filter(Boolean).join(' ') || 'Not provided';
  const topicNames = {
    separation: 'Divorce and separation',
    parenting: 'Parenting arrangements',
    property: 'Property and finances',
    consent: 'Consent orders'
  };
  const topic = topicNames[contact.topic] || 'Family law consultation';
  const requestedTime = contact.preferredTime || 'No preferred time selected';
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(contact.email);
  const safeTopic = escapeHtml(topic);
  const safeTime = escapeHtml(requestedTime);
  const safeReference = escapeHtml(reference);
  const html = '<!doctype html><html><body style="margin:0;background:#f4f1eb;padding:24px;font-family:Arial,sans-serif;color:#102a3a">' +
    '<main style="max-width:620px;margin:0 auto;background:#fff;border:1px solid #e6dfd3;border-radius:14px;overflow:hidden">' +
    '<header style="background:#102a3a;padding:22px 28px;color:#f7f4ee"><strong style="font:600 20px Georgia,serif">Prevail Family Law</strong><div style="margin-top:5px;color:#f3e6cc;font-size:13px">New consultation inquiry</div></header>' +
    '<section style="padding:26px 28px"><h1 style="margin:0 0 10px;font:500 25px Georgia,serif">A new inquiry has arrived</h1>' +
    '<p style="margin:0 0 20px;color:#536273;line-height:1.5">Review the request in the secure staff inbox. The client’s case summary is not included in this email.</p>' +
    '<table role="presentation" style="width:100%;border-collapse:collapse"><tr><td style="padding:10px 0;border-bottom:1px solid #e6dfd3;color:#64717b">Client</td><td style="padding:10px 0;border-bottom:1px solid #e6dfd3;text-align:right;font-weight:700">' + safeName + '</td></tr>' +
    '<tr><td style="padding:10px 0;border-bottom:1px solid #e6dfd3;color:#64717b">Email</td><td style="padding:10px 0;border-bottom:1px solid #e6dfd3;text-align:right"><a style="color:#102a3a" href="mailto:' + safeEmail + '">' + safeEmail + '</a></td></tr>' +
    '<tr><td style="padding:10px 0;border-bottom:1px solid #e6dfd3;color:#64717b">Topic</td><td style="padding:10px 0;border-bottom:1px solid #e6dfd3;text-align:right;font-weight:700">' + safeTopic + '</td></tr>' +
    '<tr><td style="padding:10px 0;color:#64717b">Preferred time</td><td style="padding:10px 0;text-align:right;font-weight:700">' + safeTime + '</td></tr></table>' +
    '<p style="margin:18px 0 22px;color:#64717b;font-size:12px">Reference: ' + safeReference + '</p>' +
    '<a href="' + inboxUrl + '" style="display:inline-block;background:#102a3a;color:#fff;text-decoration:none;padding:13px 20px;border-radius:8px;font-weight:700">Open staff inbox</a>' +
    '</section></main></body></html>';
  const text = 'A new consultation inquiry has arrived.\nClient: ' + name + '\nEmail: ' + String(contact.email || '') +
    '\nTopic: ' + topic + '\nPreferred time: ' + requestedTime +
    '\nReference: ' + reference + '\nOpen the secure staff inbox: ' + inboxUrl +
    '\nThe case summary is not included in this email.';
  return {html, text};
}


function clientNotice(inquiry, reference, confirmed) {
  const c = inquiry.contact || {};
  const name = c.firstName || 'Client';
  const time = String(c.preferredTime || '').replace('T', ' ');
  const heading = confirmed ? 'Your consultation is confirmed' : 'Thank you for reaching out';
  const status = confirmed ? 'Confirmed' : 'Awaiting confirmation';
  const intro = confirmed ? 'Your consultation has been approved. Please contact our team if you need to change your appointment.' : 'We have received your consultation request. Our team will review it and contact you to confirm your appointment.';
  const rows = [['Preferred appointment (Sydney time)',time],['Consultation','Free 30-minute initial consultation'],['Status',status],['Reference',reference]];
  const html = '<!doctype html><html><body style="margin:0;background:#f4f1eb;font-family:Arial,sans-serif;color:#14283b"><table role="presentation" width="100%" cellpadding="16"><tr><td align="center"><table role="presentation" width="100%" style="max-width:600px;background:#fffdf9;border:1px solid #e3d9c8"><tr><td align="center" style="background:#10382d;color:#d4b779;padding:32px;font:26px Georgia,serif">PREVAIL<br><span style="font:12px Arial;letter-spacing:4px">FAMILY LAW</span></td></tr><tr><td style="padding:30px"><h1 style="font:26px Georgia;color:#10382d">'+escapeHtml(heading)+'</h1><p>Dear '+escapeHtml(name)+',</p><p style="line-height:1.6">'+escapeHtml(intro)+'</p><table role="presentation" width="100%" style="background:#f7f4ee;border:1px solid #e3d9c8">'+rows.map(([k,v])=>'<tr><td style="padding:12px;border-bottom:1px solid #e3d9c8;color:#776b58">'+escapeHtml(k)+'</td><td style="padding:12px;border-bottom:1px solid #e3d9c8;font-weight:bold">'+escapeHtml(v)+'</td></tr>').join('')+'</table><p>Kind regards,<br><strong>Prevail Family Law</strong></p><p><a href="https://prevailfamilylaw.pages.dev/" style="display:inline-block;background:#10382d;color:white;padding:12px 20px;text-decoration:none">Visit our website</a></p></td></tr><tr><td align="center" style="background:#10382d;color:#fff;padding:20px;font-size:12px">Prevail Family Law<br>PO Box 1424, Chatswood NSW 2057</td></tr></table></td></tr></table></body></html>';
  return {html,text:[heading,'Dear '+name+',',intro,...rows.map(([k,v])=>k+': '+v),'Prevail Family Law'].join('\n')};
}

exports.sendInquiryReceipt = onDocumentCreated({
  document: 'clientInbox/{messageId}',
  secrets: [resendApiKey],
  retry: true,
  maxInstances: 2
}, async event => {
  const inquiry = event.data?.data();
  if (inquiry?.kind !== 'consultation') return;
  const email = inquiry.contact?.email;
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(email)) return;

  const reference = event.params.messageId;
  await sendEmail({
    to: [email],
    subject: 'We received your consultation inquiry',
    ...clientNotice(inquiry, reference, false),
    key: 'consultation-receipt/' + reference
  });

  const attorneyEmail = attorneyNotificationTo.value().trim();
  if (!attorneyEmail) {
    logger.warn('Attorney notification email is not configured', {reference});
    return;
  }
  if (!/^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(attorneyEmail)) {
    logger.error('Attorney notification email is invalid', {reference});
    return;
  }
  const notice = bookingNotice(inquiry, reference);
  await sendEmail({
    to: [attorneyEmail],
    subject: 'New consultation inquiry received',
    text: notice.text,
    html: notice.html,
    key: 'attorney-notification/' + reference
  });
});

exports.sendAppointmentConfirmation = onDocumentUpdated({
  document: 'clientInbox/{messageId}', secrets: [resendApiKey], retry: true, maxInstances: 2
}, async event => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (after?.kind !== 'consultation' || before?.approvalStatus === 'approved' || after.approvalStatus !== 'approved' || !after.contact?.preferredTime) return;
  const email = after.contact.email;
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(email)) return;
  const reference = event.params.messageId;
  await sendEmail({to:[email],subject:'Your Prevail Family Law consultation is confirmed',...clientNotice(after,reference,true),key:'consultation-confirmed/'+reference});
});
