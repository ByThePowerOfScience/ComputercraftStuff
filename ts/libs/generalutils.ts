
export function isTableEmpty(tbl: LuaTable): boolean {
    return (table && next(tbl) == null)
}

export function tableToString(tbl: any): string {
    const builder: string[] = []
    print_r(tbl, (s) => builder.push(s || ""))
    return table.concat(builder, "\n")
}

export function print_r(t: any, print: (s?: string) => void) {
    const print_r_cache: Record<string, boolean> = {}
    
    function sub_print_r(t: any, indent: string) {
        if (print_r_cache[tostring(t)]) {
            print(indent + "*" + tostring(t))
        } else {
            print_r_cache[tostring(t)] = true
            if (type(t) === "table") {
                for (let [pos, val] of pairs(t)) {
                    pos = pos as string
                    if (type(val) === "table") {
                        print(indent + "[" + pos + "] => " + tostring(t) + " {")
                        sub_print_r(val, indent + string.rep(" ", string.len(pos) + 8))
                        print(indent + string.rep(" ", string.len(pos)+6) + "}")
                    } else if (type(val) === "string") {
                        print(indent + "[" + pos + "] => " + tostring(val))
                    }
                }
            } else {
                print(indent + tostring(t))
            }
        }
    }
    if (type(t) === "table") {
        print(tostring(t) + " {")
        sub_print_r(t, "  ")
        print("}")
    } else {
        sub_print_r(t, "  ")
    }
    print()
}

