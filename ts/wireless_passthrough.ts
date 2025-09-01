import {PROTOCOL as crftProtocol, GRID_CRAFTER_TURTLE} from "./scripts/autocrafting/networking/rednet";

const PROTOCOL = "crafting_passthrough"
const hostname = "passthrough"

rednet.open("front")
rednet.open("left")
rednet.host(PROTOCOL, hostname)

while (true) {
    // receive from the wireless modem
    const [senderId, payload] = rednet.receive(PROTOCOL)
    const [crafter] = rednet.lookup(crftProtocol, GRID_CRAFTER_TURTLE)
    rednet.send(crafter, payload, crftProtocol)
    
    let response
    while (true) {
        const [packetSender, resp] = rednet.receive(crftProtocol)
        if (packetSender === crafter) {
            response = resp
            break;
        }
    }
    
    rednet.send(senderId!, response, PROTOCOL)
}