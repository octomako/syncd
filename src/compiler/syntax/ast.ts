import type { Span } from "@compiler/source/span"

interface Node {
    span: Span
}

export interface Document extends Node {
    declarations: Declaration[]
}

type Declaration = Header | Line

// ---
// title = "test"
// ---
export interface Header extends Node {}

// [00:00 -> 00:04] Hello world!
export interface Line extends Node {
    timestamp: Timestamp
    words: Word[]
}

// Hello(300)
export interface Word extends Node {
    content: string
    timing?: number
}

// [00:00.000 -> 00:00.000]
export interface Timestamp extends Node {
    start: Timecode
    end?: Timecode
}

// 000:00:00.000
export interface Timecode extends Node {
    hour?: number
    minute: number
    second: number
    millisecond?: number
}
