import {craftRecipe} from "./scripts/autocrafting/autocraft_main";
import {InventoryAccess} from "./scripts/autocrafting/autocraft_types";
import {getInventoryOrThrow} from "./libs/itemlib";
import {openAsCrafter} from "./scripts/autocrafting/networking/rednet";


const [itemName, amountIn = "1"] = [...$vararg]
const amount = parseInt(amountIn)



openAsCrafter()

craftRecipe({name: itemName, quantity: amount})
print("Done")

// TODO push intermediates back into storage