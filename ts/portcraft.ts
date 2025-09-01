import {PROTOCOL, sendCraftingBill} from "./scripts/autocrafting/networking/rednet";

rednet.open("back")

const [itemName, amount] = [...$vararg]

sendCraftingBill(itemName, tonumber(amount)!)