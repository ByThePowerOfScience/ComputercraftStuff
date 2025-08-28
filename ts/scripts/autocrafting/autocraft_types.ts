export type CraftingRecipe = Item[][]

export interface Item {

    name: string
    amount: number
}

export const ITEM_EMPTY: Item = {
    name: "empty",
    amount: 0
}

export interface CraftingRequest {
    itemName: string
    amount: number
}