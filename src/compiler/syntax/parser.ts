import type { Emitter } from "@compiler/diagnostics/emitter"
import type { Tokenizer } from "./tokenizer"
import { TokenKind, type Token } from "./tokens"
import { Span } from "@compiler/source/span"
import type {
    Document,
    Header,
    HeaderMetadata,
    Cue,
    Timecode,
    Timestamp,
    Word,
} from "@compiler/ast"
import { TOML } from "bun"

function unimplemented(): never {
    throw new Error("unimplemented")
}

export class Parser {
    private token: Token

    constructor(
        private tokenizer: Tokenizer,
        private emitter: Emitter,
    ) {
        this.token = tokenizer.next()
    }

    public parse(): Document {
        let document: Document = {
            cues: [],
        }

        const next = this.peek()
        if (next.kind === TokenKind.Header) {
            document.header = this.parse_header()
        }

        while (!this.eof()) {
            document.cues.push(this.parse_line())
        }

        return document
    }

    // parsers

    private parse_header(): Header {
        const header = this.expect(TokenKind.Header)
        const source = this.tokenizer.read(header.span)

        const result = TOML.parse(source)

        return {
            metadata: result as HeaderMetadata,
            span: header.span,
        }
    }

    private parse_line(): Cue {
        const timestamp = this.parse_timestamp()
        const start_position = timestamp.span.start

        const content = []
        let end_position

        while (!this.eof() && !this.at(TokenKind.LBrace)) {
            const word = this.parse_word()
            end_position = word.span.end

            content.push(word)
        }

        if (content.length === 0) {
            unimplemented()
        }

        return {
            timestamp: timestamp,
            content: content,
            span: new Span(start_position, end_position!),
        }
    }

    private parse_timestamp(): Timestamp {
        const open = this.expect(TokenKind.LBracket)
        const start_position = open.span.start

        const start_timecode = this.parse_timecode()
        this.expect(TokenKind.Arrow)
        const end_timecode = this.parse_timecode()

        const close = this.expect(TokenKind.RBracket)
        const end_position = close.span.end

        return {
            start: start_timecode,
            end: end_timecode,

            span: new Span(start_position, end_position),
        }
    }

    private parse_timecode(): Timecode {
        const timecode = this.expect(TokenKind.Timecode)
        const timecode_lexeme = this.tokenizer.read(timecode.span)

        const [left, right] = timecode_lexeme.split(".")
        const components = left!.split(":")

        const has_hour = components.length == 3

        const hour = has_hour ? components[0] : undefined
        const minute = has_hour ? components[1] : components[0]
        const second = has_hour ? components[2] : components[1]
        const millisecond = right

        return {
            hour: hour ? this.to_number(hour) : undefined,
            minute: this.to_number(minute!),
            second: this.to_number(second!),
            millisecond: millisecond ? this.to_number(millisecond) : undefined,

            span: timecode.span,
        }
    }

    private parse_word(): Word {
        const word = this.expect(TokenKind.Word)

        return {
            content: this.tokenizer.read(word.span),
            span: word.span,
        }
    }

    // helpers

    private to_number(value: string): number {
        const result = Number(value)

        if (isNaN(result)) {
            // malformed number
            unimplemented()
        }

        return result
    }

    // traversal

    private peek(): Token {
        return this.token
    }

    private advance() {
        const token = this.token

        if (!this.eof()) {
            this.token = this.tokenizer.next()
        }

        return token
    }

    private at(kind: TokenKind) {
        return this.peek().kind == kind
    }

    private eat(kind: TokenKind): Token | null {
        if (!this.at(kind)) {
            return null
        }

        return this.advance()
    }

    private expect(kind: TokenKind): Token {
        const token = this.eat(kind)

        if (token !== null) {
            return token
        }

        // TODO: expected 'kind'
        unimplemented()
    }

    private eof() {
        return this.at(TokenKind.EndOfFile)
    }
}
