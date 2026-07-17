import { Tokenizer } from "./lexer/tokenizer"
import { tokens, type Token } from "./lexer/tokens"

const tokenizer = new Tokenizer("[00:00.212 -> 00:00.803] ")
const buffer: string[] = []

while (true) {
    const token = tokenizer.next_token()

    if (token === null) {
        break
    }

    buffer.push(tokens.tostring(token))
}

console.log(buffer)
