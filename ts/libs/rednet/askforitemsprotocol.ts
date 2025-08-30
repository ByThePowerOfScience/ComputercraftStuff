const PROTOCOL: string = "askForItems"
const MANAGER_HOSTNAME = "manager"

export function doItemManager() {
    rednet.host(PROTOCOL, MANAGER_HOSTNAME)
    // noinspection InfiniteLoopJS
    while (true) {
        const [senderId, payload, _] = rednet.receive(PROTOCOL)
        const {turtleName, amount, slotNumber, sourceInventory} = payload as ItemRequest
        
        const [amtPushed] = peripheral.call(sourceInventory, "pushItems", turtleName, slotNumber, amount)
        if (!sendRednetResponse(senderId!, amtPushed)) {
            printError(`Could not send response to '${turtleName}'. Requested from ${sourceInventory} from slot ${slotNumber} with amount ${amount}.`)
        }
    }
}

function sendRednetResponse(dest: number, amountPushed: number): boolean {
    const resp: ItemRequestResponse = {amountPushed}
    return rednet.send(dest, resp, PROTOCOL)
}

/**
 * Open rednet in general if it isn't open yet
 */
export function openRednet(modem: string) {
    if (!rednet.isOpen(modem))
        rednet.open(modem)
}

interface ItemRequest {
    turtleName: string
    sourceInventory: string
    slotNumber: number
    amount?: number
    targetSlot?: number
}

interface ItemRequestResponse {
    amountPushed?: number
    errorMessage?: string
}

export function turtle_askForRemoteItems(sourceInventory: string, slot: number, amount: number, targetSlot?: number): number {
    const [modem] = peripheral.find("modem") as LuaMultiReturn<[WiredModemPeripheral]>
    openRednet(peripheral.getName(modem))
    const turtleName = modem.getNameLocal()
    const [dest] = rednet.lookup(PROTOCOL, MANAGER_HOSTNAME)
    if (!dest)
        throw "fuck no host"
    
    const req: ItemRequest = {
        sourceInventory,
        amount,
        slotNumber: slot,
        turtleName,
        targetSlot
    }
    if (!rednet.send(dest, req, PROTOCOL)) {
        throw "Failed to send message for " + textutils.serialiseJSON(req)
    }
    
    const [amt] = rednet.receive(PROTOCOL, 100)
    if (!amt) {
        throw "Timed out waiting for " + textutils.serialiseJSON(req)
    }
    return amt
}