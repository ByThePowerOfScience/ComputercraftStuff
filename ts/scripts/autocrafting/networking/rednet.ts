import {getOwnName, getResponse_safe, isTable} from "libs/rednet/utils";
import {InventoryAccess, ItemStack, NonEmptyItemStack} from "../autocraft_types";
import {
    AskForItemPacket_Request,
    AskForItemPacket_Response, CraftingBufferPlz_Request, CraftingBufferPlz_Response,
    EmptyMyInventoryPacket_Request, EmptyMyInventoryPacket_Response,
    GenericResponse
} from "./packets";
import {extractItemByName, getInventory} from "../../../libs/itemlib";

export const PROTOCOL = "autocrafting"

export const GRID_CRAFTER_TURTLE = "crafter"
export const PROCESSING_RECIPE_HANDLER = "processing"
export const ITEM_LIAISON = "item_liaison"

export function connectToRednet(modem?: string) {
    if (!modem) {
        peripheral.find("modem", rednet.open as any)
    } else {
        rednet.open(modem)
    }
}

export function openAsCrafter() {
    connectToRednet()
    rednet.host(PROTOCOL, GRID_CRAFTER_TURTLE)
}

export function openAsItemLiaison() {
    connectToRednet()
    rednet.host(PROTOCOL, ITEM_LIAISON)
}

export function getItemLiaisonId(): number {
    const [itemHandlerId] = rednet.lookup(PROTOCOL, ITEM_LIAISON);
    if (!itemHandlerId) {
        throw "No item handler found."
    }
    return itemHandlerId
}

export function sendCraftingBill(itemName: string, amount: number) {
    const [crafter] = rednet.lookup(PROTOCOL, GRID_CRAFTER_TURTLE)
    rednet.send(crafter, {name: itemName, quantity: amount} as NonEmptyItemStack, PROTOCOL)
}

export namespace Crafters {
    /**
     * Requests that an item from a container be put directly into the turtle's inventory.
     */
    export function requestItem(req: AskForItemPacket_Request): number {
        rednet.send(getItemLiaisonId(), req, PROTOCOL)
        const payload = getResponse_safe(PROTOCOL, AskForItemPacket_Response.isInstance, 30)
        if (payload.errorMessage !== undefined || payload.amountTransferred === undefined) {
            throw "Error requesting item: " + payload.errorMessage
        }
        return payload.amountTransferred
    }
    
    export function emptyInventoryIntoStorage(req: EmptyMyInventoryPacket_Request): LuaMultiReturn<[boolean, string | undefined]> {
        rednet.send(getItemLiaisonId(), req, PROTOCOL)
        // simple await response
        const response = getResponse_safe(PROTOCOL, EmptyMyInventoryPacket_Response.isInstance);
        return $multi(response.didAction, response.errorMsg)
    }
    
    export function requestItemToCraftingBuffer(req: CraftingBufferPlz_Request): LuaMultiReturn<[number, string | undefined]> {
        rednet.send(getItemLiaisonId(), req, PROTOCOL)
        const payload = getResponse_safe(PROTOCOL, CraftingBufferPlz_Response.isInstance, 30)
        return $multi(payload.amountExtracted, payload.errorMsg)
    }
}


export class ItemLiaison {
    public inventories: InventoryAccess
    constructor(inventories: [InventoryPeripheral, number][]) {
        this.inventories = new InventoryAccess(inventories)
    }
    
    public mainLoop() {
        openAsItemLiaison()
        // noinspection InfiniteLoopJS
        while (true) {
            const [senderId, payload] = rednet.receive(PROTOCOL)
            if (!senderId)
                throw "Received orphan message?"
            
            
            print("Received request from " + senderId)
            
            let response: any
            if (EmptyMyInventoryPacket_Request.isInstance(payload)) {
                
                response = this.emptyTurtleInventory(payload)
            } else if (AskForItemPacket_Request.isInstance(payload)) {
                print("Handling 'ask for item' request")
                response = this.giveTurtleItem(payload)
            } else if (CraftingBufferPlz_Request.isInstance(payload)) {
                print("Handling 'crafting buffer' request")
                response = this.moveToCraftingBuffer(payload)
            }
            print("Sending response")
            rednet.send(senderId, response, PROTOCOL)
        }
    }
    
    giveTurtleItem(req: AskForItemPacket_Request): AskForItemPacket_Response {
        const {turtleName, itemName, amount, toOurSlot: turtleSlot, from: fromInvName} = req
        print("")
        const turtleInv = getInventory(turtleName)
        if (!turtleInv)
            return new AskForItemPacket_Response(undefined, turtleName + " is not a valid inventory.")
        
        if (fromInvName !== undefined) {
            const fromInv = getInventory(fromInvName)
            if (!fromInv)
                return new AskForItemPacket_Response(undefined, fromInv + " is not a valid inventory.")
            return new AskForItemPacket_Response(extractItemByName(fromInv, itemName, amount, turtleName, turtleSlot))
        }
        
        return new AskForItemPacket_Response(this.inventories.extractItem(itemName, amount, turtleInv, turtleSlot))
    }
    
    emptyTurtleInventory(req: EmptyMyInventoryPacket_Request): EmptyMyInventoryPacket_Response {
        const {turtleName, slots, targetInv: targetInv_} = req
        print("Handling 'empty inventory' request from " + turtleName)
        
        const targetInvWrapper = (targetInv_ !== undefined) && getInventory(targetInv_)
        
        let couldFullyEmpty = true
        for (let [slotIdx, itemCount] of slots) {
            print("dumping slot " + slotIdx)
            
            if (!targetInvWrapper) {
                const amtInserted = this.inventories.insertItem(turtleName, slotIdx, itemCount)
                if (amtInserted !== itemCount) {
                    couldFullyEmpty = false
                }
            } else {
                const amtInserted = targetInvWrapper.pullItems(turtleName, slotIdx, itemCount)
                if (amtInserted !== itemCount) {
                    couldFullyEmpty = false
                }
            }
        }
        
        return new EmptyMyInventoryPacket_Response(couldFullyEmpty)
    }
    
    moveToCraftingBuffer(req: CraftingBufferPlz_Request): CraftingBufferPlz_Response {
        const {craftingBufferName, itemName, amount} = req
        print(`Handling crafiting buffer request for buffername ${craftingBufferName}, item name ${itemName}, amt ${amount}`)
        const targetInv = getInventory(craftingBufferName)
        if (!targetInv) {
            return new CraftingBufferPlz_Response(0, craftingBufferName + " is not an inventory.")
        }
        const amt = this.inventories.extractItem(itemName, amount, targetInv)
        return new CraftingBufferPlz_Response(amt)
    }
}

