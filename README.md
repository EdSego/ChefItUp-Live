# Chef it up!

React + Vite recipe browser with favorites and a cooking assistant. The frontend is deployed to GitHub Pages; the assistant runs separately in a Cloudflare Worker. The NRP API key never enters the browser build.

## Development

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
```

Without assistant configuration, recipes and favorites work normally and Talk to Chef shows an unavailable notice. The app does not return fake AI answers.

## Connect Talk to Chef

1. Confirm your project is eligible for NRP and that your namespace permits this public use. NRP is for nonprofit, noncommercial research and education, with no per-token billing. A commercial deployment needs a provider whose terms allow it. See [NRP access](https://nrp.ai/llms/) and [fair use](https://nrp.ai/documentation/userdocs/ai/llm-managed/fair-use/).
2. Create a Cloudflare account and a Turnstile widget. Allow your GitHub Pages hostname (for example `your-name.github.io`) and any custom frontend hostname. Copy the public site key and keep the secret key private. Turnstile tokens are verified server-side against both the hostname and the `chef-chat` action.
3. Edit `worker/wrangler.toml`: set `ALLOWED_ORIGINS` to the exact frontend origin, without its repository path or trailing slash. Use comma-separated origins if needed. Set `CHEF_ENABLED = "true"` when ready. Keep `NRP_MODEL = "qwen3-small"` initially; verify that model is available to your account. Changing models may require changing the thinking/JSON options in `worker/index.js`.
4. From the repository root, authenticate and store secrets using Wrangler's interactive prompts:

   ```sh
   npx wrangler login
   npx wrangler secret put NRP_API_KEY --config worker/wrangler.toml
   npx wrangler secret put TURNSTILE_SECRET_KEY --config worker/wrangler.toml
   npx wrangler deploy --config worker/wrangler.toml
   ```

   Do not paste secrets into files committed to Git, command arguments, GitHub Pages settings, or any `VITE_` variable. Use a currently supported Wrangler v4 release. If first-time secret creation prompts to create the Worker, accept that creation before deploying the final code and Durable Object migration.

5. In GitHub repository **Settings → Secrets and variables → Actions → Variables**, add these two public repository variables:

   | Variable | Value |
   | --- | --- |
   | `VITE_CHEF_API_URL` | `https://chef-it-up-assistant.YOUR-SUBDOMAIN.workers.dev/chat` |
   | `VITE_TURNSTILE_SITE_KEY` | Your public Turnstile site key |

   The Pages workflow passes only these public values into Vite. Rerun the Pages workflow after changing them.

6. For local frontend use, copy `.env.example` to `.env.local` and set those same public values. Restart Vite. To run the backend locally, copy `worker/.dev.vars.example` to `worker/.dev.vars`, then run `npx wrangler dev --config worker/wrangler.toml`. Add `http://localhost:5173` to `ALLOWED_ORIGINS` for local testing and configure a suitable Turnstile development widget/test keys. The Worker requires an IP header; for local test requests set `CF-Connecting-IP` to a test IP. Never use Turnstile test secrets in production. See [Turnstile testing](https://developers.cloudflare.com/turnstile/troubleshooting/testing/).

## How the assistant works

- The browser sends at most seven recent messages to `/chat`; the server validates roles, message lengths, body size, origin, and bot verification before requesting a model answer.
- The server calls `https://ellm.nrp-nautilus.io/v1/chat/completions` using a secret bearer token, fixes the model, disables Qwen thinking, and caps output at 700 tokens. It validates the model's JSON response and never forwards provider errors or credentials. There are no automatic model retries.
- Substitutions and cooking explanations appear as plain text. For recipe requests, the model extracts ingredient, cuisine, and exclusion filters. The frontend ranks its own recipe collection and shows up to six actual recipes with existing favorite controls. Partial ingredient matches show their match counts and other ingredients to check. Model-generated recipe names or URLs are not used as search results.
- Cuisine is inferred using keyword hints because the catalog has no cuisine metadata. Exclusions use text matching and model interpretation; they cannot guarantee vegetarian, vegan, allergy, or other dietary suitability. Check full ingredient lists and product labels. Better cuisine/dietary metadata would improve accuracy.
- Conversation text lives in React memory, is lost when leaving Talk to Chef or refreshing, and is sent to NRP on submission. This code does not log prompts or persist chats. That does not establish the provider's retention practices. Rate counters persist in Cloudflare; visitor IDs are salted hashes of IPs that change daily. Provider prefix caching is salted per visitor. Visitors sharing an IP share a quota.

## Public usage limits

One SQLite-backed Durable Object enforces limits across all Worker instances: **300 model requests per UTC day**, **30 per IP per UTC day**, **5 per IP per minute**, and **4 concurrent requests**. Failed model attempts count toward the quota. Slots expire after 60 seconds if release fails; the provider request times out after 45 seconds. Counts are independent of the browser and survive Worker restarts. `MAX_DAILY_REQUESTS` controls the global cap. `CHEF_ENABLED = "false"` disables model access after redeployment. CORS is an additional browser control, not authentication; Turnstile and server-side quotas protect the public endpoint.

Cloudflare Workers/Durable Objects and NRP have their own limits and availability constraints. Review [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and NRP fair use before increasing traffic. A Cloudflare request allowance does not imply equivalent NRP model capacity. The backend deliberately has no generic proxy endpoint, client-selected model, arbitrary URL fetching, or client-supplied system prompt.

## Deployment verification

After adding real configuration, verify a substitution, an ingredient/cuisine search, a follow-up question, favorite toggling, expired verification, and quota errors in the deployed site. Inspect browser network traffic and built files to confirm the NRP key is absent. The automated tests cover matching and backend validation/abuse protections with mocked services; they do not certify live NRP model compatibility, answer quality, Turnstile configuration, or Cloudflare deployment. Evaluate the model on representative cooking questions before public launch.
