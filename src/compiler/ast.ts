import type { Span } from "@compiler/source/span"

export type Node = Declaration | Statement | Content | Literal

export interface Document {
    header?: Header
    cues: Cue[]
}

// declarations //

export type Declaration = Header

// ---
// title = "test"
// ---
export interface Header extends Base {
    metadata: HeaderMetadata
}

export type HeaderMetadata = Record<string, unknown>

// statements //

export type Statement = Cue

// [00:00 -> 00:04] Hello world!
export interface Cue extends Base {
    timestamp: Timestamp
    content: Content[]
}

// content //

export type Content = Word

// Hello(300)
export interface Word extends Base {
    content: string
    timing?: number
}

// components //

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

// literals //

export type Literal = Integer | Duration

export interface Duration extends Base {
    value: Integer
    unit: DurationUnit
}

export type DurationUnit = "ms" | "s" | "m" | "h"

export interface Integer extends Base {
    lexeme: string
}

// types //

interface Stmt extends Base {}

interface Expr extends Base {}

interface Base {
    span: Span
}
