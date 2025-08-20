import {assert} from "@jackmacwindows/typescript-to-lua/dist/utils";

export function isTableEmpty(tbl: LuaTable): boolean {
    assert(tbl != null, "table is nil")
    return (next(tbl) == null)
}