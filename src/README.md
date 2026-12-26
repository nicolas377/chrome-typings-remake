## Overview

This project pretty heavily utilizes `ts-morph` to actually get down into the dirt of the compiler APIs, which will give me all sorts of control to do what I need to do.

I'm really not sure what to do with the legacy files. I'll probably just stuff them in a legacy directory manually.

Here's the overview of what I'm thinking the project will look like.

```mermaid
---
config:
  layout: elk
---
flowchart LR;
    in[(In)]
    ir1(IR1)
    ir2(IR2)
    out[(Out)]

    in-- parse -->ir1
    ir1-- compile -->ir2
    ir2-- emit -->out
    ir1-- transform -->ir1
    ir2-- transform -->ir2
```

### Source files

```text
├── start.ts      # Entrypoint for the program. Controls from a high level.
├── parser.ts     # The parse step to IR1.
├── compiler.ts   # The compile step from IR1 to IR2.
├── emitter.ts    # The emit step from IR2.
├── transforms.ts # Logic for running transforms.
├── ir.d.ts       # Type defs of IRs & their respective transformers.
├── transformers  # Implementations of transforms on both IRs
├── utils         # Any useful utility types/functions/constants.
│   └── debug.ts  # Logging functions that print to console & logfile.
└── README.md     # This file.
```

### Parsing input to IR1

IR1 is just a layout of the namespaces in the monofile. I'm thinking I'll just have it be an array of those namespaces, but it might change to an object if there's some metadata I end up needing to store next to it.

I want to grab the ModuleDeclaration node since that should grab the comments next to it as well. I'm guessing IR1 will end up looking somewhat like this:

```ts
type Ir1 = Ir1Node[];

interface Ir1Node {
  name: NamespaceName; // see ir1.ts for that definition
  node: ModuleDeclaration;
}

interface NamespaceName {
  fullyQualifiedName: string;
  lightlyQualifiedName: string;
  namespaceParts: string[];
}
```

The NamespaceName interface there is decently self-explanatory. I made it because the more information, the better honestly. I also think it'll come it pretty handy during the reference normalization pass. So, for my purposes:

- The fully qualified name of a namespace is what code outside the library would refer to it as. E.x. code might call into `chrome.devtools.network.getHAR()`, but the fully qualified name of the namespace it sits in is `chrome.devtools.network`
- The lightly qualified name (naming things is hard, ok?) strips `chrome` off the front with its delimiter, so now it'd be `devtools.network`.
- The namespace parts array is a nicer way to look at the lightly qualified name by breaking it up into parts (so `"devtools.network"` is now `["devtools", "network"]`)

#### So how do we actually parse the monofile into IR1?

I'm not too sure right now. Obviously it'll involve some kind of iteration over the AST. I'll have to check myself but I think all the namespaces sit at the first level inside the chrome namespace, which would make finding them all pretty easy.

### Transforms round 1

Transforms on the IRs are an especially important part of this program, and the extra cool part about using this method of mucking about with the IR is that transforms are plug-and-play. That is, if I don't want a particular transformer on a run, I can just comment out one function call and it won't run.

The shape of a transform function is declared with the IR it operated on in ir.d.ts. An Ir1Transformer takes in the IR and a context object wrapper to do its operations. I did that in case I need to pass more context to certain transformers in the future.

The implementations of transforms live in the `transformers/` directory. They all export default their transformer function for `transforms.ts` to call.

Transformers are expected to side effect the IR as their output. As such, they do not have a return value, and so if they fail, they're expected to log an error and exit early. The program will move on, so there is a risk that a failed transformer will leave the IR in a state that will cause other parts of the program to break.

Things that will happen in transform passes on IR1:

- Reference normalization
  - This will probably be its own section eventually but the idea is that I'll try to get all the references inside the types to look the same.
  - Currently there's some inconsistency, so I'm thinking I'll have two rules
    1. Any references within chrome types but outside the current namespace should refer to the fully qualified name.
    2. Anything inside the same namespace can refer to the name directly. (e.x. something inside `chrome.tabs` can refer to Tab)
  - I don't think there will be any ambiguity, but if there is then we should log a warning.
- Dependency analysis
  - Note down in each namespace's representation which other namespaces it refers to
  - Will be much easier here than after compilation

> Note: Transforms here that touch nodes will technically edit the original monofile, so the emitter will need to take care to not actually save those to disk.

### Compile to IR2

<!-- TODO figure this out -->

I'm still very undecided here.

I do know that IR2 will essentially be like the final files (with one namespace to a file). How that gets represented in the IR I'm not too sure. It depends on what the right compiler node for the job is.

### Transforms round 2

Transformers here will behave very similar as they did as the IR1 transformers. The type is `Ir2Transformer`, and as with IR1 transforms, they take a reference to IR2 that they're expected to side effect, as well as some extra context (including the type checker).

Not sure exactly what to do here but generally clean up around the file.

- Normalize namespace headers
  - The namespaces come in from the compile step looking like `export namespace tabs`
  - Turn that into `declare namespace chrome.tabs`
- Rename debugger namespace
  - We had to do some funky stuff since debugger is also keyword
  - `declare namespace chrome.debugger` doesn't have any issues though so rewrite the name
- Write type helpers
  - Put SetRequired in notifications and SetPartial in webRequest
- Fulfill namespace dependencies
  - The dependency analysis transform in IR1 already wrote down all the namespaces this one references
  - This step just fulfills those dependencies by writing triple slash directives at the start
  - Nit: make it alphabetical by lightlyQualified?
- Create the index.d.ts referencing all the other files (last step)
  - All the file should really do is import everything (triple slashes again) and then declare the globals

### Emit out

So the end goal of this is to have one namespace per file. E.x. chrome.devtools.network is in this file:

`devtools/network.d.ts`

```ts
declare namespace chrome.devtools.network {
  // ...
}
```

<!-- TODO figure this out -->

> There's two ways I could go about this. Either I could import this in devtools.d.ts, or directly in the index.d.ts.

And then at the top level:

`index.d.ts`

```ts
// ...
/// <reference path="./devtools/network.d.ts">
// ...
```

When we call the emitter, IR2 is fully baked and ready to go. We shouldn't have to touch the actual internals of the nodes in the emitter, just save them as files. The transforms on IR2 took care of all that for us.
