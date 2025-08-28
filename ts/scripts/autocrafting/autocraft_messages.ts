export interface RednetMessage {
    type: MessageType
}

export enum MessageType {
    STATUS = "status",
    
}

export class TurtleStatusRequest implements RednetMessage {
    public type: MessageType = MessageType.STATUS
}

export enum StatusType {
    WORKING,
    IDLE
}

export class TurtleStatusResponse implements RednetMessage {
    public type: MessageType = MessageType.STATUS
    constructor(
        public status: StatusType
    ) {}
}