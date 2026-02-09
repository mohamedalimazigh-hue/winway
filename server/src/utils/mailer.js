import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create reusable transporter object using the default SMTP transport
const transporter = process.env.SMTP_HOST ? nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT || 587,
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
}) : null;

export async function sendWelcomeEmail(email, username) {
  const activationLink = `http://localhost:4000/activate?user=${encodeURIComponent(username)}&token=${Math.random().toString(36).substring(7)}`;
  const subject = '🚀 فعّل حسابك وابدا الربح مع WinWay!';
  const text = `
  عسلامة ${username || 'يا غالي'}! 👋

  نورتنا في WinWay! 🤩
  فرحانين برشا بانضمامك لينا. خطوة صغيرة برك تفصلك على الجو والربح.
  
  👇 أمان انزل على الرابط هذا باش تفعل حسابك وتأكد تسجيلك:
  ${activationLink}

  ما تبطاش علينا، الجوائز تستنى فيك! 🎁
  
  فريق WinWay ❤️
  `;

  if (transporter) {
    try {
      await transporter.sendMail({
        from: `"WinWay Team" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`, // sender address
        to: email, // list of receivers
        subject: subject, // Subject line
        text: text, // plain text body
        // html: "<b>Hello world?</b>", // html body
      });
      console.log(`✅ Real email sent to ${email}`);
      return true;
    } catch (error) {
      console.error("❌ Error sending real email:", error);
      // Fallback to console log below
    }
  }
  
  // Fallback / Simulation
  console.log(`
  =========================================
  📧 SENDING WELCOME & ACTIVATION EMAIL (SIMULATION)
  -----------------------------------------
  To: ${email}
  Subject: ${subject}
  ${text}
  =========================================
  `);
  
  return true;
}

export async function sendPasswordResetEmail(email, newPassword) {
  const subject = 'استعادة كلمة المرور - WinWay';
  const text = `
  مرحباً,
  
  تم طلب استعادة كلمة المرور لحسابك.
  كلمة المرور الجديدة الخاصة بك هي:
  
  👉 ${newPassword} 👈
  
  الرجاء تسجيل الدخول وتغيير كلمة المرور في أقرب وقت.
  
  فريق WinWay
  `;

  if (transporter) {
    try {
      await transporter.sendMail({
        from: `"WinWay Security" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: email,
        subject: subject,
        text: text,
      });
      console.log(`✅ Real password reset email sent to ${email}`);
      return true;
    } catch (error) {
      console.error("❌ Error sending real email:", error);
    }
  }

  console.log(`
  =========================================
  🔐 PASSWORD RESET (SIMULATION)
  -----------------------------------------
  To: ${email}
  Subject: ${subject}
  ${text}
  =========================================
  `);
  return true;
}
