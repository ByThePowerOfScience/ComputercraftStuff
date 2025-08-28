import {
    countItem, findFirstIndexOfItem,
    getInventory,
    hasItem,
    moveItemStackOutOfSlot,
    moveItemStackToSlotOne,
    TurtleInventoryUtils
} from "../../libs/itemlib";
import {CraftingRecipe, CraftingRequest, Item, ITEM_EMPTY} from "./autocraft_types";
import { loadJson } from "./autocraft_utils";
import extractItemFromSlot = TurtleInventoryUtils.extractItemFromSlot;

const craftingBufferChest = (() => {
    const it = getInventory("bottom")
    if (!it) {
        throw "No buffer chest found on bottom side."
    }
    return it
})()


const modem = peripheral.find("modem")[0] as WiredModemPeripheral
const turtleName = modem.getNameLocal()

const craftFromInv = (peripheral.find("workbench")[0] as { craft(quantity?: number): LuaMultiReturn<[true, undefined] | [false, string]>;}).craft

/**
 * Will be run by a crafty turtle, which has an inventory to be used as a crafting buffer on its "bottom" side.
 * @param rootRequest The recipe to craft
 * @param inventories The inventory containing all of the items.
 */
function craftRecipe(rootRequest: CraftingRequest, inventories: InventoryAccess) {
    const recipeStack = new Stack<CraftingRequest>()
    recipeStack.push(rootRequest)
    
    // main crafting loop
    while (recipeStack.hasNext()) {
        // tracks if we've already pushed this recipe back onto the stack
        let havePushedBackOntoStack = false
        
        const currentReq = recipeStack.pop()!
        
        const recipe = findRecipe(currentReq.itemName)
        if (!recipe)
            return printError("Could not find recipe for " + currentReq.itemName)
        
        // gather the ingredients and queue up any remaining for crafting
        for (let [itemName, amt] of pairs(getUniqueItemAmountsForRecipe(recipe, currentReq.amount))) {
            const amtToCraft = retrieveItemsFromStorage(itemName, amt, inventories, craftingBufferChest)
            if (amtToCraft > 0) {
                // push this recipe back on to the stack since we can't craft it yet
                if (!havePushedBackOntoStack) {
                    havePushedBackOntoStack = true
                    recipeStack.push(currentReq)
                }
                recipeStack.push({itemName, amount: amtToCraft})
            }
        }
        
        if (!havePushedBackOntoStack) {
            // actually craft the thing
            for (let row = 1; row <= 3; row++) {
                for (let col = 1; col <= 3; col++) {
                    const slotNumber = (row - 1) * 4 + col
                    const recipeItem = recipe[row][col];
                    if (recipeItem !== ITEM_EMPTY) {
                        const amtNotPut = extractItemToTurtleInv(craftingBufferChest, recipeItem.name, recipeItem.amount, slotNumber)
                        if (amtNotPut != 0)
                            throw "Incorrect amount extracted from buffer chest for item " + recipeItem.name
                    }
                }
            }
            const [wasSuccessful, errorMessage] = craftFromInv()
            if (!wasSuccessful) {
                throw "Error crafting " + currentReq.itemName + "; error=\"" + errorMessage + "\""
            }
            craftingBufferChest.pullItems(turtleName, 1)
        }
    }
}

function extractItemToTurtleInv(inv: InventoryPeripheral, itemName: string, amount: number, targetSlot: number): number {
    for (let [slot, item] of pairs(inv.list())) {
        if (item.name == itemName) {
            amount -= inv.pushItems(turtleName, slot, amount, targetSlot)
            if (amount <= 0)
                return 0
        }
    }
    return amount
}


/**
 * Get item from storage into the crafting buffer chest
 * @param itemName
 * @param amountNeeded
 * @param storage
 * @param craftingBuffer
 * @return amount not in the storage
 */
function retrieveItemsFromStorage(itemName: string, amountNeeded: number, storage: InventoryAccess, craftingBuffer: InventoryPeripheral): number {
    for (let invName of storage.inventories) {
        for (let [slot, item] of pairs(peripheral.call(invName, "list"))) {
            if (item.name == itemName) {
                amountNeeded -= craftingBuffer.pullItems(invName, slot as number, amountNeeded)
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

interface InventoryAccess {
    inventories: string[]
}


/**
 * Turns the recipe from a grid of items into an amount needed
 * @param recipe the recipe to craft
 * @param amount Amount of this recipe to craft
 */
function getUniqueItemAmountsForRecipe(recipe: CraftingRecipe, amount: number): Record<string, number> {
    const requiredItemsCount: Record<string, number> = {}
    
    for (let row of recipe) {
        for (let item of row) {
            if (item !== ITEM_EMPTY) {
                if (!requiredItemsCount[item.name])
                    requiredItemsCount[item.name] = 0
                
                requiredItemsCount[item.name] += amount
            }
        }
    }
    
    return requiredItemsCount
}


const recipeDir = "/recipes/"

function findRecipe(itemName: string): CraftingRecipe | undefined {
    const table = loadJson(recipeDir + itemName + ".json")
    return table as CraftingRecipe | undefined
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