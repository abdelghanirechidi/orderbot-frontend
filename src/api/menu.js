import client from './client';

// Get full menu (items + categories) - used by AddOrderModal
export const getMenu = async () => {
  const [itemsResponse, categoriesResponse] = await Promise.all([
    client.get('/menu/items'),
    client.get('/menu/categories'),
  ]);
  return {
    items: itemsResponse.data.data?.items || itemsResponse.data.data || itemsResponse.data || [],
    categories: categoriesResponse.data.data?.categories || categoriesResponse.data.data || categoriesResponse.data || [],
  };
};

// Menu items
export const getItems = async (categoryId = null) => {
  const params = categoryId ? `?categoryId=${categoryId}` : '';
  const response = await client.get(`/menu/items${params}`);
  return response.data.data || response.data;
};

export const createItem = async (data) => {
  const response = await client.post('/menu/items', data);
  return response.data.data?.item || response.data;
};

export const updateItem = async (id, data) => {
  const response = await client.put(`/menu/items/${id}`, data);
  return response.data.data?.item || response.data;
};

export const toggleItemAvailability = async (id) => {
  const response = await client.patch(`/menu/items/${id}/toggle-availability`);
  return response.data.data?.item || response.data;
};

export const deleteItem = async (id) => {
  const response = await client.delete(`/menu/items/${id}`);
  return response.data;
};

// Categories
export const getCategories = async () => {
  const response = await client.get('/menu/categories');
  return response.data.data || response.data;
};

export const createCategory = async (data) => {
  const response = await client.post('/menu/categories', data);
  return response.data.data?.category || response.data;
};

export const updateCategory = async (id, data) => {
  const response = await client.put(`/menu/categories/${id}`, data);
  return response.data.data?.category || response.data;
};

export const deleteCategory = async (id) => {
  const response = await client.delete(`/menu/categories/${id}`);
  return response.data;
};

// Menu item ingredients (recipe)
export const getItemIngredients = async (itemId) => {
  const response = await client.get(`/menu/items/${itemId}/ingredients`);
  return response.data.data?.ingredients || response.data;
};

export const updateItemIngredients = async (itemId, ingredients) => {
  const response = await client.put(`/menu/items/${itemId}/ingredients`, { ingredients });
  return response.data.data?.ingredients || response.data;
};

export const deleteItemIngredient = async (itemId, ingredientId) => {
  const response = await client.delete(`/menu/items/${itemId}/ingredients/${ingredientId}`);
  return response.data;
};
