const nodemailer = require('nodemailer');

/**
 * Sends an email using the configured SMTP server.
 * @param {Object} options - Contains email, subject, and message
 */
const sendEmail = async (options) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_EMAIL, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_EMAIL || !SMTP_PASSWORD) {
    throw new Error('Email is not configured');
  }
  if (/@example\.(com|org|net)$/i.test(options.email)) {
    throw new Error('Skipping email to a sample address');
  }

  const port = Number(SMTP_PORT) || 587;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_EMAIL, pass: SMTP_PASSWORD },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  const fromName = process.env.FROM_NAME || process.env.SMTP_FROM_NAME || 'Prime Health Support';
  const info = await transporter.sendMail({
    from: `${fromName} <${SMTP_EMAIL}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
  });
  console.log('Message sent: %s', info.messageId);
};

module.exports = sendEmail;
