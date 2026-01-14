// Chatbot states
const STATES = {
  INITIAL: 'INITIAL',
  MENU_SHOWN: 'MENU_SHOWN',
  ORDERING: 'ORDERING',
  CUSTOMIZING_ITEM: 'CUSTOMIZING_ITEM', // New state for customizing composable items
  CONFIRMING_CART: 'CONFIRMING_CART',
  COLLECTING_NAME: 'COLLECTING_NAME',
  COLLECTING_ADDRESS: 'COLLECTING_ADDRESS',
  COLLECTING_PHONE: 'COLLECTING_PHONE',
  COLLECTING_DELIVERY_TYPE: 'COLLECTING_DELIVERY_TYPE',
  COLLECTING_PAYMENT: 'COLLECTING_PAYMENT',
  ORDER_PLACED: 'ORDER_PLACED',
};

// Global commands that work from any state
const GLOBAL_COMMANDS = {
  MENU: ['menu', 'carte', 'voir menu', 'voir la carte'],
  CANCEL: ['annuler', 'cancel', 'stop', 'arreter', 'quitter'],
  HELP: ['aide', 'help', '?'],
  STATUS: ['status', 'statut', 'ma commande', 'suivi'],
};

// Positive responses
const POSITIVE_RESPONSES = ['oui', 'yes', 'ok', 'okay', 'd\'accord', 'daccord', 'ouais', 'yep', 'confirmer', 'valider', '1'];

// Negative responses
const NEGATIVE_RESPONSES = ['non', 'no', 'nope', 'nan', 'pas', 'annuler', '2'];

// Delivery types
const DELIVERY_TYPES = {
  DELIVERY: ['livraison', 'livrer', 'a domicile', 'delivery', '1'],
  PICKUP: ['retrait', 'emporter', 'pickup', 'click collect', 'a emporter', '2'],
  DINE_IN: ['sur place', 'place', 'table', 'manger ici', 'ici', '3'],
};

// Payment methods
const PAYMENT_METHODS = {
  CASH: ['especes', 'espèces', 'cash', 'liquide', '1'],
  CARD: ['carte', 'cb', 'card', 'bancaire', '2'],
};

module.exports = {
  STATES,
  GLOBAL_COMMANDS,
  POSITIVE_RESPONSES,
  NEGATIVE_RESPONSES,
  DELIVERY_TYPES,
  PAYMENT_METHODS,
};
