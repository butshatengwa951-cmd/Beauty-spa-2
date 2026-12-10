const CATALOG = {
  "botanical-facial": { name: "The Botanical Facial", price: 75000, duration: 60 },
  "deep-tissue-massage": { name: "Deep Tissue Massage", price: 85000, duration: 60 },
  "aromatherapy-escape": { name: "Aromatherapy Escape", price: 95000, duration: 75 },
  "salt-sage-body-polish": { name: "Salt & Sage Body Polish", price: 68000, duration: 50 },
  "restore-foot-ritual": { name: "Restore Foot Ritual", price: 52000, duration: 45 },
  "clear-mind-facial": { name: "The Clear Mind Facial", price: 62000, duration: 45 },
  "half-day-hideaway": { name: "The Half-Day Hideaway", price: 185000, duration: 180 },
  "full-reset": { name: "The Full Reset", price: 245000, duration: 240 },
  "together-unplugged": { name: "Together, Unplugged", price: 210000, duration: 120 },
};

const OPEN_MINUTE = 9 * 60;
const CLOSE_MINUTE = 18 * 60;
const CHECKOUT_TTL_MINUTES = 30;
const HOLD_TTL_MINUTES = 35;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = env.FRONTEND_ORIGIN || "";
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (origin && origin === allowed) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function withCors(response, request, env) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders(request, env))) {
    headers.set(key, value);
  }
  return new Response(response.body, { status: response.status, headers });
}

