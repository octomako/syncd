import type { Span } from "@compiler/source/span"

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

    // label
    EndOfFile,
    Error,
}

export const SYMBOLS: ReadonlyArray<readonly [string, TokenKind]> = [
    ["->", TokenKind.Arrow],
    ["[", TokenKind.LBracket],
    ["]", TokenKind.RBracket],
    ["(", TokenKind.LParen],
    [")", TokenKind.RParen],
    ["{", TokenKind.LBrace],
    ["}", TokenKind.RBrace],
    ["@", TokenKind.At],
    ["=", TokenKind.Eq],
    [",", TokenKind.Comma],
    ["#", TokenKind.Hash],
    ["\\", TokenKind.Escape],
]

export class Token {
    constructor(
        public kind: TokenKind,
        public span: Span,
    ) {}

    public lexeme(source: string, token: Token): string {
        return source.slice(token.span.start.offset, token.span.end.offset)
    }

    public tostring(token: Token): string {
        const start = token.span.start
        const end = token.span.end

        return `${TokenKind[token.kind]}(${start.line}:${start.column} -> ${end.line}:${end.column})`
    }

    public static eof(span: Span) {
        return new Token(TokenKind.EndOfFile, span)
    }

    public static error(span: Span) {
        return new Token(TokenKind.Error, span)
    }
}
