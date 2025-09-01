import {getOwnName, isTable} from "../../../libs/rednet/utils";

export class TurtlePacket {
    public turtleName: string = getOwnName()
    constructor(public type: string) {}
    
    public static isInstance(this: void, it: any): it is TurtlePacket {
        return type(it) === "table" && (it as TurtlePacket).turtleName !== undefined && (it as TurtlePacket).type !== undefined
    }
}

export class AskForItemPacket_Request extends TurtlePacket {
    public static TYPE: string = "ask_for_item"
    
    constructor(
        /**
         * The inventory we're asking for items from
         */
        public itemName: string,
        public amount: number,
        public from?: string,
        public toOurSlot?: number
    ) {
        super(AskForItemPacket_Request.TYPE)
    }
    
    public toString(): string {
        return `AskForItemPacket[turtleName=${this.turtleName},itemName=${this.itemName},amount=${this.amount},from=${this.from},toOurSlot=${this.toOurSlot}]`
    }
    
    public static isInstance(this: void, it: any): it is AskForItemPacket_Request {
        return TurtlePacket.isInstance(it) && it.type === AskForItemPacket_Request.TYPE
    }
}

export class AskForItemPacket_Response {
    constructor(
        public amountTransferred?: number,
        public errorMessage?: string
    ) {}
    
    public static isInstance(this: void, it: any): it is AskForItemPacket_Response {
        return (it as AskForItemPacket_Response).amountTransferred !== undefined
    }
}

export class EmptyMyInventoryPacket_Request extends TurtlePacket {
    public static TYPE: string = "empty_my_inventory"
    constructor(
        /**
         * Slots to clear: their index and number of items within them
         */
        public slots: [LuaIndex, number][],
        public targetInv?: string
    ) {
        super(EmptyMyInventoryPacket_Request.TYPE)
    }
    
    public static isInstance(this: void, it: any): it is EmptyMyInventoryPacket_Request {
        return TurtlePacket.isInstance(it) && it.type === EmptyMyInventoryPacket_Request.TYPE
    }
}

export class GenericResponse {
    constructor(
        public responseType: string,
        public didAction: boolean,
        public errorMsg?: string
    ) {}
    
    public static isInstance(this: void, it: any, type?: string): it is GenericResponse {
        return isTable(it) && (type ? (it as GenericResponse).responseType === type : (it as GenericResponse).responseType !== undefined)
    }
}

export class EmptyMyInventoryPacket_Response extends GenericResponse {
    public static TYPE = "emptyMyInventory"
    constructor(
        didEmpty: boolean,
        error?: string
    ) {
        super(EmptyMyInventoryPacket_Response.TYPE, didEmpty, error)
    }
    
    public static isInstance(this: void, it: any): it is EmptyMyInventoryPacket_Response {
        return GenericResponse.isInstance(it, EmptyMyInventoryPacket_Response.TYPE)
    }
}


/**
 * Packet for a turtle asking the item liaison to move an item to its crafting buffer
 */
export class CraftingBufferPlz_Request {
    constructor(
        public craftingBufferName: string,
        public itemName: string,
        public amount: number
    ) {}
    
    public static isInstance(this: void, it: any): it is CraftingBufferPlz_Request {
        return isTable(it) && (it as CraftingBufferPlz_Request).craftingBufferName !== undefined
    }
}

export class CraftingBufferPlz_Response extends GenericResponse {
    public static TYPE: string = "craftingBufferPlz"
    
    constructor(
        public amountExtracted: number,
        err?: string
    ) {
        super(CraftingBufferPlz_Response.TYPE, true, err)
    }
    
    public static isInstance(this: void, it: any): it is CraftingBufferPlz_Response {
        return GenericResponse.isInstance(it, CraftingBufferPlz_Response.TYPE)
    }
}