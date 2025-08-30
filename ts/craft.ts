import {craftRecipe} from "./scripts/autocrafting/autocraft_main";
import {InventoryAccess} from "./scripts/autocrafting/autocraft_types";
import {getInventoryOrThrow} from "./libs/itemlib";


const [itemName, amountIn = "1"] = [...$vararg]
const amount = parseInt(amountIn)

const storage: InventoryAccess = {
    inventories: ["left"]
}

const craftingBuffer = getInventoryOrThrow("bottom")
craftRecipe({name: itemName, quantity: amount}, storage, craftingBuffer)
print("Done")

// TODO push intermediates back into storage