const apiKey = process.env.YOCO_SECRET_KEY;
const webhookUrl = process.env.YOCO_WEBHOOK_URL;

if (!apiKey || !webhookUrl) {
  console.error("Set YOCO_SECRET_KEY and YOCO_WEBHOOK_URL before running this script.");
  process.exit(1);
}

const response = await fetch("https://payments.yoco.com/api/webhooks", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    name: "SOMA Beauty Spa bookings",
    url: webhookUrl,
    events: ["payment.succeeded", "payment.failed", "checkout.expired"],
  }),
});

const result = await response.json().catch(() => ({}));

if (!response.ok) {
  console.error("Yoco webhook registration failed:", result);
  process.exit(1);
}

console.log("Webhook registered.");
console.log("Webhook ID:", result.id || "(see Yoco response)");
console.log("IMPORTANT: Copy the webhook secret now and save it as the Cloudflare Worker secret YOCO_WEBHOOK_SECRET.");
console.log(JSON.stringify(result, null, 2));
