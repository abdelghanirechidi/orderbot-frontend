const { sessionHelpers } = require('../../../config/redis');
const { sendButtonMessage } = require('../../../config/whatsapp');
const { STATES } = require('../states');

// Constantes de validation
const MAX_QUANTITY_PER_ITEM = 99; // Maximum 99 unites par article
const MAX_TOTAL_ITEMS = 50; // Maximum 50 articles differents dans le panier
const MAX_ITEM_NUMBER = 999; // Numero d'article maximum (menu)

// Valider et nettoyer une quantite
const validateQuantity = (quantity) => {
  // Convertir en entier (gere les decimaux)
  const parsed = parseInt(quantity, 10);

  // Verifier si c'est un nombre valide
  if (isNaN(parsed) || parsed <= 0) {
    return { valid: false, value: 0, error: 'Quantite invalide' };
  }

  // Limiter la quantite max
  if (parsed > MAX_QUANTITY_PER_ITEM) {
    return {
      valid: true,
      value: MAX_QUANTITY_PER_ITEM,
      warning: `Quantite limitee a ${MAX_QUANTITY_PER_ITEM} maximum`
    };
  }

  return { valid: true, value: parsed };
};

// Verifier si un numero d'article est valide (pas un nombre enorme)
const isValidItemNumber = (num) => {
  const parsed = parseInt(num, 10);
  return !isNaN(parsed) && parsed > 0 && parsed <= MAX_ITEM_NUMBER;
};

