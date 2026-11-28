import test from 'node:test';
import assert from 'node:assert/strict';
import {WISH_POOL, activeMoodlets, initialWishes, checkWishes} from '../src/valley-moods.js';
import {ECONOMY, ruleFor} from '../src/valley-economy.js';
import {newSave} from '../src/valley-core.js';
import {applyLifeSession} from '../src/valley-storage.js';

test('activeMoodlets computes positive and negative buffs and debuffs', () => {
  const highNeeds = {hunger: 90, energy: 85, hygiene: 90, comfort: 95, minute: 600, day: 0};
  const highMoods = activeMoodlets(highNeeds, {});
  assert.ok(highMoods.some(m => m.id === 'rested'));
  assert.ok(highMoods.some(m => m.id === 'fed'));
  assert.ok(highMoods.some(m => m.id === 'clean'));
  assert.ok(highMoods.some(m => m.id === 'comfy'));
  assert.ok(highMoods.every(m => m.mood === 'positive'));

  const lowNeeds = {hunger: 10, energy: 15, hygiene: 10, comfort: 12, minute: 600, day: 0};
  const lowMoods = activeMoodlets(lowNeeds, {});
  assert.ok(lowMoods.some(m => m.id === 'tired' && m.mood === 'negative'));
  assert.ok(lowMoods.some(m => m.id === 'hungry' && m.mood === 'negative'));
  assert.ok(lowMoods.some(m => m.id === 'dirty' && m.mood === 'negative'));
  assert.ok(lowMoods.some(m => m.id === 'uncomfy' && m.mood === 'negative'));

  // Activity-based moodlets
  const recent = {coffee: Date.now() - 5000, pet: Date.now() - 10000, social: Date.now() - 20000};
  const activityMoods = activeMoodlets(highNeeds, recent);
  assert.ok(activityMoods.some(m => m.id === 'caffeine'));
  assert.ok(activityMoods.some(m => m.id === 'petlove'));
  assert.ok(activityMoods.some(m => m.id === 'social'));
});

test('wishes life cycle: initial wishes, fulfillment and rotation', () => {
  const wishes = initialWishes(3);
  assert.equal(wishes.length, 3);
  assert.ok(wishes.every(w => w.id && w.reward > 0 && w.label));

  // Wish matching action
  const firstWish = wishes[0];
  const orig = WISH_POOL.find(p => p.id === firstWish.id);
  assert.ok(orig);

  // Check matching
  let testAction = null;
  if (firstWish.id === 'wish_coffee') testAction = 'drinkCoffee';
  else if (firstWish.id === 'wish_snack') testAction = 'eatSnack';
  else if (firstWish.id === 'wish_shower') testAction = 'Duschen';
  else testAction = 'Fernsehen';

  const res = checkWishes(wishes, testAction);
  assert.ok(res.fulfilled);
  assert.equal(res.remaining.length, 3);
  assert.notEqual(res.remaining.find(w => w.id === res.fulfilled.id), res.fulfilled);
});

test('applyLifeSession processes wish fulfillment reward to ledger', () => {
  const save = newSave({id: 'save-wish-test', name: 'Wishes Test', mode: 'life', plotId: 'HC-01', seed: 42});
  const cp = {buildingRevision: 0, state: {x: 10, z: 10, height: 0, level: null}};
  
  const wishRule = ruleFor('wish_wish_coffee');
  assert.ok(wishRule);
  assert.ok(wishRule.wish);
  assert.equal(wishRule.amount, 60);

  const initialBalance = save.balance;
  const session = {
    expectedRevision: 0,
    buildingRevision: 0,
    landRevision: save.revision,
    needs: {hunger: 80, energy: 80, hygiene: 80, comfort: 80, minute: 500, day: 0},
    checkpoint: cp,
    trade: {type: 'wish_wish_coffee', id: 'wish:1'}
  };

  const updated = applyLifeSession(save, session);
  assert.equal(updated.balance, initialBalance + 60);
  assert.ok(updated.ledger.some(e => e.id === 'wish:1' && e.type === 'wish_wish_coffee'));
});
