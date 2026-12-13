import test from 'node:test';
import assert from 'node:assert/strict';
import { findChefRecipes } from '../src/chefSearch.js';

const recipes = [
  { id: 1, name: 'Chicken Cacciatore', ingredients: ['chicken', '2 tomatoes', 'oregano', 'onion'] },
  { id: 2, name: 'Chicken Alfredo', ingredients: ['chicken', 'pasta', 'cream', 'parmesan'] },
  { id: 3, name: 'Chicken Tacos', ingredients: ['chicken', 'tortilla', 'tomatoes'] },
  { id: 4, name: 'Pasta Marinara', ingredients: ['tomatoes', 'pasta', 'basil'] },
];

test('ranks actual Italian-inspired pantry matches and exposes additional ingredients', () => {
  const matches = findChefRecipes(recipes, { ingredients: ['chicken', 'tomato'], cuisine: 'italian', exclude: [] });
  assert.equal(matches[0].recipe.id, 1);
  assert.deepEqual(matches[0].matched, ['chicken', 'tomato']);
  assert.deepEqual(matches[0].remaining, ['oregano', 'onion']);
  assert.ok(!matches.some(({ recipe }) => recipe.id === 3));
  assert.ok(matches.find(({ recipe }) => recipe.id === 2).matched.length === 1);
});

test('handles tomato misspelling, exclusions, and unmatched requests', () => {
  assert.equal(findChefRecipes(recipes, { ingredients: ['tomatos'], exclude: ['chicken'] })[0].recipe.id, 4);
  assert.deepEqual(findChefRecipes(recipes, { ingredients: ['dragonfruit'], cuisine: '' }), []);
  assert.deepEqual(findChefRecipes(recipes, { ingredients: ['chicken'], cuisine: 'unrepresented cuisine' }), []);
});

test('does not treat prepared broth as having the requested protein', () => {
  const soup = { id: 5, name: 'Tomato Bisque', ingredients: ['chicken broth', 'tomato', 'basil'] };
  const matches = findChefRecipes([soup, ...recipes], { ingredients: ['chicken', 'tomato'], cuisine: 'italian' });
  assert.equal(matches[0].recipe.id, 1);
  assert.deepEqual(matches.find(({ recipe }) => recipe.id === 5).matched, ['tomato']);
});
