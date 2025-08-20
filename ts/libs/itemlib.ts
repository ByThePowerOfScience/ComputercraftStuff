import {createGotoStatement} from "@jackmacwindows/typescript-to-lua";

export function getInventory(side: string): InventoryPeripheral | undefined {
    return peripheral.wrap(side) as (InventoryPeripheral | undefined)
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
 * Moves an item within this inventory.
 *
 * @param inventory The inventory acted upon
 * @param from The slot of the item to move.
 * @param to The slot number in this inventory to move the item to.
 * @return number of items successfully moved
 */
export function moveItem(inventory: InventoryPeripheral, from: number, to: number): number {
    return inventory.pushItems(peripheral.getName(inventory), from, undefined, to)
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
export function moveItemStackOutOfSlot(inventory: InventoryPeripheral, targetSlot: number, onlyAfterSlot: boolean = false): boolean {
    const list = inventory.list()
    
    const targetItem = list[targetSlot]
    if (!targetItem)
        return false
    
    // find valid slot that it can merge into
    for (let [currentSlot, currentItem] of pairs(list)) {
        if (currentSlot == targetSlot || !currentItem) {
            continue
        }
        
        if (currentItem.name == targetItem.name) {
            const amtMoved = moveItem(inventory, targetSlot, currentSlot)
            if (amtMoved > 0) {
                // check if there's still stuff left over
                if (!isSlotEmpty(list, targetSlot))
                    continue
                else
                    return true
            }
        }
    }
    
    // if no slot available to merge, move to empty slot
    const emptySlot = findFirstEmptySlot(inventory)
    if (emptySlot) {
        moveItem(inventory, targetSlot, emptySlot)
        return !list[targetSlot]
    } else {
        return false
    }
}

/**
 * Find the first empty slot index in the inventory, or else null
 */
export function findFirstEmptySlot(inventory: InventoryPeripheral): number | null {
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
export function moveItemStackToSlotOne(inventory: InventoryPeripheral, targetSlot: number): boolean | null {
    if (targetSlot == 1)
        return true
    
    const list = inventory.list()
    if (!list[1]) {
        return moveItem(inventory, targetSlot, 1) > 0
    }
    
    if (!moveItemStackOutOfSlot(inventory, 1)) {
        return false
    }
    
    if (moveItem(inventory, targetSlot, 1) === 0) {
        return null
    } else {
        return !list[targetSlot] && !!list[1];
    }
}

export namespace TurtleInventoryUtils {
    /**
     * NOTE: Only stable with vanilla inventories
     * @param face
     * @param slot
     */
    export function extractItemFromSlot(face: string, slot: number): boolean {
        const inv = getInventory(face)
        if (!inv)
            return false
        
        if (!moveItemStackToSlotOne(inv, slot))
            return false
        
        return !!turtle.suck()
    }
}