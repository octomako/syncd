import { file } from "bun"
import { Tokenizer } from "@compiler/syntax/tokenizer"
import { TokenKind, Token } from "@compiler/syntax/tokens"
import { Emitter } from "@compiler/diagnostics/emitter"
import { Sink } from "@compiler/diagnostics/sink"
import { Parser } from "@compiler/syntax/parser"

const source = await file("./examples/plain.syncd")
    .text()
    .then((source) => {
        return source.replace(/\r\n?/g, "\n") // normalize CRLF
    })

function tokens(source: string) {
    const sink = new Sink()
    const emitter = new Emitter(sink)
    const tokenizer = new Tokenizer(source, emitter)

    const buffer: Token[] = []

    while (true) {
        const token = tokenizer.next()

        if (token.kind === TokenKind.EndOfFile) {
            break
        }

        buffer.push(token)
    }

    buffer.forEach((token) => {
        console.log(token.tostring(token))
    })
}

function parse(source: string) {
    const sink = new Sink()
    const emitter = new Emitter(sink)
    const tokenizer = new Tokenizer(source, emitter)
    const parser = new Parser(tokenizer, emitter)

    const document = parser.parse()
    console.log(document)
    console.log(sink.drain())
}

tokens(source)
parse(source)
