import { file } from "bun"
import { Tokenizer } from "./lexer/tokenizer"
import { tokens, type Token } from "./lexer/tokens"

const src = await file("./examples/little_star.syncd").text()

const tokenizer = new Tokenizer(src)
const buffer: Token[] = []

while (true) {
    const token = tokenizer.next_token()

    if (token === null) {
        break
    }

    console.log(tokens.tostring(token))
    buffer.push(token)
}
