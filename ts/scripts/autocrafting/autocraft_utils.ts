export function loadJson(path: string): object | undefined {
    const [file] = io.open(path, "r")
    if (!file)
        return
    const data = file.read("*a")
    if (!data)
        return
    const readJson = textutils.unserializeJSON(data)
    file.close()
    return readJson
}