function makeId() {
  return crypto.randomUUID();
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function isValidEmail(value) {
  return typeof value === "string" &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function cleanString(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function nowInSouthAfrica() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value &&
    value >= nowInSouthAfrica();
}

function parseTime(value) {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  if (minutes !== 0 && minutes !== 30) return null;
  return hours * 60 + minutes;
}

function buildFrontendUrl(env, path, params = {}) {
  const url = new URL(path, env.FRONTEND_ORIGIN);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.toString();
}

async function createCheckout(request, env) {
  if (!env.YOCO_SECRET_KEY) {
    return json({ error: "Online payments are not configured yet." }, 503);
  }
  if (!env.DB) return json({ error: "Booking storage is not configured yet." }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Please submit a valid booking request." }, 400);
  }

  const customerName = cleanString(body.customerName, 100);
  const customerEmail = cleanString(body.customerEmail, 254).toLowerCase();
  const guestNote = cleanString(body.guestNote, 500);
  const serviceId = cleanString(body.serviceId, 80);
  const paymentOption = body.paymentOption;
  const bookingDate = body.bookingDate;
  const bookingTime = body.bookingTime;

  if (customerName.length < 2 || !isValidEmail(customerEmail)) {
    return json({ error: "Enter your name and a valid email address." }, 400);
  }
  if (!Object.hasOwn(CATALOG, serviceId)) {
    return json({ error: "Please choose a valid treatment or spa package." }, 400);
  }
  if (!["deposit", "full"].includes(paymentOption)) {
    return json({ error: "Choose either a deposit or full payment." }, 400);
  }
  if (body.privacyAccepted !== true) {
    return json({ error: "Please confirm the booking privacy notice before continuing." }, 400);
  }
  if (!isValidDate(bookingDate)) {
    return json({ error: "Choose a valid date that is not in the past." }, 400);
  }

  const startMinute = parseTime(bookingTime);
  if (startMinute === null) {
    return json({ error: "Choose a start time in 30-minute increments." }, 400);
  }

  const service = CATALOG[serviceId];
  const endMinute = startMinute + service.duration;
  if (startMinute < OPEN_MINUTE || endMinute > CLOSE_MINUTE) {
    return json({ error: "That treatment does not fit within the spa's current 09:00–18:00 sample hours. Please choose another time." }, 400);
  }

  const depositPercent = Number.parseInt(env.DEPOSIT_PERCENT || "30", 10);
  if (!Number.isInteger(depositPercent) || depositPercent < 1 || depositPercent > 99) {
    return json({ error: "The deposit percentage is not configured correctly." }, 500);
  }

  const totalAmount = service.price;
  const amountDue = paymentOption === "full"
    ? totalAmount
    : Math.ceil((totalAmount * depositPercent) / 100);

  const bookingId = makeId();
  const accessToken = randomToken();
  const accessTokenHash = await sha256(accessToken);
  const createdAt = new Date();
  const checkoutExpiresAt = new Date(createdAt.getTime() + CHECKOUT_TTL_MINUTES * 60_000);
  const holdExpiresAt = new Date(createdAt.getTime() + HOLD_TTL_MINUTES * 60_000);
  const nowIso = createdAt.toISOString();
  const checkoutExpiresIso = checkoutExpiresAt.toISOString();
  const holdExpiresIso = holdExpiresAt.toISOString();

  // Release stale holds before trying to reserve this time interval.
  await env.DB.prepare(
    "UPDATE bookings SET status = 'expired' WHERE status = 'pending_payment' AND expires_at <= ?",
  ).bind(nowIso).run();

  // One conditional insert prevents two customers from reserving overlapping time slots.
  const inserted = await env.DB.prepare(`
    INSERT INTO bookings (
      id, access_token_hash, customer_name, customer_email, guest_note, privacy_notice_accepted,
      service_id, service_name, duration_minutes, payment_option,
      total_amount_cents, amount_due_cents, currency,
      booking_date, booking_time, start_minute, end_minute,
      status, created_at, expires_at
    )
    SELECT ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 'ZAR', ?, ?, ?, ?, 'pending_payment', ?, ?
    WHERE NOT EXISTS (
      SELECT 1 FROM bookings
      WHERE booking_date = ?
        AND status IN ('confirmed', 'pending_payment')
        AND (status = 'confirmed' OR expires_at > ?)
        AND start_minute < ?
        AND end_minute > ?
    )
  `).bind(
    bookingId, accessTokenHash, customerName, customerEmail, guestNote,
    serviceId, service.name, service.duration, paymentOption,
    totalAmount, amountDue, bookingDate, bookingTime, startMinute, endMinute,
    nowIso, holdExpiresIso,
    bookingDate, nowIso, endMinute, startMinute,
  ).run();

  if (!inserted.meta || inserted.meta.changes !== 1) {
    return json({
      error: "That time is no longer available. Please choose another time.",
      code: "SLOT_UNAVAILABLE",
    }, 409);
  }

  const yocoPayload = {
    amount: amountDue,
    currency: "ZAR",
    successUrl: buildFrontendUrl(env, "/", { booking: bookingId, payment: "return" }),
    cancelUrl: buildFrontendUrl(env, "/", { booking: bookingId, payment: "cancelled" }),
    failureUrl: buildFrontendUrl(env, "/", { booking: bookingId, payment: "failed" }),
    clientReferenceId: bookingId,
    metadata: { bookingId, serviceId, paymentOption },
    expiresAt: checkoutExpiresIso,
  };

  try {
    const yocoResponse = await fetch("https://payments.yoco.com/api/checkouts", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.YOCO_SECRET_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": bookingId,
      },
      body: JSON.stringify(yocoPayload),
    });

    const checkout = await yocoResponse.json().catch(() => ({}));
    if (!yocoResponse.ok || !checkout.id || !checkout.redirectUrl) {
      await env.DB.prepare(
        "UPDATE bookings SET status = 'payment_failed' WHERE id = ? AND status = 'pending_payment'",
      ).bind(bookingId).run();
      return json({ error: "Yoco could not create the checkout. Please try again." }, 502);
    }

    await env.DB.prepare(
      "UPDATE bookings SET yoco_checkout_id = ?, payment_mode = ? WHERE id = ?",
    ).bind(checkout.id, checkout.processingMode || "unknown", bookingId).run();

    return json({
      bookingId,
      accessToken,
      redirectUrl: checkout.redirectUrl,
      amountDueCents: amountDue,
      totalAmountCents: totalAmount,
      paymentOption,
      currency: "ZAR",
    });
  } catch (error) {
    await env.DB.prepare(
      "UPDATE bookings SET status = 'payment_failed' WHERE id = ? AND status = 'pending_payment'",
    ).bind(bookingId).run();
    return json({ error: "We could not connect to the payment provider. Please try again." }, 502);
  }
}

