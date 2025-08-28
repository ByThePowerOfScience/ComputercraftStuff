import {CraftingRecipe, Item, ITEM_EMPTY} from "./autocraft_types";

function createFromWorkbench(inventory: string): CraftingRecipe {
    const recipeItems: Item[][] = [[],[],[]]
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
            const slotNumber = row * 3 + col
            const [itemDetail] = peripheral.call(inventory, "getItemDetail", slotNumber + 1)
            recipeItems[row][col] = (itemDetail) ? {
                amount: 1,
                name: itemDetail?.name
            } : ITEM_EMPTY
        }
    }
    return recipeItems
}

const [inv, recipeOutput] = [...$vararg]

const text = textutils.serializeJSON(createFromWorkbench(inv))

const outFileName = `/disc/recipes/${recipeOutput}.json`

const [outFile, errormsg] = io.open(outFileName, 'w')
if (!outFile) {
    printError(errormsg)
} else {
    outFile.write(text)
    outFile.close()
    print("Wrote recipe to " + outFileName)
}
