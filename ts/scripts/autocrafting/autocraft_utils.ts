import {CraftingRecipe} from "./autocraft_types";
import {getInventoryOrThrow} from "../../libs/itemlib";

export function loadJson(path: string): any | undefined {
    const [file, errorMsg] = io.open(path, "r")
    if (!file)
        throw "Unable to read file: " + errorMsg
    const data = file.read("*a")
    if (!data)
        return
    const readJson = textutils.unserializeJSON(data)
    file.close()
    return readJson
}

export function sanitizeFileName(fileName: string): string {
    return fileName.replaceAll(":", "$")
}

export function getRecipeJsonPath(itemName: string): string {
    itemName = sanitizeFileName(itemName)
    return `/disk/recipes/${itemName}.json`
}

export function findRecipe(itemName: string): CraftingRecipe | undefined {
    const filePath  = getRecipeJsonPath(itemName)
    if (!fs.exists(filePath))
        return
    return loadJson(filePath) as CraftingRecipe | undefined
}

export function findRecipeOrThrow(itemName: string): CraftingRecipe {
    const tmp = findRecipe(itemName)
    if (!tmp)
        throw `No recipe found for '${itemName}'.`
    return tmp
}

/**
 *
 * @return the path this recipe was written to
 */
export function writeRecipeToFile(recipe: CraftingRecipe, force: boolean = false): string | never {
    const path = getRecipeJsonPath(recipe.output.name)
    if (!force && fs.exists(path)) {
        throw "File already exists: " + path
    }
    const [file, errormsg] = io.open(path, "w")
    if (!file)
        throw "Problem writing to file: " + errormsg
    
    const jsontxt = textutils.serializeJSON(recipe)
    const [tmp, err] = file.write(jsontxt)
    if (!tmp)
        throw err
    file.close()
    return path
}

export function getPatternTable(): string {
    return settings.get("autocrafting.patterntable")
}


export function getCraftingBuffer(): string {
    return settings.get("autocrafting.craftingbuffer")
}