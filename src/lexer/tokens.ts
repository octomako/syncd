import type { Span } from "../source/span"

export enum TokenKind {
    // symbols
    LBracket, // [
    RBracket, // ]
    LParen, // (
    RParen, // )
    LBrace, // {
    RBrace, // }
    Arrow, // ->
    At, // @
    Eq, // =
    Comma, // ,
    Hash, // #
    Escape, // "\"
    Newline, // \n

    // elements
    Timestamp, // "00:00.000"
    Word, // abc123
    String, // "hey"
    Integer, // 1234
    Float, // 1.32
    Boolean, // true/false

    // sections
    Header,
}

export interface Token {
    kind: TokenKind
    span: Span
}

export namespace tokens {
    export function create(kind: TokenKind, span: Span): Token {
        return { kind, span }
    }

    export function lexeme(source: string, token: Token): string {
        return source.slice(token.span.start.offset, token.span.end.offset)
    }

    export function tostring(token: Token): string {
        const start = token.span.start
        const end = token.span.end

        return `${TokenKind[token.kind]}(${start.line}:${start.column} -> ${end.line}:${end.column})`
    }
}
