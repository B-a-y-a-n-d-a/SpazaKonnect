/**
 * Huawei Cloud SMS Notification Service
 * Docs: https://support.huaweicloud.com/msgsms/
 *
 * For the MVP demo, if SMS credentials are not set,
 * it will log the message to console instead of failing.
 */

const https  = require('https');
const crypto = require('crypto');

const send = async (phone, message) => {
  // If SMS not configured, log and skip (non-blocking for MVP)
  if (!process.env.SMS_APP_KEY || process.env.SMS_APP_KEY === 'your_sms_app_key') {
    console.log(`[SMS LOG] To: ${phone} | Message: ${message}`);
    return;
  }

  try {
    const appKey    = process.env.SMS_APP_KEY;
    const appSecret = process.env.SMS_APP_SECRET;
    const sender    = process.env.SMS_SENDER;

    // Build WSSE auth header
    const nonce     = crypto.randomBytes(16).toString('hex');
    const timestamp = new Date().toISOString();
    const digest    = crypto.createHash('sha256').update(nonce + timestamp + appSecret).digest('base64');
    const wsseHeader = `UsernameToken Username="${appKey}", PasswordDigest="${digest}", Nonce="${nonce}", Created="${timestamp}"`;

    const body = JSON.stringify({
      from:     sender,
      to:       [phone.startsWith('+') ? phone : `+27${phone.slice(1)}`],
      content:  message,
    });

    // Note: Update endpoint region if your account is in a different region
    const options = {
      hostname: 'msgsms.ap-southeast-1.myhuaweicloud.com',
      path:     '/sms/batchSendSms/v1',
      method:   'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': 'WSSE realm="SDP",profile="UsernameToken",type="Appkey"',
        'X-WSSE':        wsseHeader,
        'Content-Length': Buffer.byteLength(body)
      }
    };

    await new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        res.on('data', () => {});
        res.on('end', resolve);
      });
      req.on('error', reject);
      req.write(body);
      req.end();
    });

    console.log(`[SMS SENT] To: ${phone}`);
  } catch (err) {
    console.error('[SMS ERROR]', err.message);
    // Never throw — SMS failure should not break the main flow
  }
};

module.exports = { send };
