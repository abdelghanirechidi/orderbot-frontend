const { sessionHelpers } = require('../../../config/redis');
const { sendTextMessage } = require('../../../config/whatsapp');
const { STATES } = require('../states');

// Format list of options as numbered list
const formatOptions = (options, selectedIndices = []) => {
  return options.map((opt, idx) => {
    const num = idx + 1;
    const marker = selectedIndices.includes(idx) ? '✅' : '⚪';
    return `   ${marker} *${num}.* ${opt}`;
  }).join('\n');
};

// Parse selection input (e.g., "1, 3, 5" or "1 2 3" or "all" or "aucun")
const parseSelection = (text, maxCount) => {
  const normalized = text.toLowerCase().trim();

  // Check for "all" or similar
  if (['all', 'tout', 'tous', 'toutes', 'complet'].includes(normalized)) {
    return Array.from({ length: maxCount }, (_, i) => i);
  }

  // Check for "none" or similar
  if (['none', 'aucun', 'aucune', 'rien', 'non', 'skip', 'passer'].includes(normalized)) {
    return [];
  }

  // Parse numbers
  const numbers = normalized
    .replace(/[,;]/g, ' ')
    .split(/\s+/)
    .map(n => parseInt(n, 10))
    .filter(n => !isNaN(n) && n >= 1 && n <= maxCount)
    .map(n => n - 1); // Convert to 0-indexed

  return [...new Set(numbers)]; // Remove duplicates
};

const customizeItemHandler = async (session, message, context) => {
  const text = message.trim();
  const { customizingItem } = session;

  if (!customizingItem) {
    // Error: no item being customized, go back to ordering
    session.state = STATES.ORDERING;
    await sessionHelpers.saveSession(session);
    await sendTextMessage(
      session.phone,
      '❌ Erreur de personnalisation.\n\n📝 Veuillez réessayer votre commande.'
    );
    return;
  }

  const { item, step, selectedIngredients = [], selectedSauces = [], quantity = 1 } = customizingItem;

  // STEP 1: Select ingredients
  if (step === 'ingredients') {
    const selection = parseSelection(text, item.ingredients?.length || 0);

    // Save selection and move to sauces (if available) or finalize
    customizingItem.selectedIngredients = selection;

    if (item.sauces && item.sauces.length > 0) {
      // Move to sauce selection
      customizingItem.step = 'sauces';
      await sessionHelpers.saveSession(session);

      let response = `🧂 *CHOIX DES SAUCES*\n`;
      response += `━━━━━━━━━━━━━━━━━━\n\n`;
      response += `Pour votre *${item.name}*:\n\n`;
      response += formatOptions(item.sauces);
      response += '\n\n━━━━━━━━━━━━━━━━━━\n';
      response += '📝 *Tapez les numéros des sauces*\n';
      response += '   Ex: _1, 3_ ou _tout_ ou _aucun_\n';

      await sendTextMessage(session.phone, response);
    } else {
      // No sauces, finalize item
      await finalizeCustomization(session, context);
    }
    return;
  }

  // STEP 2: Select sauces
  if (step === 'sauces') {
    const selection = parseSelection(text, item.sauces?.length || 0);

    // Save selection and finalize
    customizingItem.selectedSauces = selection;
    await finalizeCustomization(session, context);
    return;
  }

  // Fallback
  await sendTextMessage(
    session.phone,
    '❌ Erreur de personnalisation.\n\n📝 Veuillez réessayer.'
  );
};

// Finalize customization and add to cart
const finalizeCustomization = async (session, context) => {
  const { customizingItem } = session;
  const { item, quantity, selectedIngredients = [], selectedSauces = [] } = customizingItem;

  // Build customization object
  const customization = {
    ingredients: selectedIngredients.map(idx => item.ingredients[idx]).filter(Boolean),
    sauces: selectedSauces.map(idx => item.sauces[idx]).filter(Boolean),
  };

  // Add to cart - use itemId from the parsed item (not item.id)
  session.cart.push({
    itemId: item.itemId,
    name: item.name,
    price: item.price,
    quantity,
    customization,
  });

  // Clear customizing state
  delete session.customizingItem;

  // Move to cart confirmation
  session.state = STATES.CONFIRMING_CART;
  await sessionHelpers.saveSession(session);

  // Show cart
  let response = '✅ *Article personnalisé ajouté !*\n\n';
  response += formatCustomizedItem(item.name, customization) + '\n\n';
  response += '━━━━━━━━━━━━━━━━━━\n';
  response += formatCart(session.cart);

  await sendTextMessage(session.phone, response);
};

// Format customized item display
const formatCustomizedItem = (itemName, customization) => {
  let text = `👨‍🍳 *${itemName} personnalisé*\n`;

  if (customization.ingredients && customization.ingredients.length > 0) {
    text += `   🥗 ${customization.ingredients.join(', ')}\n`;
  }
  if (customization.sauces && customization.sauces.length > 0) {
    text += `   🧂 ${customization.sauces.join(', ')}\n`;
  }

  if (customization.ingredients.length === 0 && customization.sauces.length === 0) {
    text += `   _(sans personnalisation)_\n`;
  }

  return text;
};

// Format cart for display (same as in orderingHandler)
const formatCart = (cart) => {
  let total = 0;
  let text = '🛒 *VOTRE PANIER*\n';
  text += '━━━━━━━━━━━━━━━━━━\n\n';

  cart.forEach((item) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    text += `   ✦ ${item.quantity}x ${item.name} — _${itemTotal.toFixed(2)}€_\n`;

    // Show customization if present
    if (item.customization) {
      if (item.customization.ingredients?.length > 0) {
        text += `        🥗 ${item.customization.ingredients.join(', ')}\n`;
      }
      if (item.customization.sauces?.length > 0) {
        text += `        🧂 ${item.customization.sauces.join(', ')}\n`;
      }
    }
  });

  text += '\n━━━━━━━━━━━━━━━━━━\n';
  text += `💰 *Total: ${total.toFixed(2)}€*\n\n`;
  text += '📝 Répondez:\n';
  text += '   ✅ *oui* pour valider\n';
  text += '   ❌ *non* pour modifier\n';
  text += '   ➕ Ajoutez des numéros pour compléter';

  return text;
};

module.exports = customizeItemHandler;
