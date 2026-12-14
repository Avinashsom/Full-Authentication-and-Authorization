export function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}


export function getOtpHtml(otp) {
    return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>OTP Verification</title>
        </head>
        <body style="margin:0;padding:0;background-color:#f4f6f8;font-family:Arial,sans-serif;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:40px 20px;">
                <tr>
                    <td align="center">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px;box-shadow:0 4px 12px rgba(0,0,0,0.08);">
                            <tr>
                                <td align="center">
                                    <h1 style="margin:0 0 16px;color:#1f2937;font-size:24px;">OTP Verification</h1>
                                    <p style="margin:0 0 24px;color:#6b7280;font-size:16px;line-height:24px;">
                                        Use the verification code below to complete your account verification.
                                    </p>
                                    <div style="display:inline-block;margin:0 0 24px;padding:16px 32px;border-radius:8px;background:#eff6ff;color:#2563eb;font-size:32px;font-weight:bold;letter-spacing:8px;">
                                        ${otp}
                                    </div>
                                    <p style="margin:0;color:#9ca3af;font-size:13px;line-height:20px;">
                                        This OTP is valid for a limited time. Do not share it with anyone.
                                    </p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;
}
