"""
GLITCH Notifications — SendGrid + Twilio
MOCKED: Update SENDGRID_API_KEY and TWILIO_ACCOUNT_SID in .env to enable real sending.
"""
import os
import logging

logger = logging.getLogger(__name__)

SENDGRID_API_KEY = os.environ.get("SENDGRID_API_KEY", "placeholder_sendgrid_key")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "noreply@glitch.com")
TWILIO_ACCOUNT_SID = os.environ.get("TWILIO_ACCOUNT_SID", "placeholder_twilio_sid")
TWILIO_AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN", "placeholder_twilio_token")
TWILIO_PHONE_NUMBER = os.environ.get("TWILIO_PHONE_NUMBER", "+1XXXXXXXXXX")
FRONTEND_URL = os.environ.get("FRONTEND_URL", "https://glitch.com")

NOTIFICATIONS_ENABLED = (
    SENDGRID_API_KEY != "placeholder_sendgrid_key" and
    TWILIO_ACCOUNT_SID != "placeholder_twilio_sid"
)


async def send_email(to_email: str, subject: str, html_content: str) -> bool:
    """Send email via SendGrid. MOCKED until SENDGRID_API_KEY is set."""
    if not NOTIFICATIONS_ENABLED:
        logger.info(f"[MOCK EMAIL] To: {to_email} | Subject: {subject}")
        return True
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail
        message = Mail(
            from_email=SENDER_EMAIL,
            to_emails=to_email,
            subject=subject,
            html_content=html_content
        )
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        resp = sg.send(message)
        return resp.status_code == 202
    except Exception as e:
        logger.error(f"Email send failed: {e}")
        return False


async def send_sms(to_number: str, message: str) -> bool:
    """Send SMS via Twilio. MOCKED until TWILIO_ACCOUNT_SID is set."""
    if not NOTIFICATIONS_ENABLED:
        logger.info(f"[MOCK SMS] To: {to_number} | Message: {message}")
        return True
    try:
        from twilio.rest import Client
        twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        twilio_client.messages.create(body=message, from_=TWILIO_PHONE_NUMBER, to=to_number)
        return True
    except Exception as e:
        logger.error(f"SMS send failed: {e}")
        return False


async def send_welcome_email(email: str, name: str):
    html = f"""
    <div style="background:#050505;color:#fff;padding:40px;font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <div style="border-bottom:2px solid #FF0055;padding-bottom:20px;margin-bottom:30px">
        <h1 style="color:#FF0055;font-size:32px;margin:0;letter-spacing:4px">GLITCH</h1>
      </div>
      <h2 style="color:#fff;font-size:22px">Welcome, {name}.</h2>
      <p style="color:#A3A3A3;line-height:1.6">Your account is ready. You have <strong style="color:#00FFCC">10 free AI generations</strong> to start designing your custom streetwear.</p>
      <a href="{FRONTEND_URL}/studio" style="display:inline-block;background:#FF0055;color:#fff;padding:14px 32px;text-decoration:none;font-weight:bold;letter-spacing:2px;text-transform:uppercase;margin-top:20px">ENTER STUDIO</a>
      <p style="color:#737373;font-size:12px;margin-top:30px">Tokens reset every Sunday. Earn more through referrals and royalties.</p>
    </div>"""
    return await send_email(email, "Welcome to GLITCH — Your Studio Awaits", html)


async def send_order_confirmation_email(email: str, order_id: str, total: float, items: list):
    items_html = "".join([
        f"<tr><td style='color:#fff;padding:8px 0'>{item.get('name', 'Custom Item')}</td><td style='color:#00FFCC;padding:8px 0;text-align:right'>×{item.get('quantity', 1)} ${item.get('price', 0):.2f}</td></tr>"
        for item in items
    ])
    html = f"""
    <div style="background:#050505;color:#fff;padding:40px;font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <div style="border-bottom:2px solid #FF0055;padding-bottom:20px;margin-bottom:30px">
        <h1 style="color:#FF0055;font-size:32px;margin:0;letter-spacing:4px">GLITCH</h1>
      </div>
      <h2 style="color:#fff">Order Confirmed</h2>
      <p style="color:#A3A3A3">Order ID: <span style="color:#FFEA00;font-family:monospace">#{order_id}</span></p>
      <table style="width:100%;border-collapse:collapse;margin:20px 0">{items_html}</table>
      <div style="border-top:1px solid #262626;padding-top:16px">
        <span style="color:#A3A3A3">Total: </span><span style="color:#00FFCC;font-size:20px;font-weight:bold">${total:.2f}</span>
      </div>
      <a href="{FRONTEND_URL}/dashboard" style="display:inline-block;background:#FF0055;color:#fff;padding:14px 32px;text-decoration:none;font-weight:bold;letter-spacing:2px;text-transform:uppercase;margin-top:20px">TRACK ORDER</a>
    </div>"""
    return await send_email(email, f"GLITCH Order #{order_id} Confirmed", html)


async def send_order_sms(phone: str, order_id: str):
    msg = f"GLITCH: Your order #{order_id} is confirmed! Track at: {FRONTEND_URL}/dashboard"
    return await send_sms(phone, msg)


async def send_token_reset_email(email: str, name: str):
    html = f"""
    <div style="background:#050505;color:#fff;padding:40px;font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#FF0055;letter-spacing:4px">GLITCH</h1>
      <h2>Your weekly tokens have reset!</h2>
      <p style="color:#A3A3A3">You now have <strong style="color:#00FFCC">10 free AI generations</strong> available. Time to drip.</p>
      <a href="{FRONTEND_URL}/studio" style="display:inline-block;background:#FF0055;color:#fff;padding:14px 32px;text-decoration:none;font-weight:bold;letter-spacing:2px;text-transform:uppercase;margin-top:20px">START DESIGNING</a>
    </div>"""
    return await send_email(email, "GLITCH — Your 10 Weekly Tokens Are Ready", html)
