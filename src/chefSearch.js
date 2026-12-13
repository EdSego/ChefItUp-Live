const cuisineHints = {
  italian: ['italian', 'tuscan', 'cacciatore', 'parmesan', 'parmigiano', 'mozzarella', 'fontina', 'marsala', 'risotto', 'pasta', 'pesto', 'gnocchi', 'basil', 'oregano', 'marinara', 'alfredo', 'lasagna', 'spaghetti', 'penne'],
  mexican: ['mexican', 'taco', 'enchilada', 'quesadilla', 'tortilla', 'salsa', 'chipotle', 'poblano'],
  indian: ['indian', 'masala', 'tandoori', 'paneer', 'dal', 'garam', 'biryani'],
  japanese: ['japanese', 'miso', 'teriyaki', 'sushi', 'udon', 'soba', 'mirin'],
  thai: ['thai', 'lemongrass', 'galangal', 'pad thai'],
  chinese: ['chinese', 'szechuan', 'sichuan', 'hoisin', 'kung pao', 'bok choy'],
  greek: ['greek', 'feta', 'tzatziki', 'souvlaki'],
  french: ['french', 'bourguignon', 'coq au vin', 'ratatouille', 'gratin'],
};

function normalize(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(tomatoes|tomatos)\b/g, 'tomato').replace(/\bpotatoes\b/g, 'potato');
}

function contains(text, term) {
  return normalize(term).split(/\s+/).every((word) => text.includes(word));
}

function ingredientMatches(field, term) {
  // Having a protein does not mean the cook also has its prepared stock.
  if (/^(chicken|beef|turkey|fish)$/.test(normalize(term)) && /\b(broth|stock|bouillon|gelatin)\b/.test(field)) return false;
  return contains(field, term);
}

// Cuisine is inferred from recipe names and ingredients; the catalog has no cuisine tags.
export function findChefRecipes(recipes, search) {
  const ingredients = search.ingredients || [];
  const exclude = search.exclude || [];
  const cuisine = normalize(search.cuisine || '');
  const hints = cuisineHints[cuisine] || (cuisine ? [cuisine] : []);
  return recipes.flatMap((recipe) => {
    const fields = recipe.ingredients.map(normalize);
    const text = normalize([recipe.name, ...recipe.ingredients].join(' '));
    if (exclude.some((term) => fields.some((field) => contains(field, term)))) return [];
    if (hints.length && !hints.some((hint) => text.includes(hint))) return [];
    const matched = ingredients.filter((term) => fields.some((field) => ingredientMatches(field, term)));
    if (ingredients.length && matched.length === 0) return [];
    const remaining = recipe.ingredients.filter((_, i) => !ingredients.some((term) => ingredientMatches(fields[i], term)));
    const titleMatches = matched.filter((term) => contains(normalize(recipe.name), term)).length;
    return [{ recipe, matched, remaining, titleMatches, requestedCount: ingredients.length }];
  }).sort((a, b) => b.matched.length - a.matched.length || b.titleMatches - a.titleMatches || a.remaining.length - b.remaining.length)
    .slice(0, 6);
}