// Parse order input like "1, 3, 5" or "1x2, 3x1" or "1 2 3" or "2 jus d'orange"
const parseOrderInput = (text, itemMap) => {
  const cart = [];
  const errors = [];
  const warnings = [];

  // Normalize input
  const normalized = text
    .toLowerCase()
    .replace(/[,;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Match patterns like "1x2", "1 x 2", "2 fois 1", or just "1"
  const patterns = normalized.split(' ').filter(Boolean);

  let i = 0;
  while (i < patterns.length) {
    const current = patterns[i];

    // Pattern: "1x2" or "1*2" (article x quantite)
    const multiMatch = current.match(/^(\d+)[x*](\d+)$/);
    if (multiMatch) {
      const itemNum = multiMatch[1];
      const rawQuantity = multiMatch[2];

      // Verifier si le numero d'article est valide
      if (!isValidItemNumber(itemNum)) {
        errors.push(`Numero ${itemNum} invalide`);
        i++;
        continue;
      }

      const quantityResult = validateQuantity(rawQuantity);
      if (!quantityResult.valid) {
        errors.push(quantityResult.error);
        i++;
        continue;
      }

      if (quantityResult.warning) {
        warnings.push(quantityResult.warning);
      }

      if (itemMap[itemNum]) {
        const menuItem = itemMap[itemNum];
        cart.push({
          itemId: menuItem.id,
          name: menuItem.name,
          price: menuItem.price,
          quantity: quantityResult.value,
          isComposable: menuItem.isComposable || false,
          ingredients: menuItem.ingredients || [],
          sauces: menuItem.sauces || [],
        });
      } else {
        errors.push(`Article ${itemNum} introuvable`);
      }
      i++;
      continue;
    }

    // Check if it's just a number
    if (/^\d+$/.test(current)) {
      const itemNum = current;

      // Si c'est un tres grand nombre, c'est probablement une erreur
      if (!isValidItemNumber(itemNum)) {
        // Peut-etre que l'utilisateur voulait dire une quantite?
        // Ex: "1000 jus" - on ignore le grand nombre
        i++;
        continue;
      }

      // Check if next pattern is "x" or quantity indicator
      if (i + 1 < patterns.length) {
        const next = patterns[i + 1];

        // Pattern: "1 x 2" (article x quantite)
        if ((next === 'x' || next === '*') && i + 2 < patterns.length && /^\d+$/.test(patterns[i + 2])) {
          const rawQuantity = patterns[i + 2];
          const quantityResult = validateQuantity(rawQuantity);

          if (!quantityResult.valid) {
            errors.push(quantityResult.error);
            i += 3;
            continue;
          }

          if (quantityResult.warning) {
            warnings.push(quantityResult.warning);
          }

          if (itemMap[itemNum]) {
            const menuItem = itemMap[itemNum];
            cart.push({
              itemId: menuItem.id,
              name: menuItem.name,
              price: menuItem.price,
              quantity: quantityResult.value,
              isComposable: menuItem.isComposable || false,
              ingredients: menuItem.ingredients || [],
              sauces: menuItem.sauces || [],
            });
          } else {
            errors.push(`Article ${itemNum} introuvable`);
          }
          i += 3;
          continue;
        }

        // Pattern: "2 1" pourrait signifier "2x article 1" (quantite article)
        // Verifier si le pattern suivant est un numero d'article valide
        if (/^\d+$/.test(next) && isValidItemNumber(next) && !isValidItemNumber(itemNum)) {
          // L'utilisateur a probablement tape "quantite article"
          // Ex: "5 1" = 5x article 1
          const rawQuantity = itemNum;
          const actualItemNum = next;
          const quantityResult = validateQuantity(rawQuantity);

          if (quantityResult.valid && itemMap[actualItemNum]) {
            if (quantityResult.warning) {
              warnings.push(quantityResult.warning);
            }
            const menuItem = itemMap[actualItemNum];
            cart.push({
              itemId: menuItem.id,
              name: menuItem.name,
              price: menuItem.price,
              quantity: quantityResult.value,
              isComposable: menuItem.isComposable || false,
              ingredients: menuItem.ingredients || [],
              sauces: menuItem.sauces || [],
            });
            i += 2;
            continue;
          }
        }
      }

      // Single item (si le numero est valide dans le menu)
      if (itemMap[itemNum]) {
        const menuItem = itemMap[itemNum];
        // Check if item already in cart
        const existing = cart.find((item) => item.itemId === menuItem.id);
        if (existing) {
          const newQty = existing.quantity + 1;
          if (newQty <= MAX_QUANTITY_PER_ITEM) {
            existing.quantity = newQty;
          } else {
            warnings.push(`${menuItem.name} limite a ${MAX_QUANTITY_PER_ITEM}`);
          }
        } else {
          cart.push({
            itemId: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
            quantity: 1,
            isComposable: menuItem.isComposable || false,
            ingredients: menuItem.ingredients || [],
            sauces: menuItem.sauces || [],
          });
        }
      } else {
        // Seulement ajouter une erreur si le numero semble etre un numero d'article
        // (pas un grand nombre comme 1000)
        if (parseInt(itemNum, 10) <= 100) {
          errors.push(`Article ${itemNum} introuvable`);
        }
      }
    }

    i++;
  }

  // Verifier le nombre total d'articles
  if (cart.length > MAX_TOTAL_ITEMS) {
    warnings.push(`Panier limite a ${MAX_TOTAL_ITEMS} articles differents`);
    cart.length = MAX_TOTAL_ITEMS;
  }

  return { cart, errors, warnings };
};

// Format cart for display
const formatCart = (cart) => {
  let total = 0;
  let text = '🛒 *VOTRE PANIER*\n';
  text += '━━━━━━━━━━━━━━━━━━\n\n';

  cart.forEach((item) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    text += `   ✦ ${item.quantity}x ${item.name} — _${itemTotal.toFixed(2)}€_\n`;
  });

  text += '\n━━━━━━━━━━━━━━━━━━\n';
  text += `💰 *Total: ${total.toFixed(2)}€*`;

  return { text, total };
};

const orderingHandler = async (session, message, context) => {
  const { sendMessage, interactiveData } = context;
  let text = message.trim();
  let productItems = null;

  // Handle interactive product reply (from WhatsApp Product Message)
  if (interactiveData?.type === 'product_list_reply') {
    // User selected products from the catalog
    productItems = interactiveData.product_list_reply?.product_items || [];
  }

  // Handle interactive list reply (from WhatsApp List Message - fallback)
  if (interactiveData?.type === 'list_reply') {
    const listReplyId = interactiveData.list_reply?.id || '';
    // Extract item number from ID (e.g., "item_5" -> "5")
    const match = listReplyId.match(/^item_(\d+)$/);
    if (match) {
      text = match[1]; // Use just the number for processing
    }
  }

  // Process product selections
  if (productItems && productItems.length > 0) {
    const newItems = [];
    const errors = [];

    for (const productItem of productItems) {
      const productRetailerId = productItem.product_retailer_id;
      const quantity = productItem.quantity || 1;

      // Find item in session map (keyed by ID for product messages)
      const menuItem = session.menuItemMap?.[productRetailerId];

      if (menuItem) {
        newItems.push({
          itemId: menuItem.id,
          name: menuItem.name,
          price: menuItem.price,
          quantity: Math.min(quantity, MAX_QUANTITY_PER_ITEM),
          isComposable: menuItem.isComposable || false,
          ingredients: menuItem.ingredients || [],
          sauces: menuItem.sauces || [],
        });
      } else {
        errors.push(`Produit ${productRetailerId} introuvable`);
      }
    }

    if (errors.length > 0 && newItems.length === 0) {
      await sendMessage(session.phone, `❌ ${errors.join(', ')}\n\nTapez *menu* pour revoir la carte.`);
      return;
    }

    // Add items to cart (same logic as number-based ordering)
    newItems.forEach((newItem) => {
      const existing = session.cart.find((item) => item.itemId === newItem.itemId);
      if (existing) {
        const newQty = existing.quantity + newItem.quantity;
        existing.quantity = Math.min(newQty, MAX_QUANTITY_PER_ITEM);
      } else {
        session.cart.push(newItem);
      }
    });

    // Show cart
    if (session.cart.length > 0) {
      session.state = STATES.CONFIRMING_CART;
      await sessionHelpers.saveSession(session);

      const { text: cartText } = formatCart(session.cart);
      const { waPhoneNumberId, waAccessToken } = context;

      await sendButtonMessage(
        session.phone,
        cartText,
        [
          { id: 'confirm_yes', title: '✅ Valider' },
          { id: 'confirm_no', title: '❌ Modifier' },
        ],
        waPhoneNumberId,
        waAccessToken
      );
    }
    return;
  }

  // Check if message contains numbers (order attempt)
  if (/\d/.test(text)) {
    const { cart: newItems, errors, warnings } = parseOrderInput(text, session.menuItemMap);

    if (errors.length > 0 && newItems.length === 0) {
      await sendMessage(session.phone, `❌ ${errors.join(', ')}\n\n🔍 Veuillez verifier les numeros et reessayer.\nTapez *menu* pour revoir la carte.`);
      return;
    }

    // Check if there's exactly one item and it's composable
    if (newItems.length === 1 && newItems[0].isComposable && (newItems[0].ingredients?.length > 0 || newItems[0].sauces?.length > 0)) {
      const composableItem = newItems[0];

      // Start customization flow
      session.state = STATES.CUSTOMIZING_ITEM;
      session.customizingItem = {
        item: composableItem,
        quantity: composableItem.quantity,
        step: 'ingredients',
        selectedIngredients: [],
        selectedSauces: [],
      };
      await sessionHelpers.saveSession(session);

      // Send ingredients selection message
      let response = `👨‍🍳 *PERSONNALISEZ VOTRE ${composableItem.name.toUpperCase()}*\n`;
      response += `━━━━━━━━━━━━━━━━━━\n\n`;

      if (composableItem.ingredients && composableItem.ingredients.length > 0) {
        response += `🥗 *CHOIX DES INGRÉDIENTS*\n\n`;
        composableItem.ingredients.forEach((ing, idx) => {
          response += `   ⚪ *${idx + 1}.* ${ing}\n`;
        });
        response += '\n━━━━━━━━━━━━━━━━━━\n';
        response += '📝 *Tapez les numéros des ingrédients*\n';
        response += '   Ex: _1, 2, 4_ ou _tout_ ou _aucun_\n';
      } else if (composableItem.sauces && composableItem.sauces.length > 0) {
        // Skip ingredients if none, go directly to sauces
        session.customizingItem.step = 'sauces';
        await sessionHelpers.saveSession(session);

        response += `🧂 *CHOIX DES SAUCES*\n\n`;
        composableItem.sauces.forEach((sauce, idx) => {
          response += `   ⚪ *${idx + 1}.* ${sauce}\n`;
        });
        response += '\n━━━━━━━━━━━━━━━━━━\n';
        response += '📝 *Tapez les numéros des sauces*\n';
        response += '   Ex: _1, 3_ ou _tout_ ou _aucun_\n';
      }

      await sendMessage(session.phone, response);
      return;
    }

    // Add new items to cart with quantity validation
    newItems.forEach((newItem) => {
      // Skip composable items (already handled above)
      if (newItem.isComposable && (newItem.ingredients?.length > 0 || newItem.sauces?.length > 0)) {
        return;
      }

      const existing = session.cart.find((item) => item.itemId === newItem.itemId);
      if (existing) {
        const newQty = existing.quantity + newItem.quantity;
        existing.quantity = Math.min(newQty, MAX_QUANTITY_PER_ITEM);
      } else {
        session.cart.push(newItem);
      }
    });

    // Limit total cart items
    if (session.cart.length > MAX_TOTAL_ITEMS) {
      session.cart.length = MAX_TOTAL_ITEMS;
      warnings.push(`Panier limite a ${MAX_TOTAL_ITEMS} articles differents`);
    }

    if (session.cart.length > 0) {
      session.state = STATES.CONFIRMING_CART;
      await sessionHelpers.saveSession(session);

      const { text: cartText, total } = formatCart(session.cart);
      let response = cartText;

      // Add warnings if any
      if (warnings.length > 0) {
        response = `⚠️ ${warnings.join(', ')}\n\n` + response;
      }

      // Add errors if any (but we still have items)
      if (errors.length > 0) {
        response = `❌ ${errors.join(', ')}\n\n` + response;
      }

      // Send cart with interactive buttons
      const { waPhoneNumberId, waAccessToken } = context;
      await sendButtonMessage(
        session.phone,
        response,
        [
          { id: 'confirm_yes', title: '✅ Valider' },
          { id: 'confirm_no', title: '❌ Modifier' },
        ],
        waPhoneNumberId,
        waAccessToken
      );
    } else {
      await sendMessage(session.phone, '🛒 Votre panier est vide.\n\n📝 Entrez les numeros des articles pour commander.\n\n💡 *Exemples:*\n• _1, 2, 3_ (articles 1, 2 et 3)\n• _1x3_ (3 fois l\'article 1)');
    }
  } else {
    // Not an order, prompt for order
    await sendMessage(
      session.phone,
      '🍽️ *POUR COMMANDER*\n\n' +
      '📝 Tapez les numeros des articles.\n\n' +
      '💡 *Exemples:*\n' +
      '   • _1, 3, 5_\n' +
      '   • _1x2, 3x1_ (2 du n°1, 1 du n°3)\n\n' +
      '📋 Tapez *menu* pour revoir la carte.'
    );
  }
};

module.exports = orderingHandler;

