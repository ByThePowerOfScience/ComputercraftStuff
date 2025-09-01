
export function getModem(side?: string): WiredModemPeripheral {
    const modem = side ? peripheral.wrap(side) as ModemPeripheral : peripheral.find("modem")[0] as ModemPeripheral
    if (!modem)
        throw "No modem found."
    return modem as WiredModemPeripheral
}

export function getOwnName(modem: WiredModemPeripheral = getModem()): string {
    return modem.getNameLocal()
}

export type TypeValidator<T> = (it: any) => it is T

export function getResponse_safe<T>(protocol: string, typeValidator: TypeValidator<T> = ((_) => true) as TypeValidator<T>, timeout?: number): T {
    const [sender, payload, _] = rednet.receive(protocol, 30)
    if (!sender)
        throw "Timed out waiting for response from item liaison."
    if (!typeValidator(payload))
        throw "Invalid response packet received."
    return payload
}

export function isTable(it: any): boolean {
    return type(it) === "table"
}