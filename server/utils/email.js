import { Resend } from 'resend';

let _resend;
function getResend() {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY);
  return _resend;
}

export const sendAdminInquiryEmail = async ({ name, company, email, subject, message, adminEmails }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
      <div style="background: #001529; padding: 20px; text-align: center;">
        <h1 style="color: #fff; margin: 0; font-size: 20px;">New Inquiry Received</h1>
        <p style="color: #aaa; margin: 5px 0 0;">Liaqat Engineering Workshop</p>
      </div>
      <div style="padding: 24px;">
        <p style="font-size: 16px; color: #333;">You have received a new project inquiry:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #555; width: 120px;">Name</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; color: #333;">${name}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">Company</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; color: #333;">${company || 'N/A'}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">Email</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; color: #333;">${email}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #555;">Subject</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; color: #333;">${subject}</td>
          </tr>
          <tr>
            <td style="padding: 10px; font-weight: bold; color: #555;">Message</td>
            <td style="padding: 10px; color: #333;">${message}</td>
          </tr>
        </table>
        <p style="font-size: 13px; color: #999; margin-top: 24px;">This inquiry was submitted through the Liaqat Engineering website contact form.</p>
      </div>
      <div style="background: #f5f5f5; padding: 12px; text-align: center; font-size: 12px; color: #999;">
        © ${new Date().getFullYear()} Liaqat Engineering Workshop. All rights reserved.
      </div>
    </div>
  `;

  const recipients = adminEmails?.length > 0 ? adminEmails : [process.env.ADMIN_EMAIL];
  return getResend().emails.send({
    from: 'Liaqat Engineering <onboarding@resend.dev>',
    to: recipients,
    subject: `New Inquiry: ${subject}`,
    html,
  });
};

export const sendCustomerWelcomeEmail = async ({ name, email }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
      <div style="background: #001529; padding: 20px; text-align: center;">
        <h1 style="color: #fff; margin: 0; font-size: 20px;">Welcome to Liaqat Engineering Workshop</h1>
      </div>
      <div style="padding: 24px;">
        <p style="font-size: 16px; color: #333;">Dear ${name},</p>
        <p style="font-size: 15px; color: #555; line-height: 1.6;">
          Thank you for reaching out to <strong>Liaqat Engineering Workshop</strong>. We have received your inquiry and our team will review it shortly.
        </p>
        <div style="background: #f0f5ff; border-left: 4px solid #1890ff; padding: 16px; margin: 20px 0; border-radius: 4px;">
          <p style="margin: 0; font-size: 14px; color: #333;">
            <strong>Please wait for a response from our team.</strong><br/>
            If you need immediate assistance, you can also reach us through the <strong>Chat</strong> section in our portal.
          </p>
        </div>
        <p style="font-size: 14px; color: #555; line-height: 1.6;">
          We typically respond within 24-48 hours during business days.
        </p>
        <p style="font-size: 14px; color: #555; margin-top: 20px;">Best Regards,<br/><strong>Liaqat Engineering Team</strong></p>
      </div>
      <div style="background: #f5f5f5; padding: 12px; text-align: center; font-size: 12px; color: #999;">
        © ${new Date().getFullYear()} Liaqat Engineering Workshop. All rights reserved.
      </div>
    </div>
  `;

  return getResend().emails.send({
    from: 'Liaqat Engineering <onboarding@resend.dev>',
    to: [email],
    subject: 'Welcome to Liaqat Engineering Workshop',
    html,
  });
};
