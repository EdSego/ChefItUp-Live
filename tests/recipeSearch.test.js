import test from 'node:test';
import assert from 'node:assert/strict';
import { recipeMatches, searchTerms } from '../src/recipeSearch.js';

const recipes = [
  { name: 'Chicken Bowl', ingredients: ['brown rice', 'garlic'] },
  { name: 'Rice Pilaf', ingredients: ['chicken broth', 'onion'] },
  { name: 'Chicken Salad', ingredients: ['celery', 'mayonnaise'] },
  { name: 'Rice with Beans', ingredients: ['white rice', 'beans'] },
];
const find = (query) => recipes.filter((recipe) => recipeMatches(recipe, searchTerms(query))).map((recipe) => recipe.name);

test('requires every search term across the name and ingredients in any order', () => {
  const expected = ['Chicken Bowl', 'Rice Pilaf'];
  assert.deepEqual(find('Rice Chicken'), expected);
  assert.deepEqual(find('  CHICKEN,   rice  '), expected);
  assert.deepEqual(find('rice chicken broccoli'), []);
});

test('keeps single-term, partial and empty searches working', () => {
  assert.deepEqual(find('chick'), ['Chicken Bowl', 'Rice Pilaf', 'Chicken Salad']);
  assert.equal(find('   ').length, recipes.length);
});
