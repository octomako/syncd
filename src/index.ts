import { file } from "bun"
import { Tokenizer } from "@compiler/syntax/tokenizer"
import { TokenKind, Token } from "@compiler/syntax/tokens"
import { Emitter } from "@compiler/diagnostics/emitter"
import { Sink } from "@compiler/diagnostics/sink"

const source = await file("./examples/little_star.syncd")
    .text()
    .then((source) => {
        return source.replace(/\r\n?/g, "\n") // normalize CRLF
    })

const sink = new Sink()
const emitter = new Emitter(sink)
const tokenizer = new Tokenizer(source, emitter)

const buffer: Token[] = []

while (true) {
    const token = tokenizer.next_token()

    if (token === null) {
        break
    }

    buffer.push(token)
}

// reconstructed source
// no trivia included (except newlines)
for (let token of buffer) {
    if (token.kind === TokenKind.Header) {
        console.write("---\n")
    }

    console.write(tokenizer.read(token.span))

    if (token.kind === TokenKind.Header) {
        console.write("---")
    }
}
