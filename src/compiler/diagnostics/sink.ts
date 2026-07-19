import { Diagnostic, Severity } from "./diagnostic"

export class Sink {
    public has_error = false
    private diagnostics: Diagnostic[] = []

    constructor() {}

    public error(message: string): Diagnostic {
        const diagnostic = Diagnostic.error(message)

        if (!this.has_error) {
            this.has_error = true
        }

        this.diagnostics.push(diagnostic)
        return diagnostic
    }

    public drain(): Diagnostic[] {
        const copy = [...this.diagnostics]
        this.has_error = false
        this.diagnostics.length = 0
        return copy
    }
}
