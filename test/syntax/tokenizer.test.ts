import { describe, expect, test } from "bun:test"

import { Sink } from "@compiler/diagnostics/sink"
import { Emitter } from "@compiler/diagnostics/emitter"
import { Tokenizer } from "@compiler/syntax/tokenizer"
import { TokenKind, type Token } from "@compiler/syntax/tokens"

function tokenize(source: string) {
    const sink = new Sink()
    const emitter = new Emitter(sink)
    const tokenizer = new Tokenizer(source, emitter)

    const tokens: Token[] = []

    while (true) {
        const token = tokenizer.next_token()

        if (token === null) {
            break
        }

        tokens.push(token)
    }

    return {
        tokens,
        lexemes: tokens.map((token) => tokenizer.read(token.span)),
        messages: sink.drain().map((diagnostic) => diagnostic.message),
    }
}

describe("tokenizer: valid input", () => {
    const cases = [
        ["integer", "123", TokenKind.Integer],
        ["float", "12.5", TokenKind.Float],
        ["timestamp with minutes", "12:34", TokenKind.Timestamp],
        ["complete timestamp", "12:34:56.7", TokenKind.Timestamp],
        ["word", "hello_123", TokenKind.Word],
    ] as const

    test.each(cases)("tokenizes %s", (_name, source, expectedKind) => {
        const result = tokenize(source)

        expect(result.messages).toEqual([])
        expect(result.tokens.map((token) => token.kind)).toEqual([expectedKind])
        expect(result.lexemes).toEqual([source])
    })

    test("tokenizes a valid header", () => {
        const result = tokenize("---\na=1\n---\n")

        expect(result.messages).toEqual([])
        expect(result.tokens.map((token) => token.kind)).toEqual([TokenKind.Header])

        // A Header token contains the text between the delimiters.
        expect(result.lexemes).toEqual(["a=1\n"])
    })
})

describe("tokenizer: invalid numeric input", () => {
    const cases = [
        ["rejects a word after an integer", "123abc", "unexpected word 'abc' after digit"],
        ["rejects a timestamp without minutes", "12:", "expected 2 digits"],
        ["rejects a one-digit minute", "12:3", "expected 2 digits"],
        ["rejects a float without a fractional part", "12.", "expected number"],
    ] as const

    test.each(cases)("%s", (_name, source, expectedMessage) => {
        const result = tokenize(source)

        expect(result.messages).toEqual([expectedMessage])
        expect(result.tokens.map((token) => token.kind)).toEqual([TokenKind.Error])
        expect(result.lexemes).toEqual([source])
    })
})

describe("tokenizer: unexpected characters", () => {
    test("reports a standalone dash instead of throwing", () => {
        // Calling tokenize() would automatically fail this test if it threw.
        const result = tokenize("-")

        expect(result.messages).toEqual(["unexpected character '-'"])
        expect(result.tokens.map((token) => token.kind)).toEqual([TokenKind.Error])
        expect(result.lexemes).toEqual(["-"])
    })

    test("does not consume a newline during error recovery", () => {
        const result = tokenize("$\nword")

        expect(result.messages).toEqual(["unexpected character '$'"])

        expect(result.tokens.map((token) => token.kind)).toEqual([
            TokenKind.Error,
            TokenKind.Newline,
            TokenKind.Word,
        ])

        expect(result.lexemes).toEqual(["$", "\n", "word"])
    })
})

describe("tokenizer: malformed headers", () => {
    test("requires a newline after the opening delimiter", () => {
        const result = tokenize("----")

        expect(result.messages).toEqual(["expected newline"])
        expect(result.tokens.map((token) => token.kind)).toEqual([TokenKind.Error])
    })

    test("reports an unterminated header", () => {
        const result = tokenize("---\nabc")

        expect(result.messages).toEqual(["unterminated header. close the header block with '---'"])
        expect(result.tokens.map((token) => token.kind)).toEqual([TokenKind.Error])
    })
})
