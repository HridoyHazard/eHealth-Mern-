import nodemailer from "nodemailer";

/**
 * Sends an email using SMTP credentials from environment variables.
 * When SMTP is not configured (e.g. local development), the email is logged
 * instead of failing the request.
 */
const SendEmailUtility = async (EmailTo, EmailText, EmailSubject) => {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } =
    process.env;

  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS) {
    console.log(
      `[email] SMTP not configured — skipping "${EmailSubject}" to ${EmailTo}`
    );
    return { skipped: true };
  }

  const transporter = nodemailer.createTransport({
    host: EMAIL_HOST,
    port: Number(EMAIL_PORT) || 587,
    secure: Number(EMAIL_PORT) === 465,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });

  try {
    await transporter.sendMail({
      from: EMAIL_FROM || EMAIL_USER,
      to: EmailTo,
      subject: EmailSubject,
      html: EmailText,
    });
    return { sent: true };
  } catch (error) {
    // Never leak credentials / stack to the client; log for operators.
    console.error(`[email] Failed to send "${EmailSubject}":`, error.message);
    return { sent: false, error: error.message };
  }
};

export default SendEmailUtility;
