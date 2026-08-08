import { Ingredient, PrepRecipe, Product, RecipeItem } from '../types';

/**
 * Calculates the total production cost for a standard batch of a Prep Recipe (Semi-Finished Product).
 */
export function getPrepRecipeBatchCost(
  prep: PrepRecipe,
  ingredients: Ingredient[]
): number {
  if (!prep || !prep.ingredients) return 0;
  return prep.ingredients.reduce((sum, item) => {
    const raw = ingredients.find(i => i.id === item.ingredientId);
    return sum + (raw ? (raw.costPerUnit || 0) * item.qty : 0);
  }, 0);
}

/**
 * Calculates the cost per unit of output (e.g. per ml) for a Prep Recipe.
 */
export function getPrepRecipeCostPerUnit(
  prep: PrepRecipe,
  ingredients: Ingredient[]
): number {
  if (!prep || !prep.outputQty || prep.outputQty <= 0) return 0;
  const batchCost = getPrepRecipeBatchCost(prep, ingredients);
  return batchCost / prep.outputQty;
}

/**
 * Calculates the exact HPP (Cost of Goods Sold) per cup for a Product menu item
 * based on its complete Bill of Materials (BOM) composition.
 */
export function calculateProductHPP(
  product: Product,
  ingredients: Ingredient[],
  prepRecipes: PrepRecipe[]
): number {
  if (!product || !product.recipe || product.recipe.length === 0) return product?.cost || 0;

  const totalCost = product.recipe.reduce((acc, bom) => {
    const detail = getBomItemDetails(bom, ingredients, prepRecipes);
    return acc + detail.itemCost;
  }, 0);

  return Number(totalCost.toFixed(2));
}

export interface BomItemDetail {
  id: string;
  name: string;
  type: 'raw' | 'prep';
  typeLabel: string;
  qty: number;
  unit: string;
  unitCost: number;
  itemCost: number;
  rawItem: Ingredient | PrepRecipe | null;
}

/**
 * Resolves full BOM item detail metadata for UI tables, modals, and reports.
 */
export function getBomItemDetails(
  bom: RecipeItem,
  ingredients: Ingredient[],
  prepRecipes: PrepRecipe[]
): BomItemDetail {
  const prep = prepRecipes.find(
    pr => pr.id === bom.ingredientId || pr.name.toLowerCase() === bom.ingredientId.toLowerCase()
  );
  const raw = ingredients.find(
    i => i.id === bom.ingredientId || i.name.toLowerCase() === bom.ingredientId.toLowerCase()
  );

  if (prep || bom.type === 'prep') {
    const targetPrep = prep || prepRecipes.find(
      pr => pr.id === bom.ingredientId || pr.name.toLowerCase() === bom.ingredientId.toLowerCase()
    );
    if (targetPrep) {
      const unitCost = getPrepRecipeCostPerUnit(targetPrep, ingredients);
      const itemCost = unitCost * bom.qty;
      const unit = targetPrep.outputUnit || 'ml';
      return {
        id: targetPrep.id,
        name: targetPrep.name,
        type: 'prep',
        typeLabel: 'Resep Prep',
        qty: bom.qty,
        unit,
        unitCost,
        itemCost,
        rawItem: targetPrep
      };
    }
  }

  if (raw) {
    const unitCost = raw.costPerUnit || 0;
    const itemCost = unitCost * bom.qty;
    const unit = raw.unit || 'unit';
    return {
      id: raw.id,
      name: raw.name,
      type: 'raw',
      typeLabel: 'Bahan Baku',
      qty: bom.qty,
      unit,
      unitCost,
      itemCost,
      rawItem: raw
    };
  }

  return {
    id: bom.ingredientId,
    name: bom.ingredientId,
    type: (bom.type || 'raw') as 'raw' | 'prep',
    typeLabel: bom.type === 'prep' ? 'Resep Prep' : 'Bahan Baku',
    qty: bom.qty,
    unit: bom.type === 'prep' ? 'ml' : 'unit',
    unitCost: 0,
    itemCost: 0,
    rawItem: null
  };
}
