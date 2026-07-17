export type Position = {
    offset: number
    line: number
    column: number
}

export type Span = {
    start: Position
    end: Position
}

export namespace position {
    export function create(line: number, column: number, offset: number): Position {
        return { line, column, offset }
    }

    export function zero() {
        return create(0, 0, 0)
    }

    export function eq(a: Position, b: Position): boolean {
        return a.column == b.column && a.line == b.line
    }
}

export namespace span {
    export function from(start: Position, end: Position) {
        return { start, end }
    }

    export function cursor() {
        return from(position.zero(), position.zero())
    }
}
