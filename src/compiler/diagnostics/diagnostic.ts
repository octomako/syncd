import type { Span } from "@compiler/source/span"

export enum Severity {
    Warning,
    Error,
}

export class Label {
    constructor(
        public readonly span: Span,
        public readonly message?: string,
    ) {}
}

export class Diagnostic {
    public labels: Label[] = []

    constructor(
        public readonly message: string,
        public readonly level: Severity,
    ) {}

    public static error(message: string) {
        return new Diagnostic(message, Severity.Error)
    }

    public static warn(message: string) {
        return new Diagnostic(message, Severity.Warning)
    }

    public label(span: Span, message?: string): void {
        this.labels.push(new Label(span, message))
    }
}
