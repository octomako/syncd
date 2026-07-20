import { Emitter } from "@compiler/diagnostics/emitter"
import { Position, Span } from "@compiler/source/span"
import { TokenKind, Token, SYMBOLS } from "./tokens"

export class Tokenizer {
    private cursor = 0
    private line = 1
    private column = 1

    private has_header = false

    constructor(
        private readonly source: string,
        private readonly emitter: Emitter,
    ) {}

    public next(): Token {
        // eat header and parse toml
        if (!this.has_header && this.cursor === 0 && this.is_header_boundary()) {
            this.has_header = true
            return this.parse_header()
        }

        this.eat_horizontal_whitespace()

        const next = this.peek()
        if (next === null) {
            return Token.eof(Span.cursor(this.position()))
        }

        if (next == "\n") {
            return this.parse_newline()
        }

        // match number/timestamp
        if (this.is_digit(next)) {
            return this.parse_numeric()
        }

        // match word
        if (this.is_word_start(next)) {
            return this.parse_word()
        }

        // match symbol
        if (this.is_symbol()) {
            return this.parse_symbol()
        }

        // detect if there are more unexpected character(s)
        const characters: string[] = []
        const start = this.position()

        while (true) {
            const next = this.peek()

            if (
                next === null ||
                next === "\t" ||
                next === "\n" ||
                next === " " ||
                this.is_digit(next) ||
                this.is_word(next) ||
                this.is_symbol()
            ) {
                break
            }

            characters.push(next)
            this.advance()
        }

        const span = new Span(start, this.position())
        if (characters.length === 1) {
            this.emitter.unexpected_character(characters[0]!, span)
        } else {
            this.emitter.unexpected_sequence(characters, span)
        }
        return Token.error(span)
    }

    public read(span: Span): string {
        return this.source.slice(span.start.offset, span.end.offset)
    }

    // parsers

    // parse word (alphanum until interrupted)
    private parse_word(): Token {
        const start = this.position()
        this.advance()

        while (true) {
            const next = this.peek()

            if (next === null || !this.is_word(next)) {
                break
            }

            this.advance()
        }

        return new Token(TokenKind.Word, new Span(start, this.position()))
    }

    // start parsing number or timestamp
    private parse_numeric(): Token {
        const start = this.position()
        this.eat_digits(true)

        let kind = TokenKind.Integer
        let valid = true

        if (this.peek() === ":") {
            kind = TokenKind.Timestamp
            valid = this.parse_timestamp_tail()
        } else if (this.consume(".")) {
            kind = TokenKind.Float
            valid = this.eat_digits(true)
        }

        if (!valid) {
            return Token.error(new Span(start, this.position()))
        }

        // assert numerical boundary (prevent 1abc or 123:)
        const next = this.peek()
        if (next !== null) {
            // disallow alphanumeric after digits
            if (this.is_word(next)) {
                const suffix_start = this.position()

                while (this.is_word(this.peek())) {
                    this.advance()
                }

                const span = new Span(start, this.position())
                const suffix_span = new Span(suffix_start, this.position())

                this.emitter.unexpected_word_after_digit(this.read(suffix_span), suffix_span)

                return Token.error(span)
            }

            // disable trailing ":" or "."
            if (next === ":" || next === ".") {
                this.advance()

                const span = new Span(start, this.position())
                if (next === ":") {
                    this.emitter.trailing_colon_after_digit(span)
                } else {
                    this.emitter.trailing_decimal_after_digit(span)
                }

                return Token.error(span)
            }
        }

        return new Token(kind, new Span(start, this.position()))
    }

    private parse_timestamp_tail(): boolean {
        if (!this.expect(":")) {
            return false
        }

        if (!this.eat_digits(true, 2)) {
            return false
        }

        if (this.consume(":") && !this.eat_digits(true, 2)) {
            return false
        }

        if (this.consume(".") && !this.eat_digits(true)) {
            return false
        }

        return true
    }

    // parse symbols and fail if no symbol found
    private parse_symbol(): Token {
        const start = this.position()

        for (const [symbol, kind] of SYMBOLS) {
            if (this.consume(symbol)) {
                return new Token(kind, new Span(start, this.position()))
            }
        }

        throw new Error(`internal: parse symbol called without a symbol ${this.peek()}`)
    }

    private parse_header(): Token {
        const header_start = this.position()

        if (!this.expect("---")) {
            return Token.error(new Span(header_start, this.position()))
        }

        if (!this.expect_newline()) {
            this.skip_to_next_line()
            return Token.error(new Span(header_start, this.position()))
        }

        const toml_start = this.position()

        while (!this.is_header_boundary()) {
            if (this.peek() === null) {
                const span = new Span(toml_start, this.position())
                this.emitter.unterminated_header(span)
                return Token.error(span)
            }

            this.advance()
        }

        const toml_end = this.position()
        this.expect("---")

        if (this.peek() !== null) {
            this.expect_newline()
        }

        return new Token(TokenKind.Header, new Span(toml_start, toml_end))
    }

    private is_header_boundary(): boolean {
        return this.column === 1 && this.source.startsWith("---", this.cursor)
    }

    private parse_newline(): Token {
        const start = this.position()

        if (!this.consume("\n")) {
            const span = Span.cursor(start)
            this.emitter.expected_newline(span)
            return Token.error(span)
        }

        return new Token(TokenKind.Newline, new Span(start, this.position()))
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

    private expect(expected: string): boolean {
        if (this.consume(expected)) {
            return true
        }

        this.emitter.expect(expected, Span.cursor(this.position()))
        return false
    }

    private expect_newline(): boolean {
        const start = this.position()

        if (this.consume("\n")) {
            return true
        }

        this.emitter.expected_newline(Span.cursor(start))
        return false
    }

    private skip_to_next_line(): void {
        while (this.peek() !== null && this.peek() !== "\n") {
            this.advance()
        }

        // Consume the newline when one exists.
        this.consume("\n")
    }

    // helpers

    private position(): Position {
        return new Position(this.line, this.column, this.cursor)
    }

    private eat_horizontal_whitespace(): void {
        while (this.peek() === " " || this.peek() === "\t") {
            this.advance()
        }
    }

    private eat_digits(required = false, count?: number): boolean {
        const start = this.position()
        let consumed = 0

        while (this.is_digit(this.peek()) && (count === undefined || consumed < count)) {
            this.advance()
            consumed++
        }

        if (count !== undefined && consumed !== count) {
            this.emitter.expected_n_digits(count, new Span(start, this.position()))
            return false
        }

        if (required && consumed === 0) {
            this.emitter.expected_number(Span.cursor(start))
            return false
        }

        return true
    }

    private is_symbol(): boolean {
        return SYMBOLS.some(([symbol, _]) => {
            this.source.startsWith(symbol, this.cursor)
        })
    }

    private is_digit(value: unknown): boolean {
        if (typeof value !== "string") {
            return false
        }

        return /[0-9]/.test(value)
    }

    private is_word_start(value: unknown) {
        if (typeof value !== "string") {
            return false
        }

        return /[a-zA-Z_]/.test(value)
    }

    private is_word(value: unknown): boolean {
        if (typeof value !== "string") {
            return false
        }

        return /[a-zA-Z0-9_]/.test(value)
    }
}