async function getBookingStatus(request, env, bookingId) {
  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token || token.length > 128) return json({ error: "Booking access token is required." }, 401);

  const tokenHash = await sha256(token);
  const booking = await env.DB.prepare(`
    SELECT id, access_token_hash, status, service_name, booking_date, booking_time,
           payment_option, total_amount_cents, amount_due_cents, currency, confirmed_at, expires_at
    FROM bookings WHERE id = ?
  `).bind(bookingId).first();

  if (!booking || booking.access_token_hash !== tokenHash) {
    return json({ error: "This booking could not be found." }, 404);
  }

  if (booking.status === "pending_payment" && Date.parse(booking.expires_at || "") < Date.now()) {
    await env.DB.prepare(
      "UPDATE bookings SET status = 'expired' WHERE id = ? AND status = 'pending_payment'",
    ).bind(bookingId).run();
    booking.status = "expired";
  }

  return json({
    bookingId: booking.id,
    status: booking.status,
    serviceName: booking.service_name,
    bookingDate: booking.booking_date,
    bookingTime: booking.booking_time,
    paymentOption: booking.payment_option,
    totalAmountCents: booking.total_amount_cents,
    amountPaidCents: booking.amount_due_cents,
    balanceDueCents: Math.max(0, booking.total_amount_cents - booking.amount_due_cents),
    currency: booking.currency,
    confirmedAt: booking.confirmed_at,
  });
}


async function cancelBooking(request, env, bookingId) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid cancellation request." }, 400);
  }
  const token = typeof body.accessToken === "string" ? body.accessToken : "";
  if (!token || token.length > 128) return json({ error: "Booking access token is required." }, 401);

  const tokenHash = await sha256(token);
  const updated = await env.DB.prepare(`
    UPDATE bookings SET status = 'expired'
    WHERE id = ? AND access_token_hash = ? AND status = 'pending_payment'
  `).bind(bookingId, tokenHash).run();

  if (updated.meta?.changes === 1) return json({ status: "expired" });

  const current = await env.DB.prepare(
    "SELECT status FROM bookings WHERE id = ? AND access_token_hash = ?",
  ).bind(bookingId, tokenHash).first();

  if (!current) return json({ error: "This booking could not be found." }, 404);
  return json({ status: current.status });
}

function base64ToBytes(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  let result = 0;
  for (let i = 0; i < left.length; i += 1) {
    result |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return result === 0;
}

async function verifyYocoSignature(request, rawBody, secret) {
  const eventId = request.headers.get("webhook-id");
  const timestamp = request.headers.get("webhook-timestamp");
  const signatureHeader = request.headers.get("webhook-signature");
  if (!eventId || !timestamp || !signatureHeader || !secret.startsWith("whsec_")) return false;

  const timestampSeconds = Number(timestamp);
  if (!Number.isFinite(timestampSeconds) || Math.abs(Date.now() / 1000 - timestampSeconds) > 180) {
    return false;
  }

  let secretBytes;
  try {
    secretBytes = base64ToBytes(secret.slice("whsec_".length));
  } catch {
    return false;
  }

  const signedContent = `${eventId}.${timestamp}.${rawBody}`;
  const key = await crypto.subtle.importKey(
    "raw",
    secretBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signedContent));
  const expected = btoa(String.fromCharCode(...new Uint8Array(digest)));

  return signatureHeader.split(" ").some((part) => {
    const [version, signature] = part.split(",", 2);
    return version === "v1" && signature && constantTimeEqual(signature, expected);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

async function sendEmail(env, to, subject, html) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM || !to) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, html }),
    });
  } catch {
    // Payment/booking confirmation is persisted independently of email delivery.
  }
}

