import { useEffect, useMemo, useRef, useState } from 'react';
import RecipeCard from './RecipeCard';
import { findChefRecipes } from '../chefSearch';
import './ChefChat.css';

const endpoint = import.meta.env.VITE_CHEF_API_URL;
const sitekey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const suggestions = [
  'I have chicken and tomatoes and I’m craving Italian. What can I cook?',
  'What can I substitute for sour cream in a sauce?',
  'Find vegetarian recipes with chickpeas and spinach.',
];
let turnstileScript;
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve();
  if (!turnstileScript) {
    turnstileScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => { script.remove(); turnstileScript = undefined; reject(new Error('Verification could not load. Please reload and try again.')); };
      document.head.appendChild(script);
    });
  }
  return turnstileScript;
}

function Verification({ onToken, resetKey }) {
  const container = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    let widget;
    loadTurnstile().then(() => {
      if (cancelled) return;
      widget = window.turnstile.render(container.current, {
        sitekey, action: 'chef-chat', theme: 'light', size: 'flexible',
        callback: (token) => { setError(''); onToken(token); },
        'expired-callback': () => onToken(''),
        'error-callback': () => { onToken(''); setError('Verification failed. Please reload and try again.'); },
      });
    }).catch((failure) => { if (!cancelled) setError(failure.message); });
    return () => { cancelled = true; if (widget !== undefined) window.turnstile.remove(widget); };
  }, [onToken, resetKey]);
  return <div><div ref={container} />{error && <p role="alert">{error}</p>}</div>;
}

export default function ChefChat({ recipes, favorites, onToggleFavorite }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [token, setToken] = useState('');
  const [resetKey, setResetKey] = useState(0);
  const controller = useRef(null);
  const end = useRef(null);
  const configured = Boolean(endpoint && sitekey);
  const conversation = useMemo(() => messages.map((message) => ({
    ...message,
    matches: message.search ? findChefRecipes(recipes, message.search) : [],
  })), [messages, recipes]);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy]);

  async function send(event) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy || !token || !configured) return;
    const history = [...messages, { role: 'user', content }];
    setBusy(true);
    setError('');
    controller.current = new AbortController();
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: controller.current.signal,
        body: JSON.stringify({
          messages: history.slice(-7).map(({ role, content, search }) => ({
            role, content: search ? `${content}\nRecipe filters: ${JSON.stringify(search)}` : content,
          })),
          turnstileToken: token,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Chef is unavailable. Please try again later.');
      if (typeof data.reply !== 'string') throw new Error('Chef returned an unexpected response. Please try again.');
      setMessages([...history, { role: 'assistant', content: data.reply, search: data.search }]);
      setDraft('');
    } catch (failure) {
      if (failure.name !== 'AbortError') setError(failure instanceof TypeError ? 'Could not reach Chef. Please check your connection and try again.' : failure.message);
    } finally {
      setBusy(false);
      setToken('');
      setResetKey((value) => value + 1);
    }
  }

  return (
    <section className="chef-chat" aria-labelledby="chef-title">
      <div className="chef-heading">
        <div><p className="eyebrow">A LITTLE HELP IN THE KITCHEN</p><h1 id="chef-title">Talk to Chef</h1>
          <p>Find something delicious with what you have, or discover an ingredient swap.</p></div>
        {messages.length > 0 && <button type="button" className="chef-clear" disabled={busy} onClick={() => { setMessages([]); setError(''); }}>New chat</button>}
      </div>
      {!configured && <p className="chef-notice" role="status">Chef is not connected yet. You can still explore recipes and save your favorites.</p>}
      <div className="chef-conversation" role="log" aria-label="Conversation with Chef" aria-live="polite" aria-relevant="additions" aria-busy={busy}>
        {messages.length === 0 && <div className="chef-welcome"><h2>What’s in your kitchen?</h2><p>Tell me your ingredients and what you’re craving. Include any dietary needs, too.</p>
          <div className="chef-suggestions">{suggestions.map((suggestion) => <button key={suggestion} type="button" disabled={!configured || busy} onClick={() => setDraft(suggestion)}>{suggestion}</button>)}</div></div>}
        {conversation.map((message, index) => {
          const { matches } = message;
          return <article className={`chef-message chef-message-${message.role}`} key={index}>
            <p className="chef-speaker">{message.role === 'user' ? 'You' : 'Chef'}</p><p className="chef-message-text">{message.content}</p>
            {message.search && <div className="chef-results"><h2>From our recipe collection</h2>
              {message.search.cuisine && <p>Cuisine matches are estimated from recipe names and ingredients.</p>}
              {message.search.exclude?.length > 0 && <p>Ingredient exclusions use text matching. Check every ingredient and product label for allergies.</p>}
              {matches.length === 0 ? <p>No matching recipes found. Try fewer ingredients or a different cuisine.</p> : <div className="recipes">{matches.map(({ recipe, matched, remaining, requestedCount }) => <div key={recipe.id}>
                {requestedCount > 0 && <p className="chef-match">Uses {matched.length} of {requestedCount} requested ingredients: {matched.join(', ')}.</p>}
                <RecipeCard recipe={recipe} isFavorite={favorites.some((favorite) => favorite.id === recipe.id)} onToggleFavorite={onToggleFavorite} />
                <p className="chef-pantry">{requestedCount > 0 ? `Also check your pantry for: ${remaining.join('; ') || 'no additional listed ingredients'}.` : 'Check the full ingredient list before cooking.'}</p>
              </div>)}</div>}
            </div>}
          </article>;
        })}
        {busy && <p role="status">Chef is thinking…</p>}<div ref={end} />
      </div>
      <form className="chef-composer" onSubmit={send}>
        <label htmlFor="chef-question">Ask Chef</label>
        <textarea id="chef-question" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1000} rows={3} disabled={!configured || busy} placeholder="I have chicken and tomatoes, and I’m craving Italian…" aria-describedby="chef-privacy" required />
        <div className="chef-send-row"><span>{draft.length}/1000</span><button type="submit" disabled={!configured || busy || !token || !draft.trim()}>{busy ? 'Cooking up an answer…' : 'Ask Chef'}</button></div>
        {configured && <Verification onToken={setToken} resetKey={resetKey} />}
        {error && <p className="chef-error" role="alert">{error}</p>}
        <p id="chef-privacy" className="chef-footnote">Messages are sent to our AI provider when you ask Chef. Chats stay in memory on this page. AI suggestions can be wrong; check allergies and cooking instructions.</p>
      </form>
    </section>
  );
}
