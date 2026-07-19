import type { Span } from "@compiler/source/span"
import type { Sink } from "./sink"

export class Emitter {
    constructor(private readonly sink: Sink) {}

    // expectation
    unexpected_character(char: string, span: Span): void {
        this.sink.error(`unexpected character '${char}'`).label(span)
    }

    unexpected_sequence(sequence: string[], span: Span): void {
        this.sink.error(`unexpected sequence '${sequence.join("")}'`).label(span)
    }

    expected_newline(span: Span) {
        this.sink.error("expected newline").label(span)
    }

    expect(expected: string, span: Span) {
        this.sink.error(`expected '${expected}'`).label(span)
    }

    // numbers and timestamp
    unexpected_word_after_digit(word: string, span: Span): void {
        this.sink.error(`unexpected word '${word}' after digit`).label(span)
    }

    trailing_colon_after_digit(span: Span): void {
        this.sink.error("trailing colon (':') after digit").label(span)
    }

    trailing_decimal_after_digit(span: Span): void {
        this.sink.error("trailing decimal point ('.') after digit").label(span)
    }

    expected_number(span: Span) {
        this.sink.error("expected number").label(span)
    }

    expected_n_digits(n: number, span: Span) {
        const noun = n === 1 ? "digit" : "digits"
        this.sink.error(`expected ${n} ${noun}`).label(span)
    }

    // header
    unterminated_header(span: Span): void {
        this.sink.error("unterminated header. close the header block with '---'").label(span)
    }
}
