import type { Span } from "../source/span"

export enum TokenKind {
    // symbols
    LBracket, // [
    RBracket, // ]
    LParen, // (
    RParen, // )
    Arrow, // ->
    At, // @
    Escape, // "\"
    HeaderBound, // "---"

    // elements
    Timestamp, // "00:00.000"
    Identifier, // abc123
    String, // "hey"
    Number, // 1234
    Boolean, // true/false
}

export interface Token {
    kind: TokenKind
    span: Span
}

export namespace tokens {
    export function create(kind: TokenKind, span: Span): Token {
        return { kind, span }
    }

    export function tostring(token: Token): string {
        const start = token.span.start
        const end = token.span.end
        return `Token(kind: ${TokenKind[token.kind]}, span: ${start.line}:${start.column} -> ${end.line}:${end.column})`
    }
}
