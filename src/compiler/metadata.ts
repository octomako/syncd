import { TOML } from "bun"

type HeaderData = Record<string, unknown>

export class HeaderMetadata {
    private source: string
    private root: HeaderData

    constructor(source: string) {
        this.source = source
        this.root = TOML.parse(source) as HeaderData
    }

    get(path: string): unknown {
        let value: unknown = this.root

        for (const key of path.split(".")) {
            if (!isTable(value)) {
                return undefined
            }

            value = value[key]
        }

        return value
    }

    has(path: string): boolean {
        return this.get(path) !== undefined
    }
}

function isTable(value: unknown): value is HeaderData {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}
