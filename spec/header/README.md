# header

the header is the optional entry point of a `syncd` file. it has structured metadata about the track and links external assets to the target file.

the header of a `syncd` file must start at the beginning of the file.

you start off the header with `---` at the start of the file. it is closed off with a matching `---`. header content must conform to toml version 1.1.0 ([documentation](https://toml.io/en/v1.1.0))

## example

```syncd
---
title = "Twinkle, Twinkle, Little Star"
artist = "Traditional"

[tracks.main]
kind = "lyrics"
---
```

## index
