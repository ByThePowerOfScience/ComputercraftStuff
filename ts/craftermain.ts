import {craftRecipe} from "./scripts/autocrafting/autocraft_main";
import {getInventory} from "./libs/itemlib";
import {
    CraftingBillPacket_Response,
    ItemStack,
    NonEmptyItemStack,
    RecipeBill
} from "./scripts/autocrafting/autocraft_types";
import {openRednet} from "./libs/rednet/askforitemsprotocol";
import {openAsCrafter, PROTOCOL} from "./scripts/autocrafting/networking/rednet";
import {tableToString} from "./libs/generalutils";


openAsCrafter()
rednet.open("modem_0")

while (true) {
    const [sender, _payload] = rednet.receive(PROTOCOL)
    const payload = _payload as NonEmptyItemStack
    if (payload.name === undefined) {
        printError("Invalid request: " + tableToString(_payload))
        continue
    }
    craftRecipe(payload)
    print("Done")
    rednet.send(sender!, new CraftingBillPacket_Response(true))
}