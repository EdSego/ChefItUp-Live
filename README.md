# Chef it up!

Chef it up! is a recipe discovery web application built strictly as a **school project**. It helps users explore recipes, save their favorites, and ask an AI cooking assistant for ingredient substitutions and meal ideas based on what they have available.

**This project is noncommercial and intended only for coursework, learning, and educational demonstrations. It is not operated as a commercial product or a revenue-generating service.** The public deployment lets classmates, instructors, and other visitors try the school project.

[View the application](https://edsego.github.io/ChefItUp-Live/) · [GitHub repository](https://github.com/EdSego/ChefItUp-Live)

## Project overview

The goal is to make deciding what to cook easier. Users can browse the recipe collection, search by a recipe name or ingredient, open cooking instructions, and keep a personal list of favorites in their browser.

The **Talk to Chef** assistant adds a conversational way to find meal ideas and ask cooking questions. For example:

- “I have chicken and tomatoes, and I’m craving Italian. What can I cook?”
- “What can I substitute for sour cream in a sauce?”
- “Find vegetarian recipes with chickpeas and spinach.”

The frontend runs on GitHub Pages. A separate Cloudflare Worker handles AI requests and keeps the NRP API key on the server. NRP already hosts the model; this repository does not train or host model weights.

## Project specifications

### Application features

| Feature | Current implementation |
| --- | --- |
| Recipe collection | 13,472 recipe entries stored in the repository |
| Home search | Case-insensitive substring search across recipe names and individual ingredient entries |
| Recipe browsing | Paginated grid with 24 recipes per page |
| Recipe details | Image, name, description, ingredients, and step-by-step instructions |
| Favorites | Add or remove recipes; saved in the current browser using `localStorage` |
| Cooking assistant | Ingredient substitutions, cooking explanations, and conversational recipe discovery |
| Ingredient matching | Ranks recipes by requested ingredients matched, then matches in recipe titles, then the number of remaining ingredients |
| Recipe recommendations | Up to six recipes from the existing collection, with match counts and additional ingredients to check |
| Cuisine matching | Keyword hints for Italian, Mexican, Indian, Japanese, Thai, Chinese, Greek, and French requests; other cuisines use text matching |
| Ingredient exclusions | Filters out matching ingredient text based on the assistant's interpretation of a request |
| Chat controls | Example prompts, loading and error states, and a New chat button |
| Responsive layout | Desktop, tablet, and mobile layouts |
| Accessibility features | Labeled controls, keyboard focus styles, expandable recipe details, and live chat announcements |
| Visitor access | Public interface without an application account; chat requires bot verification |

Cuisine and dietary matching are estimates, not verified recipe classifications. Partial ingredient matches are shown with their match counts; a recommendation does not mean the user already has everything needed.

### Technical stack

| Component | Technology or configuration |
| --- | --- |
| Frontend | React 19 and React DOM 19 |
| Language and styling | JavaScript with JSX, HTML, and CSS |
| Build tool | Vite 8 with the React plugin |
| Development runtime | Node.js 24 and npm; the Pages workflow also uses Node.js 24 |
| Frontend hosting | GitHub Pages, deployed through GitHub Actions |
| Frontend base path | `/ChefItUp-Live/`, configured in `vite.config.js` |
| AI backend | Cloudflare Worker using the Fetch API |
| AI provider | NRP's OpenAI-compatible API |
| Configured model | `qwen3-small`, selected on the server through `NRP_MODEL` |
| Provider endpoint | `https://ellm.nrp-nautilus.io/v1/chat/completions` |
| Bot protection | Cloudflare Turnstile with server-side token verification |
| Shared quota storage | SQLite-backed Cloudflare Durable Object class `ChefQuota` |
| Testing | Node.js test runner |
| Code checks | ESLint, including React Hooks rules |

Exact installed package versions are recorded in `package-lock.json`. Wrangler is used separately to develop and deploy the Worker.

### Assistant API and limits

The frontend sends JSON to `POST /chat`. The request contains recent `user` and `assistant` messages plus a Turnstile token. Successful responses contain a plain-text `reply` and either recipe search filters or `search: null`.

| Setting | Current value |
| --- | --- |
| User message length | Up to 1,000 characters |
| Conversation context | Up to seven recent messages sent per request |
| Total context text | Up to 8,000 characters across those messages |
| Individual history message | Up to 2,500 characters |
| Request body | Up to 16,000 bytes |
| Recipe filter arrays | Up to 16 ingredient terms and 16 exclusion terms, each up to 60 characters |
| Cuisine filter | Up to 60 characters |
| Model output budget | 700 tokens |
| Model temperature | `0.4` |
| Model thinking and streaming | Both disabled for the configured Qwen model |
| Provider request timeout | 45 seconds |
| Turnstile verification timeout | 8 seconds |
| Global daily quota | 300 admitted model requests per UTC day, configurable with `MAX_DAILY_REQUESTS` |
| Per-IP daily quota | 30 admitted model requests per UTC day |
| Per-IP minute quota | Five admitted model requests per fixed clock minute |
| Concurrent model requests | Four across the application |
| Concurrency lease | Expires after 60 seconds if it cannot be released normally |

Admitted requests that later fail at the provider still count toward the quota. Visitors sharing an IP address share its quota. The Durable Object enforces these limits across Worker instances and retains counters across Worker restarts. NRP and Cloudflare also enforce their own service limits.

## Run the frontend locally

### 1. Install the prerequisites

Install **Node.js 24**, npm, and Git. AI credentials are optional for frontend development: browsing, search, recipe details, and favorites work without them.

### 2. Clone the repository and install dependencies

```bash
git clone https://github.com/EdSego/ChefItUp-Live.git
cd ChefItUp-Live
npm ci
```

If you already have the repository, open its root directory and run `npm ci`. This installs the dependencies recorded in the lockfile.

### 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:5173/ChefItUp-Live/](http://localhost:5173/ChefItUp-Live/). Vite prints the actual address in the terminal and may choose another port if 5173 is occupied. Saved source changes update the development page automatically.

Without the optional assistant environment variables, Talk to Chef displays a connection notice while the rest of the app remains usable.

### 4. Build the production frontend

```bash
npm run build
```

Vite writes the production HTML, JavaScript, CSS, and public assets to `dist/`. The output uses the `/ChefItUp-Live/` base path. This command builds the frontend; it does not deploy the Cloudflare Worker.

### 5. Preview the production build locally

```bash
npm run preview
```

Open [http://localhost:4173/ChefItUp-Live/](http://localhost:4173/ChefItUp-Live/), or the address printed in the terminal. Run the build command before starting the preview. Serve the output through the preview server rather than opening `dist/index.html` directly.

### Available commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked dependency versions |
| `npm run dev` | Start the frontend development server |
| `npm run build` | Build the frontend into `dist/` |
| `npm run preview` | Serve the production frontend build locally |
| `npm run lint` | Check JavaScript and React code with ESLint |
| `npm test` | Run recipe matching and Worker validation/quota tests |

## Optional: connect the assistant during frontend development

Copy the public configuration template:

```bash
cp .env.example .env.local
```

Set the values in `.env.local`:

```dotenv
VITE_CHEF_API_URL=https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/chat
VITE_TURNSTILE_SITE_KEY=YOUR_PUBLIC_TURNSTILE_SITE_KEY
```

Both values are public and are included in the browser build. Restart Vite after changing them. Never put an NRP API key or Turnstile secret in a `VITE_` variable.

The API URL must point to a configured Worker that allows the frontend's origin. A local development page normally uses `http://localhost:5173`; a production preview normally uses `http://localhost:4173`. The Worker must allow the origin actually used, and the Turnstile widget must allow the frontend hostname. The checked-in production configuration allows `https://edsego.github.io`, so copying the production URL alone does not enable chat from localhost. Prefer a separate development Worker and Turnstile widget for local AI testing.

To work on the backend locally, copy `worker/.dev.vars.example` to `worker/.dev.vars`, enter development credentials there, and run:

```bash
npx wrangler@4 dev --config worker/wrangler.toml --var ALLOWED_ORIGINS:http://localhost:5173
```

Point the local frontend to `http://localhost:8787/chat`. Use a development widget configured for localhost and its matching secret. The backend also checks Turnstile's returned hostname and the `chef-chat` action, so dummy test keys are not a complete replacement without a separate test setup. Requests must provide a `CF-Connecting-IP` header; direct local API tests should supply a test IP. `.env.local` and `.dev.vars` are ignored by Git.

## Deployment and assistant setup

### Educational NRP access

NRP use must remain within the project's approved educational access and the [NRP Fair Use Policy](https://nrp.ai/documentation/userdocs/ai/llm-managed/fair-use/), which requires nonprofit, noncommercial use. Public availability of this school demonstration does not remove those requirements.

### Configure Turnstile and the Worker

1. Create a Cloudflare Turnstile widget. For the current GitHub Pages deployment, allow `edsego.github.io` as a hostname, without `https://` or `/ChefItUp-Live/`. Use Managed mode and the Rest of World region to match the integration. Keep its secret key private. See [Turnstile setup](https://developers.cloudflare.com/turnstile/get-started/).
2. Review `worker/wrangler.toml`. `ALLOWED_ORIGINS` must contain the exact frontend origin, including its scheme but excluding any repository path or trailing slash. Multiple origins can be comma-separated. `CHEF_ENABLED = "true"` enables AI access; set it to `"false"` and redeploy to disable access. Review `NRP_MODEL` and `MAX_DAILY_REQUESTS` before changing them.
3. From the repository root, authenticate and store the two secrets through Wrangler's interactive prompts:

   ```bash
   npx wrangler@4 login
   npx wrangler@4 secret put NRP_API_KEY --config worker/wrangler.toml
   npx wrangler@4 secret put TURNSTILE_SECRET_KEY --config worker/wrangler.toml
   npx wrangler@4 deploy --config worker/wrangler.toml
   ```

   If first-time secret creation asks to create the Worker, accept that creation and then deploy the complete code and Durable Object migration. Deploying this configuration creates the `CHEF_QUOTA` binding. Changing models may require adjusting the model's JSON or thinking options in `worker/index.js`. See [Wrangler commands](https://developers.cloudflare.com/workers/wrangler/commands/workers/).

### Configure GitHub Pages

In the GitHub repository, open **Settings → Secrets and variables → Actions → Variables** and add these public repository variables:

| Variable | Value for this deployment |
| --- | --- |
| `VITE_CHEF_API_URL` | `https://chef-it-up-assistant.perryboi125.workers.dev/chat` |
| `VITE_TURNSTILE_SITE_KEY` | The public site key from the configured Turnstile widget |

The Pages workflow passes these values to Vite at build time. Rebuild the site after changing them. In **Settings → Pages**, select **GitHub Actions** as the publishing source.

The workflow in `.github/workflows/deploy.yml` builds and deploys the frontend when changes reach `main`; it also supports manual runs. Pushing another branch does not automatically deploy it through the push trigger. The Worker is deployed separately with Wrangler, so a successful Pages deployment does not update the backend.

The Worker's public `workers.dev` route must be enabled. Its root URL is an API rather than a web page; visiting it directly can return an origin or method error. Test the assistant through Talk to Chef on an allowed frontend.

## How recipe recommendations work

1. The user submits a cooking question and completes Turnstile verification.
2. The Worker checks the origin, request format, message limits, verification token, and shared usage quota.
3. The Worker sends a fixed cooking prompt and recent conversation to NRP using its private API key.
4. For substitution or cooking questions, the model returns a plain-text explanation. For recipe discovery, it also returns ingredient, cuisine, and exclusion filters.
5. The frontend applies those filters to its recipe collection and displays existing recipe cards. The model does not receive the full recipe collection and does not supply the cards' recipe names, URLs, or instructions.

Matching normalizes case, accents, and a few ingredient variants, such as `tomatos` and `tomatoes`. It avoids counting a prepared stock as the corresponding available protein. These rules improve matching but do not provide a complete ingredient or dietary classification system.

## Data handling and security

- Favorites are stored in `localStorage` in the current browser. They do not sync between devices or accounts.
- Chat text stays in React memory and is cleared when the user leaves Talk to Chef, refreshes, or starts a new chat. Recent messages are sent to NRP when a question is submitted.
- Application code does not log prompts or store chat history on the backend. This does not establish Cloudflare's or NRP's own logging and retention practices.
- The quota store uses salted hashes of visitor IP addresses that change daily; it does not store raw IP addresses. The request IP is also supplied to Cloudflare during bot verification. Provider prefix caching is salted per visitor.
- The NRP API key and Turnstile secret are stored as Worker secrets. They must not appear in frontend variables, Git commits, public build files, or command arguments.
- The Worker validates Turnstile tokens server-side, including hostname and action, and enforces quotas independently of the browser. CORS is an additional browser restriction, not authentication.
- The server controls the model and system prompt, validates model responses, and returns generic provider errors. It does not expose an arbitrary proxy or let visitors choose provider URLs or models.

## Current limitations and verification

AI answers can be incorrect. Ingredient exclusions and cuisine hints cannot guarantee allergy, vegetarian, vegan, or other dietary suitability. Users should check full ingredient lists, product labels, and cooking instructions.

The catalog and images are shipped with the frontend, which makes the production build large. Recipe discovery uses the repository's collection rather than a live web search. AI availability depends on Turnstile, Cloudflare, NRP access, and current usage limits.

Automated tests cover recipe matching, request and response validation, origin checks, verification rejection, credential handling, quota enforcement, and concurrency slot release. They use mocked provider services and do not establish model answer quality or live account configuration. After deployment, check a substitution, an ingredient/cuisine search, a follow-up question, favorite toggling, and verification or quota errors.

## Project structure

```text
.github/workflows/deploy.yml   GitHub Pages build and deployment
.env.example                   Public frontend configuration template
src/
  App.jsx                      Main page navigation, home search, and favorites
  chefSearch.js                Assistant recipe filtering and ranking
  recipeSearch.js              Search helper functions with unit tests
  components/
    ChefChat.jsx               Conversation UI and Turnstile widget
    ChefChat.css               Chat styling
    Header.jsx                 Application navigation
    RecipeCard.jsx             Recipe details and favorite controls
    Teams.jsx                  Project team
  data/recipes.js              Recipe collection
public/assets/                 Recipe images and other static assets
worker/
  index.js                     Chat API and shared quota Durable Object
  wrangler.toml                Worker configuration and binding migration
  .dev.vars.example            Local backend secret template
  assistant.test.js            Backend validation and quota tests
tests/                         Recipe matching tests
```

## Project team

- [Edwin Segovia](https://github.com/EdSego) — Co-creator
- [Ryan Perry](https://github.com/Perryboi8) — Co-creator
