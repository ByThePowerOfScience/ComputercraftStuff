import { getInventoryOrThrow } from "libs/itemlib";
import {ItemLiaison} from "./scripts/autocrafting/networking/rednet";

const liaison = new ItemLiaison(["storagedrawers:controller_slave_3"].map((it) => getInventoryOrThrow(it)).map((it) => [it, 0]))
liaison.mainLoop()