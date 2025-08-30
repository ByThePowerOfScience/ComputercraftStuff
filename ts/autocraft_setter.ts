import {CraftingRecipe, ItemStack, RecipeGrid} from "./scripts/autocrafting/autocraft_types";
import {getRecipeJsonPath, writeRecipeToFile} from "./scripts/autocrafting/autocraft_utils";
import {getInventoryOrThrow} from "./libs/itemlib";

function createFromWorkbench(inventory: string): RecipeGrid {
    const wrapped = getInventoryOrThrow(inventory)
    const recipeItems: ItemStack[][] = []
    for (let row = 0; row < 3; row++) {
        recipeItems[row] = []
        for (let col = 0; col < 3; col++) {
            const slotNumber = row * 3 + col
            const itemDetail = wrapped.getItemDetail(slotNumber + 1)
            recipeItems[row][col] = (itemDetail) ? {
                quantity: 1,
                name: itemDetail.name
            } : {
                isEmpty: true
            }
        }
    }
    return recipeItems as RecipeGrid
}

const args = [...$vararg]

const inv = args[0]
const recipeOutput = args[1]
const amount = parseInt(args[2] || "1")
const force = args[3] !== null

const grid = createFromWorkbench(inv);
const recipe: CraftingRecipe = {
    output: {
        name: recipeOutput,
        quantity: amount
    },
    inputs: grid
}
const path = writeRecipeToFile(recipe, force)
print("Wrote file to " + path)
