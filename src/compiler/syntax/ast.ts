import type { Span } from "@compiler/source/span"

export type Node = Document | Header | Cue | Timestamp | Timecode | Word

export interface Document {
    header?: Header
    cues: Cue[]
}

// ---
// title = "test"
// ---
export interface Header extends Base {
    metadata: HeaderMetadata
}

export type HeaderMetadata = Record<string, unknown>

// [00:00 -> 00:04] Hello world!
export interface Cue extends Base {
    timestamp: Timestamp
    content: Content[]
}

// [00:00.000 -> 00:00.000]
export interface Timestamp extends Base {
    start: Timecode
    end?: Timecode
}

// 000:00:00.000
export interface Timecode extends Base {
    hour?: number
    minute: number
    second: number
    millisecond?: number
}

export type Content = Word

// Hello(300)
export interface Word extends Base {
    content: string
    timing?: number
}

interface Base {
    span: Span
}
