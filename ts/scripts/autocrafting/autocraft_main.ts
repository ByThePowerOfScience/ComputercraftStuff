import {
    CraftingRecipe,
    CraftingRequest,
    InventoryAccess,
    ItemStack,
    NonEmptyItemStack,
    itemNotEmpty,
    RecipeBill
} from "./autocraft_types";
import {findRecipe, findRecipeOrThrow} from "./autocraft_utils";
import {countItem, getInventory, getInventoryOrThrow, moveItemStackToSlotOne} from "../../libs/itemlib";


const craftFromInv = (peripheral.find("workbench")[0] as { craft(quantity?: number): LuaMultiReturn<[true, undefined] | [false, string]>;}).craft

/**
 * Will be run by a crafty turtle, which has an inventory to be used as a crafting buffer on its "bottom" side.
 * @param rootRequest The recipe to craft
 * @param inventories The inventory containing all of the items.
 * @param bufferChest The name of the chest to be used for holding the intermediate items and ingredients
 */
export function craftRecipe(rootRequest: NonEmptyItemStack, inventories: InventoryAccess, bufferChest: InventoryPeripheral) {
    const recipeStack = new Stack<RecipeBill>()
    
    recipeStack.push(new RecipeBill(rootRequest.name, rootRequest.quantity))
    
    // main crafting loop
    while (recipeStack.hasNext()) {
        // tracks if we've already pushed this recipe back onto the stack
        const currentBill = recipeStack.peek()!
        
        const recipe = currentBill.recipe
        
        /**
         * key: the name of the item
         * value: how much of it we still need to craft
         */
        const needToCraft: NonEmptyItemStack[] = []
        let dontHaveEnoughIngredients = false
        
        // gather the ingredients and queue up any remaining for crafting
        const itemAmountsByType = getUniqueItemAmountsForRecipe(recipe)
        
        for (let [itemName, itemAmtNeeded] of pairs(itemAmountsByType)) {
            itemAmtNeeded *= currentBill.times
            print("Need " + itemAmtNeeded + " '" + itemName + "'s for recipe")
            const inBuffer = countItem(craftingBufferChest, itemName)
            print("Have " + inBuffer + " in buffer")
            itemAmtNeeded -= inBuffer
            const amtLeftToCraft = pullItemsToBuffer(itemName, itemAmtNeeded, inventories, bufferChest)
            
            if (amtLeftToCraft > 0) {
                needToCraft.push({name: itemName, quantity: amtLeftToCraft})
                dontHaveEnoughIngredients = true
            }
        }
        
        if (dontHaveEnoughIngredients) {
            for (let {name, quantity} of needToCraft) {
                print(`Not enough ${name} in storage, still need ${quantity}`)
                // push this recipe back on to the stack since we can't craft it yet
                
                recipeStack.push(new RecipeBill(name, quantity))
            }
        } else {
            
            recipeStack.pop() // remove this recipe from the stack
            
            // actually craft the thing
            actuallyCraftRecipe(currentBill)
            const numStacksProduced = math.ceil((currentBill.recipe.output.quantity * currentBill.times) / 64)
            
            for (let i of $range(turtle.getSelectedSlot(),  turtle.getSelectedSlot() + numStacksProduced - 1)) {
                turtle.select(i)
                turtle.dropDown()
            }
            turtle.select(1)
        }
    }
}




function actuallyCraftRecipe(request: RecipeBill) {
    const recipe = request.recipe
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
            const slotNumber = row * 4 + col
            const recipeItem = recipe.inputs[row][col];
            if (recipeItem && itemNotEmpty(recipeItem)) {
                print(`Extracting ${recipeItem.name} to slot ${slotNumber} + 1`)
                
                const amtNotPut = takeFromBuffer(recipeItem.name, request.times, slotNumber + 1)
                if (amtNotPut != 0)
                    throw "Incorrect amount extracted from buffer chest for item " + recipeItem.name
            }
        }
    }
    const [wasSuccessful, errorMessage] = craftFromInv()
    if (!wasSuccessful) {
        throw "Error crafting " + recipe.output.name + "; error=\"" + errorMessage + "\""
    }
}

const craftingBufferChest = getInventory("bottom")!

/**
 * Extract the item from buffer chest to the turtle
 */
export function takeFromBuffer(itemName: string, amount: number, targetSlot: number): number {
    turtle.select(targetSlot)
    for (let [slot, item] of pairs(craftingBufferChest.list())) {
        if (item && item.name == itemName) {
            print(`takeFromBuffer: item ${itemName} in slot ${slot}`)
            if (slot != 1) {
                const [couldMove, err] = moveItemStackToSlotOne(craftingBufferChest, slot)
                if (!couldMove)
                    throw err
            }
            turtle.suckDown(amount)
            amount -= turtle.getItemCount(targetSlot)
            if (amount <= 0)
                return 0
        }
    }
    return amount
}


/**
 * Get items from storage into the crafting buffer chest
 *
 * @return amount unsatisfied by this call
 */
export function pullItemsToBuffer(itemName: string, amountNeeded: number, storage: InventoryAccess, craftingBuffer: InventoryPeripheral): number {
    if (amountNeeded <= 0)
        return 0
    
    for (let invName of storage.inventories) {
        const wrapped = getInventoryOrThrow(invName)
        
        for (let [slot, item] of pairs(wrapped.list())) {
            if (item && item.name == itemName) {
                amountNeeded -= craftingBuffer.pullItems(invName, slot, amountNeeded)
                if (amountNeeded <= 0) {
                    if (amountNeeded < 0)
                        printError("amount needed less than zero after extracting from " + invName)
                    return 0
                }
            }
        }
    }
    
    return amountNeeded
}


/**
 * Find how many of each item in the recipe are required to satisfy this request
 */
export function getUniqueItemAmountsForRecipe(recipe: CraftingRecipe): Record<string, number> {
    const requiredItemsCount: Record<string, number> = {}
    for (let row of recipe.inputs) {
        for (let item of row) {
            if (item && itemNotEmpty(item)) {
                if (!requiredItemsCount[item.name])
                    requiredItemsCount[item.name] = 0
                
                requiredItemsCount[item.name]++
            }
        }
    }
    
    return requiredItemsCount
}


class Stack<T> {
    private head?: StackNode<T>
    
    push(element: T) {
        const node = new StackNode(element)
        if (!this.head) {
            this.head = node
        } else {
            node.next = this.head
            this.head = node
        }
    }
    
    pop(): T | undefined {
        const popped = this.head
        this.head = this.head?.next
        return popped?.value
    }
    
    peek(): T | undefined {
        return this.head?.value
    }
    
    hasNext(): boolean {
        return !!this.head
    }
}

class StackNode<T> {
    constructor(
        public value: T
    ) {}
    
    public next?: StackNode<T>
}