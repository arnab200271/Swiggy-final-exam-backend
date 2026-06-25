const transporter = require("../config/emailconfig");

const sendmail = async (user, token) => {
  const link = `http://localhost:9898/api/v1/verify?token=${token}`;
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"Swiggy Clone" <noreply@swiggy-clone.com>',
      to: user.email,
      subject: "✅ Verify your Swiggy Clone account",
      text: `Hi ${user.name},\n\nPlease verify your email by visiting:\n${link}\n\nThis link expires in 24 hours.\n\nIf you didn't create an account, ignore this email.`,
      html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Verify your email – Swiggy Clone</title>
</head>
<body style="margin:0;padding:0;background:#0f0f0f;font-family:'Segoe UI',Arial,sans-serif;">

  <!-- Outer wrapper -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f0f;padding:40px 16px;">
    <tr>
      <td align="center">

        <!-- Card -->
        <table width="560" cellpadding="0" cellspacing="0"
               style="background:linear-gradient(160deg,#1a1a1a 0%,#141414 100%);
                      border-radius:20px;overflow:hidden;
                      border:1px solid rgba(255,255,255,0.07);
                      box-shadow:0 24px 64px rgba(0,0,0,0.6);">

          <!-- ── Top gradient bar ── -->
          <tr>
            <td style="background:linear-gradient(90deg,#FC8019,#E23744);height:4px;"></td>
          </tr>

          <!-- ── Header ── -->
          <tr>
            <td align="center" style="padding:40px 40px 24px;">
              <!-- Logo pill -->
              <div style="display:inline-block;background:rgba(252,128,25,0.12);
                          border:1px solid rgba(252,128,25,0.25);
                          border-radius:50px;padding:8px 22px;margin-bottom:28px;">
                <span style="font-size:20px;font-weight:800;letter-spacing:-0.5px;
                             background:linear-gradient(90deg,#FC8019,#E23744);
                             -webkit-background-clip:text;-webkit-text-fill-color:transparent;
                             background-clip:text;">
                  🍔 Swiggy Clone
                </span>
              </div>

              <!-- Envelope icon circle -->
              <div style="width:80px;height:80px;border-radius:50%;margin:0 auto 24px;
                          background:linear-gradient(135deg,rgba(252,128,25,0.18),rgba(226,55,68,0.12));
                          border:1.5px solid rgba(252,128,25,0.3);
                          display:flex;align-items:center;justify-content:center;
                          text-align:center;line-height:80px;font-size:36px;">
                ✉️
              </div>

              <h1 style="margin:0 0 10px;font-size:26px;font-weight:700;
                         color:#ffffff;letter-spacing:-0.5px;">
                Confirm your email
              </h1>
              <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.45);line-height:1.6;">
                Hey <strong style="color:rgba(255,255,255,0.75);">${user.name}</strong> 👋
                &nbsp;— you're almost ready to order!
              </p>
            </td>
          </tr>

          <!-- ── Body ── -->
          <tr>
            <td style="padding:0 40px 32px;">

              <!-- Divider -->
              <div style="height:1px;background:rgba(255,255,255,0.06);margin-bottom:28px;"></div>

              <p style="margin:0 0 24px;font-size:15px;color:rgba(255,255,255,0.55);line-height:1.7;">
                Thanks for signing up with Swiggy Clone. To activate your account and start
                ordering delicious food, click the button below to verify your email address.
              </p>

              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding-bottom:28px;">
                    <a href="${link}"
                       style="display:inline-block;
                              background:linear-gradient(90deg,#FC8019,#E23744);
                              color:#ffffff;font-size:16px;font-weight:700;
                              text-decoration:none;padding:16px 48px;
                              border-radius:12px;letter-spacing:0.3px;
                              box-shadow:0 8px 24px rgba(252,128,25,0.35);">
                      ✅ &nbsp;Verify my email
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Fallback link box -->
              <div style="background:rgba(255,255,255,0.03);
                          border:1px solid rgba(255,255,255,0.07);
                          border-radius:12px;padding:16px 20px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:600;
                           color:rgba(255,255,255,0.3);text-transform:uppercase;letter-spacing:0.8px;">
                  Or copy this link into your browser
                </p>
                <p style="margin:0;font-size:12px;color:#FC8019;
                           word-break:break-all;line-height:1.6;">
                  ${link}
                </p>
              </div>

              <!-- Expiry notice -->
              <div style="display:flex;align-items:center;gap:10px;
                          margin-top:20px;padding:14px 18px;
                          background:rgba(252,128,25,0.06);
                          border:1px solid rgba(252,128,25,0.15);
                          border-radius:10px;">
                <span style="font-size:18px;">⏰</span>
                <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.4);line-height:1.5;">
                  This verification link will expire in
                  <strong style="color:#FC8019;">&nbsp;24 hours</strong>.
                  After that you'll need to register again.
                </p>
              </div>

            </td>
          </tr>

          <!-- ── Bottom bar ── -->
          <tr>
            <td style="background:rgba(0,0,0,0.3);padding:24px 40px;
                        border-top:1px solid rgba(255,255,255,0.05);">
              <p style="margin:0 0 6px;font-size:12px;color:rgba(255,255,255,0.25);
                         text-align:center;line-height:1.6;">
                If you didn't create a Swiggy Clone account, you can safely ignore this email.
                No action is needed.
              </p>
              <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.15);text-align:center;">
                © ${new Date().getFullYear()} Swiggy Clone. All rights reserved.
              </p>
            </td>
          </tr>

          <!-- ── Bottom gradient bar ── -->
          <tr>
            <td style="background:linear-gradient(90deg,#E23744,#FC8019);height:3px;"></td>
          </tr>

        </table>
        <!-- /Card -->

      </td>
    </tr>
  </table>

</body>
</html>`,
    });
  } catch (error) {
    console.error("Email sending failed, but verification link is generated:", error.message);
  }
  return link;
};

module.exports = sendmail;
