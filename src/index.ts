import { file } from "bun"
import { Tokenizer } from "./lexer/tokenizer"
import { TokenKind, tokens, type Token } from "./lexer/tokens"

const src = await file("./examples/little_star.syncd").text()

const tokenizer = new Tokenizer(src)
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

    console.write(tokenizer.lexeme(token))

    if (token.kind === TokenKind.Header) {
        console.write("---")
    }
}
