import {craftRecipe} from "./scripts/autocrafting/autocraft_main";
import {getInventory} from "./libs/itemlib";
import {RecipeBill} from "./scripts/autocrafting/autocraft_types";

craftRecipe({name: "minecraft:barrel", quantity: 1}, {inventories: ["top"]}, getInventory("bottom")!)