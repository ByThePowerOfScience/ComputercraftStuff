import {createGotoStatement} from "@jackmacwindows/typescript-to-lua";
import {tableToString} from "./generalutils";

export function getInventory(side: string): InventoryPeripheral | undefined {
    return peripheral.wrap(side) as (InventoryPeripheral | undefined)
}

export function getInventoryOrThrow(side: string): InventoryPeripheral | never {
    const it = peripheral.wrap(side)
    if (!it || !isInventoryPeripheral(it)) {
        throw "Invalid inventory: '" + side + "'"
    }
    return it
}

export function isInventoryPeripheral(it: IPeripheral): it is InventoryPeripheral {
    const types = peripheral.getType(it)
    for (let it of types) {
        if (it === "inventory")
            return true
    }
    return false
}

export function countItem(peripheral: InventoryPeripheral, itemName: string): number {
    let count = 0
    for (let [_, item] of pairs(peripheral.list())) {
        if (item.name == itemName)
            count += item.count
    }
    return count
}

export function hasItem(inv: InventoryPeripheral, itemName: string): boolean {
    const list = inv.list()
    for (let [_, item] of pairs(list)) {
        if (item.name == itemName) {
            return true
        }
    }
    return false
}

export function findFirstIndexOfItem(inv: InventoryPeripheral, itemName: string): number | null {
    for (let [slot, item] of pairs(inv.list())) {
        if (item.name == itemName) {
            return slot
        }
    }
    return null
}

/**
 *
 * @param inv
 * @param itemName
 * @param amount
 * @param targetInv
 * @param targetSlot
 * @return amount successfully extracted from this container
 */
export function extractItemByName(inv: InventoryPeripheral, itemName: string, amount: number, targetInv: string, targetSlot?: number): number {
    print(`ExtractItemByName: [inv=${peripheral.getName(inv)},itemName=${itemName},amount=${amount},targetInv=${targetInv},targetSlot=${targetSlot}]`)
    const amtRequested = amount
    
    for (let [slot, item] of pairs(inv.list())) {
        if (item.name === itemName) {
            const oldamt = amount
            amount -= inv.pushItems(targetInv, slot, amount, targetSlot)
            if (oldamt !== amount) {
                print(`Pushed ${oldamt - amount} from ${peripheral.getName(inv)} slot ${slot} to ${targetInv} slot ${targetSlot}`)
            }
            if (amount <= 0)
                return amtRequested
        }
    }
    return amtRequested - amount
}

/**
 * Moves an item within this inventory.
 *
 * @param inventory The inventory acted upon
 * @param from The slot of the item to move.
 * @param to The slot number in this inventory to move the item to.
 * @return number of items successfully moved
 */
export function moveItemWithinInventory(inventory: InventoryPeripheral, from: number, to: number): number {
    const invName = peripheral.getName(inventory);
    print(`Moving item in ${invName} from ${from} to ${to}.`)
    return inventory.pushItems(invName, from, undefined, to)
}

export function isSlotEmpty(invList: {[idx: number] : SlotDetail}, slot: number): boolean {
    return !invList[slot] || (invList[slot].count == 0)
}

/**
 * Takes the item in `slot` and moves it to somewhere else in the inventory,
 * merging it into the first slot it can find that will take it or else putting it in an empty slot.
 *
 * @param inventory
 * @param targetSlot
 * @param onlyAfterSlot Whether the item should only be placed into slots located AFTER that slot. If false (default), the item can be placed in any slot from [1, targetSlot) + (targetSlot, containerSize]
 * @return if the stack was able to be moved out of the target slot
 */
export function moveItemStackOutOfSlot(inventory: InventoryPeripheral, targetSlot: number, onlyAfterSlot: boolean = false): LuaMultiReturn<[boolean] | [undefined, string]>{
    const list = inventory.list()
    
    const targetItem = list[targetSlot]
    if (!targetItem)
        return $multi(undefined, "no item in target slot " + targetSlot)
    
    // find valid slot that it can merge into
    for (let [currentSlot, currentItem] of pairs(list)) {
        if (currentSlot == targetSlot || !currentItem) {
            continue
        }
        
        if (currentItem.name == targetItem.name) {
            const amtMoved = moveItemWithinInventory(inventory, targetSlot, currentSlot)
            if (amtMoved > 0) {
                // check if there's still stuff left over
                if (!isSlotEmpty(list, targetSlot))
                    continue
                else
                    return $multi(true)
            }
        }
    }
    
    // if no slot available to merge, move to empty slot
    const emptySlot = findFirstEmptySlot(inventory)
    if (emptySlot) {
        moveItemWithinInventory(inventory, targetSlot, emptySlot)
        if (!inventory.list()[targetSlot])
            return $multi(true)
        else
            return $multi(undefined, "Item still in target slot after moving to empty slot")
    } else {
        return $multi(undefined, "No empty slot found")
    }
}

/**
 * Find the first empty slot index in the inventory, or else null
 */
export function findFirstEmptySlot(inventory: InventoryPeripheral): LuaIndex | null {
    const list = inventory.list()
    const size = inventory.size()
    
    for (let i = 1; i <= size; ++i) {
        if (!list[i])
            return i
    }
    
    return null
}


/**
 * Does two things:
 * 1. Moves the itemstack currently in slot 1 out of slot 1, either merging it into the first available valid slot or into the first available empty slot
 * 2. Moves the itemstack in targetSlot to slot 1, if possible.
 *
 * @param inventory the inventory peripheral to act on
 * @param targetSlot the slot the item to be moved to slot 1 is currently in
 * @return True if operation was successful, false if operation was unsuccessful, and null if the item can't be moved to slot 1 at all
 */
export function moveItemStackToSlotOne(inventory: InventoryPeripheral, targetSlot: LuaIndex): LuaMultiReturn<[boolean] | [undefined, string]> {
    if (targetSlot == 1)
        return $multi(true)
    
    let list: LuaArray<SlotDetail> = inventory.list()
    
    if (list[1] !== undefined) {
        const [couldMove, err] = moveItemStackOutOfSlot(inventory, 1)
        // list = inventory.list()
        if (!couldMove)
            return $multi(undefined, `Unable to move itemstack ${tableToString(list[1])} out of slot 1. Caused by: '${err}'`)
    }
    
    if (moveItemWithinInventory(inventory, targetSlot, 1) === 0) {
        return $multi(undefined, "Number of items moved = 0")
    } else {
        list = inventory.list()
        if (list[targetSlot]) {
            return $multi(undefined, "Stuff still in old slot " + targetSlot)
        }
        if (!list[1]) {
            return $multi(undefined, "Nothing in slot 1 after operation")
        }
    }
    return $multi(true)
}