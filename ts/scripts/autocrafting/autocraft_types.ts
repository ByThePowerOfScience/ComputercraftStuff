import {findRecipeOrThrow} from "./autocraft_utils";
import {extractItemByName, getInventoryOrThrow} from "../../libs/itemlib";
import {GenericResponse} from "./networking/packets";

export type RecipeGrid = [[ItemStack, ItemStack, ItemStack], [ItemStack, ItemStack, ItemStack], [ItemStack, ItemStack, ItemStack]]

/**
 * Abstracts the pulling and pushing of items from a large set of discrete inventories to just extracting and inserting into the InventoryAccess
 */
export class InventoryAccess {
    constructor(
        /**
         * Inventories sorted by priority
         */
        private inventories: ([InventoryPeripheral, number])[]
    ) {
        this.inventories.sort((a, b) => b[1] - a[1])
    }
    
    
    /**
     * @param itemName
     * @param amount
     * @param target the name of the inventory asking for the item
     * @param targetSlot The slot in `target` to push the item to. optional
     * @return the amount of itemName successfully extracted from all storage
     */
    public extractItem(itemName: string, amount: number, target: InventoryPeripheral, targetSlot?: number): number {
        const amtRequested = amount
        const tgtname = peripheral.getName(target)
        
        for (let [inventory, _] of this.inventories) {
            const oldamt = amount
            amount -= extractItemByName(inventory, itemName, amount, tgtname, targetSlot)
            if (oldamt !== amount) {
                print(`Extracted ${oldamt - amount} items from ${peripheral.getName(inventory)}`)
            }
            if (amount <= 0)
                return amtRequested
        }
        
        return amtRequested - amount
    }
    
    /**
     *
     * @param sourceInv The container the item will be extracted from, like a turtle or chest
     * @param sourceSlot the slot in sourceInv that the item is in
     * @param amount
     * @return number of items successfully inserted
     */
    public insertItem(sourceInv: string, sourceSlot: LuaIndex, amount: number = 64): number {
        const originalAmt = amount
        for (let [inventory, _] of this.inventories) {
            const oldamt = amount
            const invname = peripheral.getName(inventory);
            amount -= inventory.pullItems(sourceInv, sourceSlot, amount)
            if (amount !== oldamt) {
                print(`Pushed ${oldamt - amount} items to inventory '${invname}'`)
            }
            if (amount <= 0)
                return originalAmt
        }
        return originalAmt - amount
    }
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
    
    public toString(): string {
        return `RecipeBill[recipe=${this.recipe.output.name},times=${this.times}]`
    }
}



export class CraftingBillPacket_Response extends GenericResponse {
    constructor(didAction: boolean, errorMsg?: string) {
        super("craftingBill", didAction, errorMsg);
    }
}