async function sendBookingConfirmation(env, booking) {
  const safeName = escapeHtml(booking.customer_name);
  const safeService = escapeHtml(booking.service_name);
  const safeDate = escapeHtml(booking.booking_date);
  const safeTime = escapeHtml(booking.booking_time);
  const paid = (booking.amount_due_cents / 100).toFixed(2);
  const total = (booking.total_amount_cents / 100).toFixed(2);
  const balance = Math.max(0, booking.total_amount_cents - booking.amount_due_cents) / 100;
  const balanceText = balance > 0
    ? `<p>Remaining balance to settle at the spa: <strong>R${balance.toFixed(2)}</strong></p>`
    : "<p>Your treatment has been paid in full.</p>";

  const customerHtml = `
    <div style="font-family:Arial,sans-serif;color:#26342b;line-height:1.6">
      <h1 style="font-family:Georgia,serif;font-weight:400">Your SŌMA visit is confirmed.</h1>
      <p>Hello ${safeName},</p>
      <p>We have received your payment and confirmed your spa booking.</p>
      <p><strong>${safeService}</strong><br />${safeDate} at ${safeTime} (South Africa time)</p>
      <p>Payment received: <strong>R${paid}</strong> of R${total}</p>
      ${balanceText}
      <p>We look forward to welcoming you.</p>
      <p>SŌMA Beauty Spa</p>
    </div>`;

  await sendEmail(env, booking.customer_email, "Your SŌMA spa booking is confirmed", customerHtml);

  if (env.ADMIN_EMAIL) {
    const adminHtml = `
      <div style="font-family:Arial,sans-serif;line-height:1.6">
        <h2>New confirmed SŌMA booking</h2>
        <p>${safeName} · ${escapeHtml(booking.customer_email)}</p>
        <p>${safeService} · ${safeDate} at ${safeTime}</p>
        <p>Payment received: R${paid} · Total: R${total} · Balance: R${balance.toFixed(2)}</p>
        <p>Booking reference: ${escapeHtml(booking.id)}</p>
      </div>`;
    await sendEmail(env, env.ADMIN_EMAIL, "New confirmed SŌMA spa booking", adminHtml);
  }
}

async function handleYocoWebhook(request, env, ctx) {
  if (!env.YOCO_SECRET_KEY || !env.YOCO_WEBHOOK_SECRET || !env.DB) {
    return json({ error: "Webhook is not configured." }, 503);
  }

  const rawBody = await request.text();
  const valid = await verifyYocoSignature(request, rawBody, env.YOCO_WEBHOOK_SECRET);
  if (!valid) return json({ error: "Invalid webhook signature." }, 401);

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid webhook payload." }, 400);
  }

  if (!event.id || !event.type) return json({ error: "Missing event identity." }, 400);

  const alreadySeen = await env.DB.prepare(
    "SELECT event_id FROM yoco_webhook_events WHERE event_id = ?",
  ).bind(event.id).first();
  if (alreadySeen) return json({ received: true, duplicate: true });

  if (event.type === "payment.succeeded") {
    const checkoutId = event.payload?.metadata?.checkoutId;
    if (!checkoutId) {
      await rememberWebhook(env, event);
      return json({ received: true, ignored: true });
    }

    const booking = await env.DB.prepare(
      "SELECT * FROM bookings WHERE yoco_checkout_id = ?",
    ).bind(checkoutId).first();

    if (!booking) {
      await rememberWebhook(env, event);
      return json({ received: true, ignored: true });
    }

    // Verify the checkout directly with Yoco as well as validating the signed webhook.
    const yocoResponse = await fetch(
      `https://payments.yoco.com/api/checkouts/${encodeURIComponent(checkoutId)}`,
      { headers: { "Authorization": `Bearer ${env.YOCO_SECRET_KEY}` } },
    );
    const checkout = await yocoResponse.json().catch(() => ({}));

    const amountMatches = checkout.amount === booking.amount_due_cents &&
      event.payload?.amount === booking.amount_due_cents;
    const completed = checkout.id === checkoutId &&
      checkout.status === "completed" &&
      checkout.currency === "ZAR" &&
      event.payload?.currency === "ZAR" &&
      amountMatches;

    if (!yocoResponse.ok || !completed) {
      return json({ error: "Payment verification did not match the booking." }, 409);
    }

    // A late payment may arrive after an expiry event released the slot.
    const updated = await env.DB.prepare(`
      UPDATE bookings
      SET status = 'confirmed', yoco_payment_id = ?, confirmed_at = ?
      WHERE id = ?
        AND status IN ('pending_payment', 'expired', 'payment_failed')
        AND NOT EXISTS (
          SELECT 1 FROM bookings other
          WHERE other.id != bookings.id
            AND other.booking_date = bookings.booking_date
            AND other.status = 'confirmed'
            AND other.start_minute < bookings.end_minute
            AND other.end_minute > bookings.start_minute
        )
    `).bind(checkout.paymentId || event.payload.id, new Date().toISOString(), booking.id).run();

    if (updated.meta?.changes === 1) {
      const confirmedBooking = await env.DB.prepare(
        "SELECT * FROM bookings WHERE id = ?",
      ).bind(booking.id).first();
      ctx.waitUntil(sendBookingConfirmation(env, confirmedBooking));
    } else {
      const current = await env.DB.prepare(
        "SELECT status FROM bookings WHERE id = ?",
      ).bind(booking.id).first();

      if (current?.status !== "confirmed") {
        await env.DB.prepare(
          "UPDATE bookings SET status = 'payment_received_conflict', yoco_payment_id = ? WHERE id = ?",
        ).bind(checkout.paymentId || event.payload.id, booking.id).run();
        ctx.waitUntil(sendPaymentConflictNotice(env, booking));
      }
    }
  } else if (event.type === "payment.failed") {
    const checkoutId = event.payload?.metadata?.checkoutId;
    if (checkoutId) {
      await env.DB.prepare(
        "UPDATE bookings SET status = 'payment_failed' WHERE yoco_checkout_id = ? AND status = 'pending_payment'",
      ).bind(checkoutId).run();
    }
  } else if (event.type === "checkout.expired") {
    const checkoutId = event.payload?.id;
    if (checkoutId) {
      await env.DB.prepare(
        "UPDATE bookings SET status = 'expired' WHERE yoco_checkout_id = ? AND status = 'pending_payment'",
      ).bind(checkoutId).run();
    }
  }

  await rememberWebhook(env, event);
  return json({ received: true });
}

