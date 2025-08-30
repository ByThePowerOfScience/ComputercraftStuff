import {getRecipeJsonPath} from "./scripts/autocrafting/autocraft_utils";


const [name] = [...$vararg]
const path = getRecipeJsonPath(name)
if (!fs.exists(path)) {
    throw "File not found: " + path
} else {
    print("Confirm delete file '" + path + "'? [y/n]")
    const response = io.read()
    if (response === "y") {
        fs.delete(path)
    }
    print("Deleted")
}