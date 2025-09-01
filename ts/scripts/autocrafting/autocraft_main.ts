import {
    CraftingRecipe,
    NonEmptyItemStack,
    itemNotEmpty,
    RecipeBill
} from "./autocraft_types";
import {countItem, getInventory, getInventoryOrThrow} from "../../libs/itemlib";
import {getCraftingBuffer} from "./autocraft_utils";
import {Crafters} from "./networking/rednet";
import {
    AskForItemPacket_Request,
    CraftingBufferPlz_Request,
    EmptyMyInventoryPacket_Request
} from "./networking/packets";


const craftFromInv = (peripheral.find("workbench")[0] as { craft(quantity?: number): LuaMultiReturn<[true, undefined] | [false, string]>;}).craft

/**
 * Will be run by a crafty turtle, which has an inventory to be used as a crafting buffer on its "bottom" side.
 * @param rootRequest The recipe to craft
 */
export function craftRecipe(rootRequest: NonEmptyItemStack) {
    const recipeStack = new Stack<RecipeBill>()
    
    recipeStack.push(new RecipeBill(rootRequest.name, rootRequest.quantity))
    print(recipeStack.peek()!.toString())
    
    // main crafting loop
    while (recipeStack.hasNext()) {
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
            const inBuffer = countItem(craftingBufferChest_wrapped, itemName)
            print("Have " + inBuffer + " in buffer")
            itemAmtNeeded -= inBuffer
            const amtLeftToCraft = pullItemsToBuffer(itemName, itemAmtNeeded, craftingBufferChest)
            
            if (amtLeftToCraft > 0) {
                needToCraft.push({name: itemName, quantity: amtLeftToCraft})
                dontHaveEnoughIngredients = true
            }
        }
        
        if (dontHaveEnoughIngredients) {
            for (let {name, quantity} of needToCraft) {
                print(`Not enough ${name} in storage, still need ${quantity}`)
                
                recipeStack.push(new RecipeBill(name, quantity))
            }
        } else {
            
            recipeStack.pop() // remove this recipe from the stack
            // actually craft the thing
            actuallyCraftRecipe(currentBill)
        }
    }
}

const TURTLE_INV_SIZE = 16


function actuallyCraftRecipe(request: RecipeBill) {
    const recipe = request.recipe
    const stackabilityOfIngredients = recipe.inputs.flatMap(it => it).filter(it => !it.isEmpty).map(it => getStackability(it.name!))
    
    const minimumStackability = math.min(stackabilityOfIngredients[0], ...stackabilityOfIngredients.slice(1))
    const numTimesToRun = math.ceil(request.times / minimumStackability)
    
    for (let _ of $range(1, numTimesToRun)) {
        actuallyActuallyCraftRecipe({ recipe: request.recipe, times: math.min(request.times, minimumStackability) })
    }
}

function actuallyActuallyCraftRecipe(request: RecipeBill) {
    print(`Running ${request.recipe.output.name} ${request.times} times.`)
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
    const numStacksProduced = math.ceil((request.recipe.output.quantity * request.times) / getStackability(request.recipe.output.name)) // TODO figure out how to get the max stack size of the given item...
    
    const slotsWithItems: [number, number][] = []
    let count: number
    for (let i of $range(1, 16)) {
        count = turtle.getItemCount(i)
        if (count > 0) {
            slotsWithItems.push([i, count])
        }
    }
    Crafters.emptyInventoryIntoStorage(new EmptyMyInventoryPacket_Request(slotsWithItems, craftingBufferChest))
    turtle.select(1)
}

const craftingBufferChest = getCraftingBuffer()
const craftingBufferChest_wrapped = getInventoryOrThrow(craftingBufferChest)

/**
 * Extract the item from buffer chest to the turtle
 */
export function takeFromBuffer(itemName: string, amount: number, targetSlot: number): number {
    return amount - Crafters.requestItem(new AskForItemPacket_Request(itemName, amount, craftingBufferChest, targetSlot))
}


/**
 * Get items from storage into the crafting buffer chest
 *
 * @return amount unsatisfied by this call
 */
export function pullItemsToBuffer(itemName: string, amountNeeded: number, craftingBuffer: string): number {
    if (amountNeeded <= 0)
        return 0
    
    return amountNeeded - Crafters.requestItemToCraftingBuffer(new CraftingBufferPlz_Request(craftingBuffer, itemName, amountNeeded))[0]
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

const unstackables = [
    "minecraft:bow",
    "sword"
]

const weirdStacks = {
    16: [
        "minecraft:ender_pearl",
        "minecraft:ender_eye"
    ]
}

function getStackability(name: string): number {
    if (unstackables.find(it => name.includes(it)) !== undefined) {
        return 1
    } else {
        for (let [k, v] of pairs(weirdStacks)) {
            if (v.find(it => name.includes(it)) !== undefined) {
                return k
            }
        }
        
        return 64
    }
}
