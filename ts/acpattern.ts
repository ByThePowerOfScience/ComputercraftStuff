import {CraftingRecipe, ItemStack, NonEmptyItemStack, RecipeGrid} from "./scripts/autocrafting/autocraft_types";
import {getPatternTable, getRecipeJsonPath, writeRecipeToFile} from "./scripts/autocrafting/autocraft_utils";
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

const inv = getPatternTable()
const recipeOutput = args[0]
const amount = tonumber(args[1]) || 1

let force = false
for (let arg of args) {
    if (arg === "force") {
        force = true
        break;
    }
}


const grid = createFromWorkbench(inv);


for (let i = 2; i < args.length; i += 2) {
    if (args[i]) {
        const substIdx = tonumber(args[i])
        if (!substIdx) {
            i -= 1 // will check the next arg directly rather than skipping
            continue
        }
        
        const substItem = args[i+1];
        if (!substItem || !substItem.includes(":")) {
            throw "Substitution for slot " + substIdx + "must have an argument."
        }
        
        print(`Substituting ${substItem} for slot ${substIdx}`)
        const col = (substIdx % 3) - 1
        const row = math.floor(substIdx / 3)
        grid[row][col] = {
            name: substItem,
            quantity: 1
        } as NonEmptyItemStack
    }
}
const recipe: CraftingRecipe = {
    output: {
        name: recipeOutput,
        quantity: amount
    },
    inputs: grid
}
const path = writeRecipeToFile(recipe, force)
print("Wrote recipe to " + path)
