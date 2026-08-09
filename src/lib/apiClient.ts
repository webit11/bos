/**
 * API client to communicate with SQLite backend server via Drizzle ORM
 */

export async function fetchInitialDbState() {
  try {
    const res = await fetch('/api/db/all');
    if (!res.ok) throw new Error('Failed to fetch from SQLite backend');
    return await res.json();
  } catch (err) {
    console.warn('Backend SQLite not reachable, falling back to local state:', err);
    return null;
  }
}

export async function saveOrderToDb(order: any) {
  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
    return await res.json();
  } catch (err) {
    console.error('Failed to save order to SQLite:', err);
    return null;
  }
}

export async function saveProductToDb(product: any) {
  try {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product),
    });
    return await res.json();
  } catch (err) {
    console.error('Failed to save product to SQLite:', err);
    return null;
  }
}

export async function deleteProductFromDb(id: string) {
  try {
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    return await res.json();
  } catch (err) {
    console.error('Failed to delete product from SQLite:', err);
    return null;
  }
}

export async function saveIngredientToDb(ingredient: any) {
  try {
    const res = await fetch('/api/ingredients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ingredient),
    });
    return await res.json();
  } catch (err) {
    console.error('Failed to save ingredient to SQLite:', err);
    return null;
  }
}

export async function saveExpenseToDb(expense: any) {
  try {
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expense),
    });
    return await res.json();
  } catch (err) {
    console.error('Failed to save expense to SQLite:', err);
    return null;
  }
}

export async function saveUserToDb(user: any) {
  try {
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user),
    });
    return await res.json();
  } catch (err) {
    console.error('Failed to save user to SQLite:', err);
    return null;
  }
}