async function sendPaymentConflictNotice(env, booking) {
  const customerHtml = `
    <div style="font-family:Arial,sans-serif;line-height:1.6">
      <h2>We received your SŌMA payment.</h2>
      <p>Hello ${escapeHtml(booking.customer_name)},</p>
      <p>Your payment was received, but the selected appointment time needs manual attention. Please contact the spa before travelling. We will contact you to confirm an alternative time or arrange the next step.</p>
      <p>SŌMA Beauty Spa · Booking reference ${escapeHtml(booking.id)}</p>
    </div>`;
  await sendEmail(env, booking.customer_email, "SŌMA payment received — appointment needs attention", customerHtml);

  if (env.ADMIN_EMAIL) {
    await sendEmail(
      env,
      env.ADMIN_EMAIL,
      "Action required: SŌMA payment received for a conflicting slot",
      `<p>Booking ${escapeHtml(booking.id)} was paid after its time slot had been released. Contact ${escapeHtml(booking.customer_name)} at ${escapeHtml(booking.customer_email)}.</p>`,
    );
  }
}

async function rememberWebhook(env, event) {
  await env.DB.prepare(
    "INSERT OR IGNORE INTO yoco_webhook_events (event_id, event_type, received_at) VALUES (?, ?, ?)",
  ).bind(event.id, event.type, new Date().toISOString()).run();
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const headers = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    let response;
    if (url.pathname === "/api/health" && request.method === "GET") {
      response = json({ ok: true, service: "soma-spa-api" });
    } else if (url.pathname === "/api/bookings/checkout" && request.method === "POST") {
      response = await createCheckout(request, env);
    } else if (url.pathname.startsWith("/api/bookings/") &&
      url.pathname.endsWith("/status") && request.method === "GET") {
      const match = url.pathname.match(/^\/api\/bookings\/([0-9a-f-]+)\/status$/i);
      response = match
        ? await getBookingStatus(request, env, match[1])
        : json({ error: "Invalid booking reference." }, 400);
    } else if (url.pathname.startsWith("/api/bookings/") &&
      url.pathname.endsWith("/cancel") && request.method === "POST") {
      const match = url.pathname.match(/^\/api\/bookings\/([0-9a-f-]+)\/cancel$/i);
      response = match
        ? await cancelBooking(request, env, match[1])
        : json({ error: "Invalid booking reference." }, 400);
    } else if (url.pathname === "/api/webhooks/yoco" && request.method === "POST") {
      response = await handleYocoWebhook(request, env, ctx);
    } else {
      response = json({ error: "Not found." }, 404);
    }

    return withCors(response, request, env);
  },
};
