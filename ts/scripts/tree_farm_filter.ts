import {getInventory} from "../libs/itemlib";


export function filterItem(inputFace: string, outputFace: string, itemName: string, delay: number = 300) {
    const input = getInventory(inputFace)
    const inputList = input?.list()
    if (!input || !inputList) {
        printError("No inventory found for peripheral '" + inputFace + "'.")
        return
    }
    let amtPushed = 0
    // noinspection InfiniteLoopJS
    while (true) {
        for (let [slot, item] of pairs(inputList)) {
            if (item.name == itemName) {
                amtPushed += input.pushItems(outputFace, slot)
            }
            print("found " + item.name + " in slot " + slot)
        }
        if (amtPushed == 0) {
            print("Nothing moved.")
        } else {
            print("Moved " + amtPushed)
        }
        amtPushed = 0
        sleep(delay)
    }
}