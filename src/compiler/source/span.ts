export class Position {
    constructor(
        public line: number,
        public column: number,
        public offset: number,
    ) {}

    public static zero() {
        return new Position(0, 0, 0)
    }
}

export class Span {
    constructor(
        public start: Position,
        public end: Position,
    ) {}

    public static cursor(position: Position) {
        return new Span(position, position)
    }
}
