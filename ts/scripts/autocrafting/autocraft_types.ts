import {findRecipeOrThrow} from "./autocraft_utils";

export type RecipeGrid = [[ItemStack, ItemStack, ItemStack], [ItemStack, ItemStack, ItemStack], [ItemStack, ItemStack, ItemStack]]


export interface InventoryAccess {
    inventories: string[]
}

export interface CraftingRecipe {
    inputs: RecipeGrid
    output: NonEmptyItemStack // namespaced like "minecraft:barrel"
}

export interface ItemStack {
    isEmpty?: boolean
    name?: string
    quantity?: number
}

export interface NonEmptyItemStack extends ItemStack {
    name: string
    quantity: number
}

export interface EmptyItem extends ItemStack {
    isEmpty: true
}

export function itemNotEmpty(baseItem: ItemStack): baseItem is NonEmptyItemStack {
    return baseItem?.isEmpty !== true
}


export class RecipeBill {
    public recipe: CraftingRecipe
    public times: number
    
    constructor(itemName: string, quantityRequested: number) {
        this.recipe = findRecipeOrThrow(itemName)
        this.times = math.ceil(quantityRequested / this.recipe.output.quantity)
    }
}



export interface CraftingRequest {
    itemName: string
    /** How many times to run this recipe. */
    amount: number
}