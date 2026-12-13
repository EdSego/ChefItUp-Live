export function searchTerms(query) {
  return query.toLowerCase().trim().split(/[\s,]+/).filter(Boolean);
}

export function recipeMatches(recipe, terms) {
  const fields = [recipe.name, ...recipe.ingredients].map((field) =>
    field.toLowerCase(),
  );
  return terms.every((term) => fields.some((field) => field.includes(term)));
}
