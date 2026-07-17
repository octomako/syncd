import { position, span, type Span } from "../source/span"
import { TokenKind, tokens, type Token } from "./tokens"

export class Tokenizer {
    private cursor = 0
    private line = 1
    private column = 1

    constructor(private readonly source: string) {}

    public next_token(): Token | null {
        this.eat_whitespace()

        const next = this.peek()
        if (next === null) {
            return null
        }

        // match identifier
        if (this.is_identifier(next, true)) {
            return this.parse_identifier()
        }

        // match number/timestamp
        if (this.is_digit(next)) {
            return this.parse_numeric()
        }

        // match symbol
        if (this.is_symbol_start(next)) {
            return this.parse_symbol()
        }

        throw "unexpected character"
    }

    // parsers

    // parse identifier (alpha then alphanum until interrupted)
    private parse_identifier(): Token | null {
        const start = this.position()
        this.advance()

        while (true) {
            const next = this.peek()

            if (next === null || !this.is_identifier(next, false)) {
                break
            }

            this.advance()
        }

        return tokens.create(TokenKind.Identifier, span.from(start, this.position()))
    }

    // start parsing number or timestamp
    private parse_numeric(): Token | null {
        const start = this.position()
        this.eat_digits(true)

        let kind
        if (this.peek() == ":") {
            this.parse_timestamp_tail()
            kind = TokenKind.Timestamp
        } else {
            kind = TokenKind.Number
        }

        // assert numerical boundary (prevent 1abc or 123:)
        const next = this.peek()
        if (next !== null) {
            // disallow alphanumeric after digits
            if (this.is_identifier(next, false)) {
                // TODO(diagnostics): unexpected "." after digit
                throw "unimplemented"
            }

            // disable trailing ":" or "."
            if (kind === TokenKind.Timestamp && (next === ":" || next === ".")) {
                // TODO(diagnostics): trailing "" after timestamp
                throw "unimplemented"
            }
        }

        return tokens.create(kind, span.from(start, this.position()))
    }

    private parse_timestamp_tail() {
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
                throw "unimplemented"
            }

            return tokens.create(kind, span.from(start, this.position()))
        }

        if (this.source.startsWith("---", this.cursor)) {
            return create(TokenKind.HeaderBound, "---")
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
            case "@": return create(TokenKind.At, "@")
            case "\\": return create(TokenKind.Escape, "\\")
        }

        // only reachable if a case wasnt registered above
        // check if is_symbol and above matches
        throw "unreachable"
    }

    // navigation and inspection

    private peek(): string | null {
        if (this.cursor >= this.source.length) {
            return null
        }
        return this.source.charAt(this.cursor)
    }

    private peek2(): string | null {
        const cursor = this.cursor + 1
        if (cursor >= this.source.length) {
            return null
        }
        return this.source.charAt(cursor)
    }

    private peek3(): string | null {
        const cursor = this.cursor + 2
        if (cursor >= this.source.length) {
            return null
        }
        return this.source.charAt(cursor)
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

    private expect(expected: string) {
        const actual = this.peek()

        if (actual !== expected) {
            // TODO: throw error if not the same
            throw "unimplemented"
        }

        this.advance()
    }

    // helpers

    private position() {
        return position.create(this.line, this.column)
    }

    private eat_whitespace() {
        while (true) {
            const next = this.peek()
            if (next === null || !/\s/.test(next)) {
                break
            }
            this.advance()
        }
    }

    private eat_digits(required = false, count?: number) {
        if (required && !this.is_digit(this.peek())) {
            // TODO(diagnostics): expected digit(s) here
            throw "unimplemented"
        }

        let counter = 0
        while (this.is_digit(this.peek())) {
            counter++
            this.advance()
        }

        if (count !== undefined && counter !== count) {
            // TODO(diagnostics): expected exactly n digit(s)
            throw "unimplemented"
        }
    }

    private is_symbol_start(value: unknown) {
        if (typeof value !== "string") {
            return false
        }

        return (
            value === "[" ||
            value === "]" ||
            value === "(" ||
            value === ")" ||
            value === "@" ||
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

    private is_identifier(value: unknown, is_beginning: boolean): boolean {
        if (typeof value !== "string") {
            return false
        }

        if (is_beginning && /[0-9]/.test(value)) {
            return false
        }

        return /[a-zA-Z0-9_]/.test(value)
    }
}
