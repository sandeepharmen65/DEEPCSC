# Optional WhatsApp request follow-up

The website keeps customer requests and uploaded documents in the customer account. After a request is saved, the customer may explicitly agree to share only their profile name, mobile number and selected service with Punjab CSC on WhatsApp. Request notes, identity details, application numbers and uploaded files are never included.

The Edge Function sends nothing unless all of these are configured:

1. Apply the `website_customer_request_alert_dispatches` migration.
2. Deploy `notify-consented-application`.
3. In Meta WhatsApp Manager, create and get approval for a Utility template with three body placeholders in this exact order: customer name (`{{1}}`), customer mobile (`{{2}}`), selected service (`{{3}}`). Example wording: `Punjab CSC: {{1}} agreed to share this request for {{3}}. Contact number: {{2}}. This summary was sent with the customer's consent.`
4. Set the Supabase Edge Function secret `WHATSAPP_REQUEST_TEMPLATE` to the approved template name and `WHATSAPP_REQUEST_TEMPLATE_LANGUAGE` to its exact language code (for example `en_US`). Existing server-only WhatsApp secrets must also be configured: `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ALERT_TO` (the fixed owner destination), and `WHATSAPP_GRAPH_VERSION`.

Never put WhatsApp access tokens or Supabase service keys in website JavaScript, `.env` files committed to Git, or chat messages. If the template or secrets are missing, the function returns a non-delivery response and leaves the request on the website. The private dispatch ledger stores consent and delivery state only, not customer content.
