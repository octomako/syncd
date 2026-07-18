import { position, span, type Position } from "../source/span"
import { TokenKind, tokens, type Token } from "./tokens"

export class Tokenizer {
    private readonly source: string

    private cursor = 0
    private line = 1
    private column = 1

    private has_header = false

    constructor(source: string) {
        // normalize CRLF
        this.source = source.replace(/\r\n?/g, "\n")
    }

    public next_token(): Token | null {
        // eat header and parse toml
        if (!this.has_header && this.cursor === 0 && this.source.startsWith("---", this.cursor)) {
            this.has_header = true
            return this.parse_header()
        }

        this.eat_horizontal_whitespace()

        const next = this.peek()
        if (next === null) {
            return null
        }

        if (next == "\n") {
            return this.parse_newline()
        }

        // match number/timestamp
        if (this.is_digit(next)) {
            return this.parse_numeric()
        }

        // match word
        if (this.is_word(next, true)) {
            return this.parse_word()
        }

        // match symbol
        if (this.is_symbol_start(next)) {
            return this.parse_symbol()
        }

        throw "unexpected character"
    }

    public lexeme(token: Token): string {
        return this.source.slice(token.span.start.offset, token.span.end.offset)
    }

    // parsers

    // parse word (alphanum until interrupted)
    private parse_word(): Token {
        const start = this.position()
        this.advance()

        while (true) {
            const next = this.peek()

            if (next === null || !this.is_word(next, false)) {
                break
            }

            this.advance()
        }

        return tokens.create(TokenKind.Word, span.from(start, this.position()))
    }

    // start parsing number or timestamp
    private parse_numeric(): Token {
        const start = this.position()
        this.eat_digits(true)

        let kind: TokenKind
        if (this.peek() == ":") {
            this.parse_timestamp_tail()
            kind = TokenKind.Timestamp
        } else if (this.consume(".")) {
            this.eat_digits(true)
            kind = TokenKind.Float
        } else {
            kind = TokenKind.Integer
        }

        // assert numerical boundary (prevent 1abc or 123:)
        const next = this.peek()
        if (next !== null) {
            // disallow alphanumeric after digits
            if (this.is_word(next, false)) {
                // TODO(diagnostics): unexpected "." after digit
                throw new Error("unimplemented")
            }

            // disable trailing ":" or "."
            if (next === ":" || next === ".") {
                // TODO(diagnostics): trailing "" after timestamp
                throw new Error("unimplemented")
            }
        }

        return tokens.create(kind, span.from(start, this.position()))
    }

    private parse_timestamp_tail(): void {
        this.expect(":")
        this.eat_digits(true, 2)

        if (this.consume(":")) {
            this.eat_digits(true, 2)
        }

        if (this.consume(".")) {
            this.eat_digits(true)
        }
    }

    // parse symbols and fail if no symbol found
    private parse_symbol(): Token {
        const start = this.position()

        const create = (kind: TokenKind, symbol: string) => {
            if (!this.consume(symbol)) {
                // TODO(diagnostics): expected ${symbol} got ''
                throw new Error("unimplemented")
            }

            return tokens.create(kind, span.from(start, this.position()))
        }

        if (this.source.startsWith("->", this.cursor)) {
            return create(TokenKind.Arrow, "->")
        }

        // prettier-ignore
        switch (this.peek()) {
            case "[": return create(TokenKind.LBracket, "[")
            case "]": return create(TokenKind.RBracket, "]")
            case "(": return create(TokenKind.LParen, "(")
            case ")": return create(TokenKind.RParen, ")")
            case "{": return create(TokenKind.LBrace, "{")
            case "}": return create(TokenKind.RBrace, "}")
            case "@": return create(TokenKind.At, "@")
            case "=": return create(TokenKind.Eq, "=")
            case ",": return create(TokenKind.Comma, ",")
            case "#": return create(TokenKind.Hash, "#")
            case "\\": return create(TokenKind.Escape, "\\")
        }

        // only reachable if a case wasnt registered above
        // check if is_symbol and above matches
        throw "unreachable"
    }

    private parse_header(): Token {
        this.expect("---")
        this.parse_newline()

        const toml_start = this.position()

        while (!this.is_header_boundary()) {
            if (this.peek() == null) {
                // TODO(diagnostics): unterminated header
                throw new Error("unimplemented")
            }

            this.advance()
        }

        const toml_end = this.position()
        this.expect("---")
        if (this.peek() !== null) {
            this.parse_newline()
        }

        return tokens.create(TokenKind.Header, span.from(toml_start, toml_end))
    }

    private is_header_boundary(): boolean {
        if (this.column !== 1 || !this.source.startsWith("---", this.cursor)) {
            return false
        }

        const after = this.source.at(this.cursor + 3)
        return after === undefined || after === "\n"
    }

    private parse_newline(): Token {
        const start = this.position()

        if (!this.consume("\n")) {
            throw new Error("Expected newline")
        }

        return tokens.create(TokenKind.Newline, span.from(start, this.position()))
    }

    // navigation and inspection

    private peek(): string | null {
        if (this.cursor >= this.source.length) {
            return null
        }
        return this.source.charAt(this.cursor)
    }

    private advance(): string | null {
        const char = this.peek()
        if (char === null) {
            return null
        }

        if (char === "\n") {
            this.line += 1
            this.column = 1
        } else {
            this.column++
        }

        this.cursor++
        return char
    }

    private consume(expected: string): boolean {
        if (!this.source.startsWith(expected, this.cursor)) {
            return false
        }

        for (let i = 0; i < expected.length; i++) {
            this.advance()
        }

        return true
    }

    private expect(expected: string): void {
        if (!this.consume(expected)) {
            // TODO: throw error if not the same
            throw new Error("unimplemented")
        }
    }

    // helpers

    private position(): Position {
        return position.create(this.line, this.column, this.cursor)
    }

    private eat_horizontal_whitespace(): void {
        while (this.peek() === " " || this.peek() === "\t") {
            this.advance()
        }
    }

    private eat_digits(required = false, count?: number): void {
        if (required && !this.is_digit(this.peek())) {
            // TODO(diagnostics): expected digit(s) here
            throw new Error("unimplemented")
        }

        let counter = 0
        while (this.is_digit(this.peek())) {
            counter++
            this.advance()
        }

        if (count !== undefined && counter !== count) {
            // TODO(diagnostics): expected exactly n digit(s)
            throw new Error("unimplemented")
        }
    }

    private is_symbol_start(value: unknown): boolean {
        if (typeof value !== "string") {
            return false
        }

        return (
            value === "[" ||
            value === "]" ||
            value === "(" ||
            value === ")" ||
            value === "{" ||
            value === "}" ||
            value === "@" ||
            value === "=" ||
            value === "," ||
            value === "#" ||
            value === "\\" ||
            value === "-"
        )
    }

    private is_digit(value: unknown): boolean {
        if (typeof value !== "string") {
            return false
        }

        return /[0-9]/.test(value)
    }

    private is_word(value: unknown, is_beginning: boolean): boolean {
        if (typeof value !== "string") {
            return false
        }

        if (is_beginning && /[0-9]/.test(value)) {
            return false
        }

        return /[a-zA-Z0-9_]/.test(value)
    }
}
